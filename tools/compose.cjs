// 녹화한 프레임(tools/record.cjs)을 카드 틀 그림 위에 얹어 mp4로 굽는다. ffmpeg 없이 Chromium MediaRecorder(H.264)를 쓴다.
//   COMP='{"bg":"slide.png","frames":"rec","from":630,"to":1260,"fps":30,"box":{"x":110,"y":600,"w":860,"rot":1.6},"out":"a.mp4"}' node <electron>/cli.js tools/compose.cjs
// box는 프레임이 들어갈 자리(카드 틀 기준 px, 높이는 프레임 비율로), rot는 그 중심 기준 기울기(도). hold는 끝 장면을 더 보여 줄 ms.
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs'), path = require('node:path')
const o = JSON.parse(process.env.COMP || '{}')
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 400, height: 300, show: false, webPreferences: { nodeIntegration: true, contextIsolation: false, webSecurity: false, backgroundThrottling: false } })
  await win.loadURL('about:blank')
  const url = (p) => 'file:///' + path.resolve(p).replace(/\\/g, '/')
  const frames = fs.readdirSync(o.frames).filter((f) => f.endsWith('.jpg')).sort().slice(o.from ?? 0, o.to).map((f) => url(path.join(o.frames, f)))
  const res = await win.webContents.executeJavaScript(`(async () => {
    const o = ${JSON.stringify(o)}, frames = ${JSON.stringify(frames)}
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
    const bg = await load(${JSON.stringify(url(o.bg))})
    const c = document.createElement('canvas'); c.width = bg.width; c.height = bg.height
    const g = c.getContext('2d')
    const stream = c.captureStream(0), track = stream.getVideoTracks()[0]
    const rec = new MediaRecorder(stream, { mimeType: 'video/mp4;codecs=avc1.640028', videoBitsPerSecond: o.bitrate ?? 10e6 })
    const chunks = []; rec.ondataavailable = (e) => chunks.push(e.data)
    const draw = (img) => {
      g.drawImage(bg, 0, 0)
      const b = o.box, h = b.w * img.height / img.width
      g.save(); g.translate(b.x + b.w / 2, b.y + h / 2); g.rotate((b.rot || 0) * Math.PI / 180)
      g.beginPath(); g.roundRect(-b.w / 2, -h / 2, b.w, h, 10); g.clip(); g.drawImage(img, -b.w / 2, -h / 2, b.w, h); g.restore()
      track.requestFrame()
    }
    let next = load(frames[0]); rec.start()
    const t0 = performance.now(), step = 1000 / o.fps
    for (let i = 0; i < frames.length; i++) {
      const img = await next; if (i + 1 < frames.length) next = load(frames[i + 1])
      // 녹화는 실제 시간 기준이라 프레임마다 제 시각까지 기다린다
      const wait = t0 + i * step - performance.now(); if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      draw(img); var lastImg = img
    }
    const end = performance.now() + (o.hold ?? 0)
    while (performance.now() < end) { await new Promise((r) => setTimeout(r, step)); draw(lastImg) }
    await new Promise((r) => setTimeout(r, step)); rec.stop(); await new Promise((r) => rec.onstop = r)
    require('fs').writeFileSync(${JSON.stringify(path.resolve(o.out))}, Buffer.from(await new Blob(chunks).arrayBuffer()))
    // 만든 파일을 다시 열어 실제로 재생되는지 확인
    const v = document.createElement('video'); v.src = ${JSON.stringify(url(o.out))}
    await new Promise((r, no) => { v.onloadedmetadata = r; v.onerror = () => no(new Error('재생 불가')) })
    return v.videoWidth + 'x' + v.videoHeight + ' ' + (v.duration === Infinity ? 'fragmented' : v.duration.toFixed(1) + 's')
  })()`)
  fs.writeFileSync(o.out + '.txt', res); app.quit()
}).catch((e) => { fs.writeFileSync(o.out + '.txt', 'ERR ' + e.message); app.quit() })
