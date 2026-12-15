// Electron으로 화면을 찍는 도구. 주소를 명령줄에 넣으면 Electron 기본 실행기가 그 주소를 대신 열어버려서
// 옵션은 환경 변수 SHOOT(JSON)로 받는다. main 출력은 콘솔에 안 보일 수 있으니 결과는 파일로 확인한다.
//   SHOOT='{"url":"http://127.0.0.1:4173/","out":"a.jpg","w":1440,"h":900,"wait":1500,"js":"..."}' node <electron>/cli.js tools/shoot.cjs
//   SHOOT='{"file":"in.png","out":"a.jpg"}' ...      (PNG를 1280px JPEG로 변환)
// big: {w,h,scale?,sel?}면 화면보다 큰 크기로 찍는다(scale 2는 두 배 해상도, sel은 그 요소만). clip: {x,y,width,height}를 주면 그 부분만 찍는다. js는 페이지에서 실행한 뒤 찍는다(예시 데이터 넣기 등).
const { app, BrowserWindow, nativeImage } = require('electron')
const fs = require('node:fs')

const o = JSON.parse(process.env.SHOOT || '{}')
app.commandLine.appendSwitch('force-device-scale-factor', '1')
if (o.reducedMotion) app.commandLine.appendSwitch('force-prefers-reduced-motion')

function save(img) {
  const resized = o.out.endsWith('.jpg') && img.getSize().width > 1280 ? img.resize({ width: 1280, quality: 'best' }) : img
  fs.writeFileSync(o.out, o.out.endsWith('.png') ? resized.toPNG() : resized.toJPEG(85))
}

app.whenReady().then(async () => {
  try {
    if (o.file) { const img = nativeImage.createFromPath(o.file); save(o.clip ? img.crop(o.clip) : img); return }
    const win = new BrowserWindow({ width: o.w ?? 1440, height: o.h ?? 900, show: false, useContentSize: true, webPreferences: { offscreen: !!o.offscreen, backgroundThrottling: false, partition: 'shoot', preload: o.preload && require('node:path').resolve(o.preload) } }) // 메모리 전용 저장소: 남의 저장 데이터가 섞이지 않게
    if (o.offscreen) win.webContents.setFrameRate(60)
    if (o.console) { const log = []; win.webContents.on('console-message', (e, level, message) => log.push(String(e.level ?? level) + ' ' + String(e.message ?? message).slice(0, 300))); app.on('before-quit', () => fs.writeFileSync(o.out + '.console.txt', log.join('\n'))) }
    // 페이지가 스스로 다른 주소로 옮겨 가면(location.replace) 첫 로드는 ERR_ABORTED로 끝난다
    await (o.url.startsWith('http') ? win.loadURL(o.url) : win.loadFile(require('node:path').resolve(o.url))).catch((e) => { if (e.code !== 'ERR_ABORTED') throw e })
    if (o.js) { const r = await win.webContents.executeJavaScript(o.js); if (r !== undefined) fs.writeFileSync(o.out + '.js.txt', String(r)) }
    // clickAt: {x,y} 를 진짜 마우스 입력으로 누른다
    if (o.clickAt) { await new Promise((r) => setTimeout(r, o.clickDelay ?? 2500)); for (const type of ['mouseMove', 'mouseDown', 'mouseUp']) win.webContents.sendInputEvent({ type, x: o.clickAt.x, y: o.clickAt.y, button: 'left', clickCount: 1 }) }
    // drag: {x1,y1,x2,y2} 진짜 마우스로 누른 채 끌기
    if (o.drag) { await new Promise((r) => setTimeout(r, o.clickDelay ?? 2500)); const d = o.drag, send = (type, x, y) => win.webContents.sendInputEvent({ type, x, y, button: 'left', clickCount: 1 }); send('mouseMove', d.x1, d.y1); send('mouseDown', d.x1, d.y1); for (let i = 1; i <= 20; i++) { send('mouseMove', Math.round(d.x1 + (d.x2 - d.x1) * i / 20), Math.round(d.y1 + (d.y2 - d.y1) * i / 20)); await new Promise((r) => setTimeout(r, 16)) } send('mouseUp', d.x2, d.y2); if (o.after) fs.writeFileSync(o.out + '.after.txt', String(await win.webContents.executeJavaScript(o.after))) }
    // clipSel: 그 요소가 차지한 영역만 찍는다
    if (o.clipSel) o.clip = await win.webContents.executeJavaScript(`(() => { const r = document.querySelector(${JSON.stringify(o.clipSel)}).getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) } })()`)
    await new Promise((r) => setTimeout(r, o.wait ?? 1500))
    // big: {w,h} 화면보다 큰 그림(인스타 1080×1350 등)은 창 대신 개발자 도구 프로토콜로 그 크기 화면을 흉내 내어 찍는다
    if (o.big) {
      const dbg = win.webContents.debugger; dbg.attach('1.3')
      await dbg.sendCommand('Emulation.setDeviceMetricsOverride', { width: o.big.w, height: o.big.h, deviceScaleFactor: o.big.scale ?? 1, mobile: false })
      await new Promise((r) => setTimeout(r, 400))
      const { data } = await dbg.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: o.big.sel ? { ...(await win.webContents.executeJavaScript(`(() => { const r = document.querySelector(${JSON.stringify(o.big.sel)}).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })()`)), scale: 1 } : { x: 0, y: 0, width: o.big.w, height: o.big.h, scale: 1 } })
      fs.writeFileSync(o.out, Buffer.from(data, 'base64')); return
    }
    save(await win.webContents.capturePage(o.clip))
  } catch (e) { fs.writeFileSync(o.out + '.err', String((e && e.stack) || e)); process.exitCode = 1 } finally { app.quit() }
})
