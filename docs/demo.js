const el = id => document.getElementById(id)
const inputs = ['sale', 'renewal', 'refund', 'rate'].map(el)
const fmt = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'})
const money = n => fmt.format(Number(n) / 100)
const labels = ['Keep each fact once', 'Drop early refunds', 'Pay every delivery']
const range = Array.from({length: 720}, (_, i) => BigInt(i))
let wasm, values, counts, index = 28n, timer
const due = (i, n, mode) => wasm.amount(i, BigInt(n), BigInt(mode), ...values)
const event = step => Number(wasm.delivery(index, BigInt(step)))

function show(step) {
  const titles = ['First payment', 'Renewal', 'Refund']
  const seen = new Set()
  const list = []
  for (let n = 0; n < 6; n++) {
    const kind = Math.floor(event(n) / 2)
    const amount = (kind === 2 ? '−' : '+') + money(values[kind])
    const retry = seen.has(kind) ? '<em>repeat</em>' : ''
    seen.add(kind)
    list.push(`<li class="${n >= step ? 'dim' : ''}"><small>${["P","N","R"][kind]}${event(n) % 2 + 1}</small>${titles[kind]} ${retry}<span>${amount}</span></li>`)
  }
  el('order').textContent = 'Order ' + (index + 1n) + ' / 720'
  el('counter').textContent = step === 6 ? titles[Math.floor(event(0) / 2)] + ' arrives first.' : step + ' of 6 deliveries processed'
  el('events').innerHTML = list.join('')
  el('results').innerHTML = [2, 1, 0].map(m =>
    `<div><div>${labels[m]}<small>${counts[m]} / 720 incorrect</small></div><strong>${money(due(index, step, m))}</strong></div>`
  ).join('')
  const delta = due(index, 6, 1) - due(index, 6, 0)
  el('note').textContent = delta > 0n
    ? 'Both copies of the refund arrived before the first payment. Discarding them overpays the affiliate by ' + money(delta) + ' in this order.'
    : counts[1] ? 'Dropping early refunds works in this order. Try a refund-first order to see how it fails.'
      : 'At these amounts the refund does not change the rounded commission. Try a larger refund or rate.'
  el('mix').textContent = delta === 0n && counts[1] ? 'Refund first' : 'Shuffle order'
}

function update() {
  clearInterval(timer)
  const valid = inputs.every(i => i.validity.valid && Number.isFinite(i.valueAsNumber) &&
    Math.abs(i.valueAsNumber * 100 - Math.round(i.valueAsNumber * 100)) < 0.000001)
  const error = !valid ? 'Use amounts from $0 to $10,000,000 and a rate from 0 to 100, with at most two decimal places.'
    : inputs[2].valueAsNumber > inputs[0].valueAsNumber ? 'The refund cannot exceed the original sale.' : ''
  el('problem').textContent = error
  el('panels').hidden = !!error
  if (error) return
  values = inputs.map(i => BigInt(Math.round(i.valueAsNumber * 100)))
  const correct = wasm.expected(...values)
  counts = labels.map((_, m) => range.filter(i => due(i, 6, m) !== correct).length)
  show(6)
}
try {
  const response = await fetch('./model.wasm')
  if (!response.ok) throw Error('Model unavailable')
  wasm = (await WebAssembly.instantiate(await response.arrayBuffer())).instance.exports
  update()
  el('form').addEventListener('input', update)
  el('play').onclick = () => {
    clearInterval(timer)
    let n = 0
    show(n)
    timer = setInterval(() => {
      show(++n)
      if (n === 6) clearInterval(timer)
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 575)
  }
  el('mix').onclick = () => {
    clearInterval(timer)
    index = el('mix').textContent === 'Refund first' ? 28n : (index + 1n + BigInt(Math.floor(Math.random() * 719))) % 720n
    show(6)
  }
} catch {
  el('panels').hidden = true
  el('problem').textContent = 'The WebAssembly module could not load. Open the hosted demo or run the Blood CLI.'
}
