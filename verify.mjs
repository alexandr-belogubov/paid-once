// Independent oracle for the distributed WASM and optional local CLI. Node 20+.
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

const bytes = readFileSync(new URL('docs/model.wasm', import.meta.url))
const mod = new WebAssembly.Module(bytes)
assert.deepEqual(WebAssembly.Module.imports(mod), [])
const wasm = new WebAssembly.Instance(mod).exports
const orders = new Set()
const fixtures = [
  [10000, 5000, 2500, 2000], [5, 1, 2, 5000], [100, 70, 100, 5000],
  [0, 0, 0, 10000], [1000000000, 1000000000, 1, 9999], [1234, 5555, 300, 0],
]
for (const f of fixtures) {
  const [sale, renewal, refund, bps] = f
  const args = f.map(BigInt)
  const fee = cents => Math.floor((cents * bps + 5000) / 10000)
  const due = fee(sale - refund) + fee(renewal)
  assert.equal(wasm.expected(...args), BigInt(due))
  const errors = [0, 0, 0]
  for (let i = 0n; i < 720n; i++) {
    const ids = Array.from({length: 6}, (_, k) => Number(wasm.delivery(i, BigInt(k))))
    assert.equal([...ids].sort().join(''), '012345')
    orders.add(ids.join(''))
    const types = ids.map(id => Math.floor(id / 2))
    for (let n = 0; n <= 6; n++) {
      const p = types.slice(0, n)
      const [s, r, f] = [0, 1, 2].map(k => p.filter(v => v === k).length)
      const later = p.lastIndexOf(2) > p.indexOf(0)
      const once = use => (s ? fee(sale - (use ? refund : 0)) : 0) + (r ? fee(renewal) : 0)
      const naive = s * fee(sale) + r * fee(renewal) - Math.min(s,f) * (fee(sale) - fee(sale - refund))
      const oracle = [once(f), once(later), naive]
      for (let m = 0; m < 3; m++) {
        const actual = wasm.amount(i, BigInt(n), BigInt(m), ...args)
        assert.equal(actual, BigInt(oracle[m]))
        if (n === 6 && Number(actual) !== due) errors[m]++
      }
    }
  }
  assert.equal(orders.size, 720)
  assert.equal(errors[0], 0)
  if (process.argv[2]) {
    const cli = spawnSync(process.argv[2], f.map(String), {encoding: 'utf8'})
    assert.equal(cli.status, 0)
    assert.deepEqual(Array.from(cli.stdout.matchAll(/(\d+) \/ 720 wrong/g), m => Number(m[1])), errors.reverse())
    assert.ok(cli.stdout.trimEnd().endsWith(due + ' cents'))
  }
}
console.log('OK — 720 orders × 7 prefixes × 3 policies × 6 scenarios')
