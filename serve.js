#!/usr/bin/env node
/**
 * Dev server. Rebuilds on every document request so editing a page,
 * a partial, or a writeup only needs a refresh.
 *
 * Run: npm run dev   →  http://localhost:4000
 */

const http = require('http')
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const PORT = Number(process.env.PORT) || 4000
const DIST = path.join(__dirname, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.csv': 'text/csv; charset=utf-8',
}

function rebuild() {
  try {
    execFileSync('node', [path.join(__dirname, 'build.js')], { stdio: 'inherit' })
    return null
  } catch (error) {
    return error
  }
}

/** Clean URLs: /work/ and /work both resolve to dist/work/index.html */
function resolveFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0])
  const safe = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '')
  const target = path.join(DIST, safe)

  if (fs.existsSync(target) && fs.statSync(target).isFile()) return target
  const asIndex = path.join(target, 'index.html')
  if (fs.existsSync(asIndex)) return asIndex
  const asHtml = `${target}.html`
  if (fs.existsSync(asHtml)) return asHtml
  return null
}

http
  .createServer((request, response) => {
    const wantsDocument = (request.headers.accept || '').includes('text/html')

    if (wantsDocument) {
      const error = rebuild()
      if (error) {
        response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        response.end(`Build failed:\n\n${error.message}`)
        return
      }
    }

    const file = resolveFile(request.url)

    if (!file) {
      const notFound = path.join(DIST, '404.html')
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'Not found')
      return
    }

    response.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    })
    response.end(fs.readFileSync(file))
  })
  .listen(PORT, () => {
    rebuild()
    console.log(`Serving dist/ on http://localhost:${PORT}`)
  })
