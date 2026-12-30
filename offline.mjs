import {readFileSync, writeFileSync} from 'node:fs'

const load = name => readFileSync(new URL('docs/' + name, import.meta.url))
const page = load('index.html').toString()
const module = load('model.wasm').toString('base64')
const logic = load('demo.js').toString()
const start = logic.indexOf("  const response = await fetch('./model.wasm')")
const end = logic.indexOf('  update()', start)
const script = '<script type="module" src="demo.js"></script>'
if (start < 0 || end < start || !page.includes(script)) throw Error('Unexpected demo source')
const embed = '  const bytes = Uint8Array.from(atob("' + module + '"), c => c.charCodeAt(0))\n' +
  '  wasm = (await WebAssembly.instantiate(bytes)).instance.exports\n'
const code = logic.slice(0, start) + embed + logic.slice(end)
writeFileSync('paid-once.html', page.replace(script, () => '<script type="module">\n' + code + '\n</script>'))
