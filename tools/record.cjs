// 웹 화면을 동영상 프레임(JPEG)으로 녹화하는 도구. 화면 밖(offscreen) 창의 paint 이벤트를 fps마다 저장한다.
//   REC='{"url":"...","w":1280,"h":800,"fps":30,"dur":12000,"out":"dir","steps":[{"at":1500,"js":"..."}]}' node <electron>/cli.js tools/record.cjs
// 프레임은 out/00000.jpg… 로 쌓이고, tools/compose.html이 카드 틀 위에 얹어 mp4로 굽는다.
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs'), path = require('node:path')
const o = JSON.parse(process.env.REC || '{}')
app.commandLine.appendSwitch('force-device-scale-factor', '1')
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
app.whenReady().then(async () => {
  fs.rmSync(o.out, { recursive: true, force: true }); fs.mkdirSync(o.out, { recursive: true })
  const win = new BrowserWindow({ width: o.w, height: o.h, show: false, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false, partition: 'rec' } })
  win.webContents.setFrameRate(o.fps)
  let last = null
  win.webContents.on('paint', (e, dirty, img) => { last = img })
  await win.loadURL(o.url)
  win.webContents.invalidate()
  for (const s of o.steps || []) setTimeout(() => win.webContents.executeJavaScript(s.js).catch(() => {}), s.at)
  // paint는 화면이 바뀔 때만 오므로, 정해진 간격마다 마지막 그림을 한 장씩 적어 시간을 일정하게 맞춘다
  let n = 0; const t0 = Date.now()
  await new Promise((done) => {
    const tick = () => {
      const due = Math.floor((Date.now() - t0) / (1000 / o.fps))
      while (n <= due && last) fs.writeFileSync(path.join(o.out, String(n++).padStart(5, '0') + '.jpg'), last.toJPEG(88))
      if (Date.now() - t0 >= o.dur) return done()
      setTimeout(tick, 5)
    }
    tick()
  })
  app.quit()
})
