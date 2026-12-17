// Zero-dependency static server for previewing dist/ (mimics Cloudflare Pages:
// "/path/" serves "/path/index.html", unknown paths serve 404.html, and the
// headers in dist/_headers are applied so the CSP is exercised locally too).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT || 4321);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

// Minimal reader for Cloudflare's _headers format ("/pattern" then indented "Name: value" lines).
async function loadHeaderRules() {
  const rules = [];
  let text = '';
  try { text = await readFile(join(dist, '_headers'), 'utf8'); } catch { return rules; }
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { rules.push({ re: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`), headers: [] }); continue; }
    const i = line.indexOf(':');
    if (i > 0 && rules.length) rules.at(-1).headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
  return rules;
}
const headerRules = await loadHeaderRules();

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  for (const rule of headerRules) if (rule.re.test(url.pathname)) for (const [k, v] of rule.headers) res.setHeader(k, v);
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  let file = join(dist, path);
  try {
    if ((await stat(file)).isDirectory()) { res.writeHead(301, { Location: `${url.pathname}/` }); return res.end(); }
  } catch {
    file = join(dist, '404.html');
    res.statusCode = 404;
  }
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 500; res.end('Server error'); }
}).listen(port, () => console.log(`Preview: http://localhost:${port}`));
