// A small WebDriver client for WebKit, to check pages the way Safari draws them. Niels looks at everything on an
// iPhone, and Playwright here has Chromium only, so this is the nearest thing to Safari a cloud session has:
// WebKitGTK's MiniBrowser, the same style, animation and SVG code as Safari with a different graphics layer. A strong
// check, not proof: his iPhone stays the last word. First used 2026-12-21, on the mockup of the logo's reveal, where
// it showed what Chromium could not (WebKit draws an SVG mask a fraction of a pixel off; Chromium does that to a
// clip path instead).
//
// Once per session (Ubuntu's own archive; nothing is added to the site):
//   apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends webkit2gtk-driver
//
// No dependencies: Node's own fetch, speaking WebDriver to WebKitWebDriver under a virtual screen (xvfb-run).
//   const { open, sleep } = require('./webkit.cjs')
//   const wk = await open({ width: 390, height: 844, scale: 2 })   // scale 2: two device pixels a CSS pixel
//   try {
//     await wk.go('http://127.0.0.1:5199/?gl=off')
//     await wk.run('return document.title')                        // a script's return value
//     await wk.runAsync('const done = arguments[arguments.length - 1]; requestAnimationFrame(() => done(1))')
//     await wk.shot('page.png')                                    // the window's content, as WebKit drew it
//   } finally {
//     await wk.close()                                             // always: it stops only what it started
//   }
// The window's content is 38 px shorter than the window (the browser's own bar), so open() adds them.
// Give each concurrent run its own port.
const { spawn } = require('node:child_process')
const fs = require('node:fs')

const BAR = 38
const BROWSER = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function open({ width = 1200, height = 900, scale = 1, port = 4488 } = {}) {
  if (!fs.existsSync(BROWSER)) throw new Error('WebKit is not installed in this session: see the top of docs/qa/webkit.cjs')
  const env = { ...process.env, WEBKIT_DISABLE_DMABUF_RENDERER: '1', LIBGL_ALWAYS_SOFTWARE: '1', GDK_BACKEND: 'x11', NO_AT_BRIDGE: '1' }
  if (scale !== 1) env.GDK_SCALE = String(scale)
  // local pages only: the session's proxy is for the network, and the driver itself is on this machine
  for (const k of ['http_proxy', 'https_proxy', 'HTTP_PROXY', 'HTTPS_PROXY', 'all_proxy', 'ALL_PROXY']) delete env[k]
  const screen = `-screen 0 ${width * scale + 200}x${(height + BAR) * scale + 300}x24`
  const child = spawn('xvfb-run', ['-a', '-s', screen, 'WebKitWebDriver', `--port=${port}`, '--host=127.0.0.1'], { env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  child.stdout.on('data', (d) => (log += d))
  child.stderr.on('data', (d) => (log += d))
  const stop = () => {
    try {
      process.kill(-child.pid, 'SIGTERM') // only the process group this call started
    } catch {
      // already gone
    }
  }
  const base = `http://127.0.0.1:${port}`
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    const j = await r.json()
    if (!r.ok) throw new Error(`${method} ${path}: ${JSON.stringify(j.value).slice(0, 600)}`)
    return j.value
  }
  let up = false
  for (let i = 0; i < 60 && !up; i++) {
    try {
      await call('GET', '/status')
      up = true
    } catch {
      await sleep(250)
    }
  }
  if (!up) {
    stop()
    throw new Error('the WebKit driver did not start: ' + log.slice(-800))
  }
  let S
  try {
    const s = await call('POST', '/session', {
      capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: BROWSER, args: ['--automation'] } } },
    })
    S = `/session/${s.sessionId}`
    await call('POST', `${S}/window/rect`, { x: 0, y: 0, width, height: height + BAR })
  } catch (e) {
    stop()
    throw e
  }
  return {
    go: (url) => call('POST', `${S}/url`, { url }),
    // a script's body; its arguments are in `arguments`, its return value comes back
    run: (script, ...args) => call('POST', `${S}/execute/sync`, { script, args }),
    // the script's last argument is a callback: the call returns when the page calls it
    runAsync: (script, ...args) => call('POST', `${S}/execute/async`, { script, args }),
    // the window, in CSS pixels, the browser's own bar included
    rect: (r) => call('POST', `${S}/window/rect`, r),
    shot: async (file) => fs.writeFileSync(file, Buffer.from(await call('GET', `${S}/screenshot`), 'base64')),
    log: () => log,
    close: async () => {
      try {
        await call('DELETE', S)
      } catch {
        // the session may already be gone
      }
      stop()
    },
  }
}

module.exports = { open, sleep, BAR }
