// The House of Light in Safari's engine (docs/qa/webkit.cjs): stills at the song's seconds, the drop over the page's
// own wheel.   node docs/qa/house-webkit.cjs <outdir> [edition] [WxH] [port]
// (Numbers are written into the scripts: the driver turns a fraction passed as an argument into nothing.)
const { open, sleep } = require('./webkit.cjs')
const [out, edition = '', size = '390x664', port = '4488'] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
;(async () => {
  const wk = await open({ width, height, scale: 1, port: +port })
  const tag = edition ? 'wk-w' : 'wk-b'
  try {
    await wk.go(`http://127.0.0.1:5199/?gl=${edition ? 'off' : 'force'}&quality=low&house=full`)
    for (let i = 0; i < 90; i++) {
      if (await wk.run("return !!(window.__house && document.querySelector('.house').dataset.ms && !document.querySelector('.house.is-covered'))")) break
      await sleep(400)
    }
    console.log(await wk.run("return JSON.stringify({...__house.at(), ms: document.querySelector('.house').dataset.ms, ua: navigator.userAgent.slice(-40)})"))
    await wk.run('__house.show(-1); __house.scene.step = 1; __house.scene.resize(); __house.show(-1)')
    await sleep(300)
    await wk.run('__house.show(-1)')
    await sleep(2200)
    await wk.shot(`${out}/${tag}-doors.png`)
    for (const t of [5, 14.4, 23.4, 28]) {
      await wk.run("document.querySelector('.house').classList.add('is-touched'); __house.show(" + t + ')')
      await sleep(300)
      await wk.run(`__house.show(${t})`)
      await sleep(600)
      await wk.shot(`${out}/${tag}-${t}.png`)
    }
    await wk.run('__house.drop()')
    await sleep(3500)
    for (const e of [0.3, 0.85]) {
      await wk.run(`__house.after(${e})`)
      await sleep(300)
      await wk.run(`__house.after(${e})`)
      await sleep(500)
      await wk.shot(`${out}/${tag}-a${e}.png`)
    }
  } finally {
    await wk.close()
  }
})().catch((e) => { console.log('FAILED', String(e).slice(0, 400)); process.exit(1) })
