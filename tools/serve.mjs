// 미리보기용 정적 서버: node tools/serve.mjs [포트]  (사이트가 / 기준 절대 경로를 써서 파일로 직접 열면 깨진다)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { join, extname, normalize } from 'node:path'

const root = process.cwd()
const port = Number(process.argv[2] ?? 4173)
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif' }

createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '')
  if (path.includes('..')) { res.writeHead(400).end(); return }
  let file = join(root, path)
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html') } catch {}
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404, { 'content-type': TYPES['.html'] }).end(await readFile(join(root, '404.html')).catch(() => 'not found'))
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`))
