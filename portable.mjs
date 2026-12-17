import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const files = {}
for (const name of readdirSync('public', { recursive: true })) {
  const type = name.endsWith('.mp3') ? 'audio/mpeg' : name.endsWith('.webp') ? 'image/webp' : null
  if (type) files[name] = 'data:' + type + ';base64,' + readFileSync('public/' + name).toString('base64')
}
const script = /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/
const [, url] = html.match(script)
const source = readFileSync('dist/' + url, 'utf8')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
const page = html.replace(
  script,
  () => `<!-- ${license} -->\n<script type="module">
globalThis.ameagariFiles=${JSON.stringify(files)};
${source.replaceAll('</script', '<\\/script')}
</script>`,
)
writeFileSync('dist/Ameagari.html', page)
