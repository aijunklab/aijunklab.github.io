# CLAUDE.md

## 프로젝트 개요

인스타·스레드 부계정 @ai.junklab의 작품 모음 사이트. 충남 체육교사가 AI·바이브코딩으로 만든 교사 도구와 딴짓 게임을 카드로 보여 주고, 바로 실행(웹)하거나 내려받게(Windows exe) 한다. 정적 사이트, GitHub Pages(`aijunklab/aijunklab.github.io`) 배포. 설계: `../docs/superpowers/specs/2026-12-14-ai-junklab-site-design.md`

## 명령

- `npm test` — `node --test "tests/*.test.mjs"` (Node 24는 폴더 인자를 파일로 읽어서 글롭을 쓴다)
- `npm run build` — `works.json` → 홈 카드·`works/<slug>/` 상세 쪽·글꼴 링크 생성 + `src/hero*.js`를 esbuild로 묶어 `assets/hero.js` 생성. 작품이나 3D를 바꾸면 반드시 다시 돌리고 결과물까지 커밋한다(Pages는 빌드하지 않고 그대로 올린다).
- `node tools/serve.mjs [포트=4173]` — 미리보기 서버.
- 화면 캡처: `SHOOT='<JSON>' node ../haemin-catch/node_modules/electron/cli.js tools/shoot.cjs`. 옵션은 `tools/shoot.cjs` 맨 위 주석. 주소를 명령줄 인자로 주면 Electron 기본 실행기가 그 주소를 열어버려서 환경 변수로 넘긴다. 결과는 파일로 확인한다(main 출력이 콘솔에 안 보임). 화면보다 큰 그림(인스타 1080×1350)은 `"offscreen":true,"big":{"w":1080,"h":1350}`.
- 인스타 카드뉴스 영상: `tools/record.cjs`(REC 환경 변수, 웹 화면을 JPEG 프레임으로 녹화)로 작품을 실제로 돌려 찍고, `tools/compose.cjs`(COMP)로 카드 틀 PNG의 화면 자리에 얹어 mp4(H.264, ffmpeg 없이 Chromium MediaRecorder)로 굽는다. 옵션은 각 파일 맨 위 주석. 카드뉴스는 가독성이 먼저다(칩 버튼·작아서 안 읽히는 캡처 금지, 기능 중심).

## 구조

- `works.json`: 작품 목록의 유일한 출처. 게임처럼 단축키로 시작하는 작품은 `howto`(hotkey·steps·keys·tips)를 넣으면 설명창에 게임 방법이 나온다. `version`(1.0.0 꼴)·`updated`(YYYY-MM)·`changes`([YYYY-MM-DD, 문구] 목록, 최신 5개 표시)는 설명창의 버전 줄과 업데이트 기록이 된다. 기록은 실제 커밋·작업 날짜에서 뽑는다. `lib/works.mjs`의 `validateWorks`가 검사하고 최신순으로 정렬한다. 검사에 실패하면 빌드는 아무 파일도 쓰지 않는다.
- `lib/render.mjs`: 카드·설명창·상세·머리글·바닥글 HTML. 카드의 작품 이름(과 화면)을 누르면 카드 안의 `<dialog class="sheet">` 설명창이 열린다(`assets/filter.js`). `/works/<slug>/` 상세 쪽은 링크 공유와 미리보기 이미지용으로 남겨 둔다. 사용자 글은 전부 `escapeHtml`을 거친다. `index.html`/`404.html`의 머리글·바닥글과 문의 창(`<!-- contact:start -->`)은 빌드가 이 함수들 출력으로 갈아 끼운다(손으로 고치지 않는다). 문의 보내기는 `lib/build.mjs`의 `CONTACT_KEY`(Web3Forms 접근 키)가 있으면 바로 전송, 비어 있으면 메일 앱을 연다.
- `lib/build.mjs`: `<!-- works:start -->`~`<!-- works:end -->` 사이를 카드로 갈아 끼우고, 없어진 작품의 `works/<slug>/` 폴더는 지운다. 제목 글꼴은 Google Fonts `text=` 부분 글꼴이라 제목에 새 글자가 생기면 빌드가 링크를 다시 계산한다.
- `notes/<이름>.md`: 연구 노트 원고(머리말 title·date·work·summary·draft). 빌드가 `notes/<이름>/index.html`과 홈 노트 칸(`<!-- notes:start -->`), 그 작품 설명창의 "만든 이야기 읽기"를 만든다. `draft: true`는 공개 빌드에서 빠지고 `node build.mjs --drafts`로만 미리 본다(그 상태로 커밋 금지). `works.json`의 `usage`는 설명창 "수업에서는" 한 줄.
- `src/hero.js` 상호작용: 노트북 화면 클릭 → 그 작품 설명창, 캐릭터 클릭 → 깡충, 고개는 마우스를 따라봄. 둘레의 공 세 개(`hero-scene.js`의 `BALLS`, 무늬는 `src/ball-skins.js`(몰텐 느낌 농구공·미카사 느낌 배구공·클래식 축구공, 색+높이 → bumpMap))를 누르면 3D에서 빠져나와 화면 고정 투명 캔버스에서 튀고(`src/bounce.js`, 날아다니는 공을 누르면 다시 차올림), 멈추면 제자리로 돌아온다. 정지 그림이 먼저 떠 있다가 첫 장면이 그려지면 `#stage.live`로 맞바꾼다.
- 방문 통계: `assets/filter.js`가 `window.goatcounter`가 있을 때만 설명창 열기(`open-<slug>`)와 실행·내려받기(`data-count`)를 센다. 통계는 aijunklab.goatcounter.com(쿠키 없음), 스크립트 태그는 `index.html` 머리에 있다. 카드의 누른 횟수(`.hits`)는 같은 통계의 `/counter/<data-count>.json`을 읽어 10 이상일 때만 보인다(최대 4시간 늦음). GoatCounter 설정 "Allow adding visitor counts"가 꺼지면 줄이 숨는다. 설치형 작품은 내려받기를 누르면 설명창이 설치 안내 위치로 열린다.
- `src/hero-scene.js`: 3D 모양(노트북+인형). 렌더러 없이 만들 수 있어 `tests/hero-scene.test.mjs`가 앞머리·정수리·앉은 높이·신발 높이·손 흔드는 팔 방향을 검사한다. `src/hero.js`: 렌더러·애니메이션·화면 라벨(works.json 최신 3개). 움직임 줄이기 설정이거나 WebGL이 없으면 `assets/hero-still.jpg`(흰 바탕으로 찍어 `mix-blend-mode:multiply`로 모눈이 비침)를 대신 보여 준다.
- `demo/fitness/`: 배포하지 않는 체력단련 앱의 둘러보기 데모(가짜 DB, 학교 이름 가림). 직접 고치지 말고 `../체력단련 앱`에서 `npm run build:demo` 후 `demo/dist`를 통째로 복사한다. works.json의 `run.type: "demo"`는 "둘러보기" 버튼이 된다.
- 연구실 기록 느낌: 카드마다 실험 번호(`EXP-001`이 가장 오래된 작품, 빌드가 `no`를 매김). 만든 것 맨 뒤에는 늘 "연구 중" 카드(`renderNextCard`, 다음 번호·404 빈 화면·아이디어 보내기 → 문의 창)가 붙고 분류 거르기에 숨지 않는다(`article.tag.next`). 3D 책상에는 수업에서 실제로 쓰는 검은 디지털 스톱워치(책상에 눕혀 둠, 액정 그림은 `src/hero.js`의 `watchFace`, 회사 로고 글자 없이)·접시콘(`hero-scene.js`의 `buildProps`).
- `assets/site.css`: 색은 맨 위 변수. 로고(`assets/brand/logo.png`)에 맞춘 키치한 톤: 검정 잉크·회색 모눈·흰 다이컷 스티커 카드(살짝 기울임)·제목은 Black Han Sans(`serifFontHref`, 이름만 예전 명조 시절)·큰 제목 끝 주황 점(`--dot`). 만든 것·노트 섹션 제목만 Pretendard 900(Black Han Sans는 너무 두꺼웠다). 3D 인형 가슴에도 같은 로고(`src/hero.js`의 `badge`)를 붙이고, 인형을 바꾸면 `assets/hero-still.jpg`를 흰 바탕으로 다시 찍는다. 3D 화면 라벨 색(`src/hero.js`의 `KIND`)과 `tools/og.html`(링크 미리보기, 같은 모눈·띠·제목·스티커·로고 틀, slug 없이 찍으면 `home.png`)은 CSS 변수를 못 써서 hex를 직접 맞춘다.

## 작품 추가

1. `works.json`에 항목 추가(slug는 소문자-하이픈, date는 YYYY-MM, 다운로드는 size 필수).
2. `assets/shots/<slug>.jpg` 캡처(1280px). 학생 이름은 가짜만. 투명 오버레이 게임은 실제 화면을 찍지 말고(바탕화면이 찍힘) 게임 HTML만 따로 띄워 찍는다(`tools/stub-offside.cjs` 참고).
3. `tools/og.html?slug=<slug>`를 1200×630으로 찍어 `assets/og/<slug>.png`.
4. `npm run build` 후 커밋.

## 지킬 것

- 실명·얼굴·실명 계정 URL을 공개 자료에 넣지 않는다. 신원은 "충남 체육교사"까지만.
- 제목(헤드라인)에 마침표·쉼표를 쓰지 않는다. 작품 문구에도 쉼표를 쓰지 않는다(AI 티). `validateWorks`가 쉼표를 거부한다.
- PDF 작품은 `assets/pdf/`에 두고 `run`을 `{type:"pdf", url: 문제편, guide: 해설편, size}`로 적는다(버튼 두 개).
- exe는 GitHub Releases에 올리고 `works.json`의 url·size를 실제 값으로 바꾼다.
