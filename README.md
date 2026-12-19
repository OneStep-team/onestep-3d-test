# 한걸음 · 3D 마을 실험실

66 × 66m 마을을 걸으며 건물, 길, 식생의 간격과 캐릭터 시점을 확인하는 Vue 3 + Three.js 프로젝트입니다. 아래 GIF는 **탑뷰 → 마을 전경**을 누른 뒤 촬영한 화면입니다. 폭포와 바다의 윤슬, 바람에 흔들리는 나무를 볼 수 있습니다.

![한걸음 마을 전경에서 움직이는 폭포와 강, 해변, 나무](docs/screenshots/village-overview.gif)

**처음이라면** [설치와 실행](#start) → [마을과 단독 보기](#preview) → [모델 수정 요청](#request) 순서로 따라오세요. [추후 해야 할 일](#next)에서 화면 디자인과 배포 준비 항목을 확인하세요. **개발 과정은 [단계별 PR의 실행 화면 사진](#history)을 봐 주세요.**

<a id="start"></a>

## 1. 처음 설치하고 실행하기

[Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/), [VS Code](https://code.visualstudio.com/)를 설치하고 VS Code를 다시 엽니다. Node.js 22.14.0과 Chrome에서 확인했습니다. npm은 Node.js에 포함됩니다. 모델 확인에는 Blender가 필요 없습니다.

1. VS Code에서 **터미널 → 새 터미널**을 선택합니다. 저장할 폴더에서 아래 두 줄을 한 줄씩 실행합니다.

   ```sh
   git clone https://github.com/OneStep-team/onestep-3d-test.git
   cd onestep-3d-test
   ```

2. **파일 → 폴더 열기**에서 방금 받은 `onestep-3d-test` 폴더를 엽니다. 왼쪽에 `package.json`과 `assets`가 보이면 맞습니다. 명령 팔레트의 **Git: Clone**에 위 저장소 주소를 붙여 넣고 열어도 됩니다.
3. 이 폴더에서 **터미널 → 새 터미널**을 다시 열고 아래 명령을 실행합니다. 첫 설치와 `package-lock.json`이 바뀐 뒤에 필요합니다.

   ```sh
   npm ci
   ```

4. 왼쪽 **실행 및 디버그**(▶🐞)에서 **한걸음 마을** 또는 **GLB 단독 보기**를 선택한 뒤 **F5**를 누릅니다. 브라우저가 열리면 로딩이 끝날 때까지 기다립니다. [실행 설정](.vscode/launch.json)이 포함돼 있습니다.
5. 종료는 VS Code의 빨간 정지 버튼 또는 터미널에서 **Ctrl+C**입니다. 다음부터는 폴더를 열고 F5만 누르면 됩니다.

**터미널로 실행하려면** F5 대신 다음 명령을 사용합니다. 서버는 하나만 실행해도 두 화면을 모두 볼 수 있습니다.

```sh
npm run dev -- --host localhost --port 5174
```

Windows PowerShell에서 스크립트 실행 오류가 나면 `npm` 대신 `npm.cmd`를 사용하세요. 예를 들어 `npm.cmd ci`를 실행합니다. 5174 포트가 사용 중이면 터미널의 **Local** 주소를 기준으로 아래 링크의 포트를 바꾸세요. HTML 파일을 더블 클릭하거나 Live Server로 열면 모델 로더가 동작하지 않습니다.

### 서비스용 마을 빌드

기존 실험실은 `npm run dev`로 실행합니다. `npm run build`는 단독 뷰어와 원본 비교 기능을 포함한 실험실을 `dist/`에 만듭니다.

서비스용은 아래 두 명령을 순서대로 실행하세요.

```sh
npm run build:service
npm run preview:service
```

[마을 걷기](http://localhost:4175/)와 [마을 전경](http://localhost:4175/?view=overview)을 전환할 수 있습니다. 서비스에는 압축 GLB 43개만 포함합니다. 빌드가 끝나면 파일 수와 각 파일의 내용을 압축본과 대조하고 단독 뷰어가 제외됐는지 확인합니다. 배포할 때는 **`dist-service/`의 내용만** 웹 서버 루트에 올리세요. 파일을 수정한 뒤에는 빌드를 다시 실행하세요.

### STEP 17 모바일 렌더링 비교

서비스 빌드를 실행하고 [성능 비교](http://localhost:4175/?perf=compare)를 엽니다. 같은 장면에서 **최적화 전 / 최적화 후**를 누르면 다시 로드하지 않고 전환됩니다. **멈춤**으로 물결과 바람을 고정한 뒤 윤곽과 그림자를 비교하세요. 전환 후 재생하면 최근 약 1.2초 동안의 초당 렌더 횟수와 마지막 프레임의 그리기 호출 수, 삼각형 수를 확인할 수 있습니다.

- 기본 서비스는 시야 밖에 있는 반복 배치 모델을 그리기 대상에서 제외합니다. 해상도, 재질, 그림자와 이동 충돌 데이터는 유지합니다.
- 마을 전경에서는 대부분의 모델이 보여 차이가 작습니다. 걷기 시점에서 같은 방향을 보며 비교하세요. 정지 시 환경 애니메이션은 약 30 FPS로 동작합니다. 실제 기기별 성능은 따로 측정해야 합니다.

### STEP 18 PC와 태블릿에서 둘러보기

[서비스 화면](http://localhost:4175/)을 열고 오른쪽 위의 마을 전경 버튼으로 걷기와 전경을 전환합니다. 가로 화면의 둥근 화살표는 현재 위치에서 카메라만 초기화합니다.

| 환경 | 이동 | 카메라 |
| --- | --- | --- |
| PC | WASD, Shift 달리기 | 드래그 회전, 휠 확대·축소, M 전경 전환, R 시점 초기화 |
| 터치 | 왼쪽 스틱, 끝까지 밀면 달리기 | 한 손가락 회전, 두 손가락 확대·축소 |

전경에서 PC는 우클릭 드래그, 터치는 두 손가락 드래그로 화면을 옮깁니다. 화면을 회전하거나 창 크기를 바꿔도 카메라 방향과 직접 조절한 상대 확대 비율을 유지합니다.

<a id="preview"></a>

## 2. 마을과 단독 보기

| 확인할 것 | 서버를 켠 뒤 열기 |
| --- | --- |
| 캐릭터 시점에서 출발 | [마을 걷기](http://localhost:5174/) |
| 전체 배치와 동선 | [마을 전경](http://localhost:5174/?view=overview) |
| 원하는 파일만 회전하고 확대 | [단독 뷰어](http://localhost:5174/viewer.html) |
| 같은 모델을 두 화면에서 비교 | [분수 단독](http://localhost:5174/viewer.html?model=fountain) · [광장에 놓인 분수](http://localhost:5174/?model=fountain) |
| 건물 크기와 입구 | [주택](http://localhost:5174/?model=cottage) · [빵집](http://localhost:5174/?model=bakery) · [마을회관](http://localhost:5174/?model=town_hall) |
| 환경 애니메이션 | [폭포](http://localhost:5174/?model=waterfall) · [두 갈래 물길](http://localhost:5174/?model=outlet) · [강](http://localhost:5174/?model=river) · [모래사장 입구](http://localhost:5174/?model=estuary) · [해변](http://localhost:5174/?model=beach) |

### 새 물 모델 네 가지 확인하기

[분수](http://localhost:5174/viewer.html?model=fountain) · [폭포](http://localhost:5174/viewer.html?model=waterfall) · [강](http://localhost:5174/viewer.html?model=river) · [해변](http://localhost:5174/viewer.html?model=beach)

네 모델 중 하나를 열면 위쪽에 전환 버튼이 나타납니다. **Ⅱ 멈춤**으로 물을 정지하고 **▶ 재생**으로 다시 움직입니다. 동작 줄이기 설정이 켜져 있으면 재생 버튼을 눌러 시작하세요.

분수는 마을 광장에도 배치했습니다. 폭포·강·해변은 나무와 바위, 지형이 포함된 독립 타일입니다. 마을의 **가까이 보기**에서 폭포·두 갈래 물길·해변을 선택하고 **단독 보기**를 누르면 각각 해당 타일이 열립니다. 마을은 기존 다리와 길을 유지하면서 폭포의 낙수와 물보라를 4단 절벽에 맞추고, 강과 바다의 색상 및 노멀 맵을 곡선 수면에 입힙니다. 물길과 해변을 비교하려면 **폭포 → 두 갈래 물길 → 강** 또는 **두 갈래 물길 → 모래사장 입구 → 해변** 순서로 선택하세요.

### 분수로 연습하기

1. 마을에서 **GLB 40/40**가 뜨면 **가까이 보기 → 분수**를 선택합니다. 40은 마을에 배치하는 모델 종류 수입니다. 폭포·강·해변은 지형에 필요한 부분만 사용하므로 이 숫자에 포함되지 않습니다. 주황색 캡슐은 시점과 통로 폭을 확인하는 임시 캐릭터입니다.
2. **단독 보기**를 누릅니다. 위 목록에서 [GLB 폴더](assets/blender_lab/han_glb/glb)의 **111개 파일**을 선택할 수 있습니다. **정면 · 측면 · 기본 시점**으로 모양을 확인하고 화면의 가로 × 높이 × 깊이(m)를 기록합니다. 화면에 맞춰 자동으로 확대하므로 크기는 표시된 숫자로 비교합니다.
3. **마을에서 보기**로 같은 모델의 실제 위치를 확인합니다. **그 외 GLB**는 아직 마을에 연결되지 않아 **마을 전경**으로 돌아갑니다. 바람 애니메이션은 마을에서 확인하세요.
4. **GLB 40/40**를 누르면 기본 도형인 **블록아웃**으로 바뀝니다. 다시 누르면 복원됩니다. **Ⅱ / ▶**는 환경만 멈추거나 재생합니다. 기기의 동작 줄이기가 켜져 있으면 처음에는 정지 상태입니다.

| 파일 한 개를 볼 때 | 마을에서 비교할 때 |
| --- | --- |
| ![단독 뷰어에서 분수 크기와 형태 확인](docs/screenshots/water-assets/fountain.png) | ![광장 안의 분수와 벤치 사이 간격 확인](docs/screenshots/water-assets/plaza.png) |

### 걸어 보고 간격 재기

- **PC**에서 WASD로 이동하고 Shift로 달립니다. 드래그로 카메라를 돌립니다. **터치 화면**에서는 왼쪽 스틱을 밀고 화면을 드래그합니다. 스틱을 끝까지 밀면 달립니다. 걷기 시 카메라는 5.4m 거리에서 시작하고 마우스 휠이나 두 손가락 확대·축소로 거리를 바꿀 수 있습니다.
- 지형 배치 좌표는 52단위로 유지하며 월드에서는 66m로 펼칩니다. `Terrain.ts`의 `metresPerUnit`이 변환 비율입니다. 실험실 격자 한 칸은 1m입니다.
- **탑뷰 → 마을 전경**에서 전체를 봅니다. 드래그로 회전, 우클릭 드래그로 이동, 휠로 확대합니다. **1m 격자** 한 칸은 1 × 1m입니다.
- **탑뷰 → 충돌**의 빨간 영역은 지름 0.7m 캐릭터의 중심이 들어갈 수 없는 곳입니다. 출입문, 다리, 계단 옆에 지나갈 공간이 있는지 살핍니다. **걷기**로 돌아가 실제로 걸어 보세요.

<a id="request"></a>

## 3. 다음 작업과 수정 요청 방법

### 현재 적용 상태

- **STEP 13**에서 분수·폭포·강·해변 모델을 교체하고 단독 뷰어에 재생과 일시정지를 추가했습니다.
- **STEP 14**에서 마을의 4단 폭포와 강, 해안선을 기존 지형에 맞췄습니다. [모래사장 입구](http://localhost:5174/?model=estuary)에서 야자수 사이에 모래가 이어지는지 확인하세요. 걷기 모드에서는 예전 수로를 가로질러 이동할 수 있고 바다 앞에서 멈춥니다.
- **STEP 14 추가 작업**으로 해변을 넓히고 [선베드](http://localhost:5174/?model=beach_lounger)를 놓았습니다. [다리](http://localhost:5174/?model=bridge) 3개를 교체하고 [나무 계단](http://localhost:5174/?model=wood_stairs) 두 개 사이에 걸어 다닐 수 있는 잔디층을 남겼습니다.
- [시소](http://localhost:5174/?model=seesaw)와 [모래놀이대](http://localhost:5174/?model=sandbox), 빵집 테라스, 화분과 들꽃을 배치했습니다. 폭포 사이 수면에도 강의 물결을 적용하고 광장 가로등에 따뜻한 빛을 더했습니다.

- [마을회관 앞](http://localhost:5174/?model=fence)에는 절벽을 따라 판자 울타리 7구간을, [놀이터](http://localhost:5174/?model=playground)에는 기둥과 가로대만 보이는 울타리 3구간을 배치했습니다. 주택은 건물에 포함된 울타리를 사용합니다.

| 마을회관과 계단 입구 | 놀이터와 미끄럼틀 옆 통로 |
| --- | --- |
| ![계단 양옆의 판자 울타리](docs/screenshots/village-fence.png) | ![놀이터 가로대 울타리](docs/screenshots/village-playground.png) |

<a id="next"></a>

### 추후 해야 할 일

**화면 디자인**

- [x] **STEP 18 PC·태블릿 가로 화면** — 서비스 화면에서 16:9, 21:9, 4:3 비율과 화면 회전을 확인했습니다. 태블릿 실기기에서 터치 조작과 성능을 추가로 확인하세요.

**실서비스 적용 준비**

기본 마을은 압축된 GLB 43개를 요청합니다. 아래는 GLB 파일 크기의 합이며 JS와 디코더 용량은 제외했습니다. 원본 111개는 편집과 단독 뷰어용으로 유지합니다.

| 용도 | 파일 수 | 원본 | 압축본 |
| --- | ---: | ---: | ---: |
| [마을 배치 모델](src/game/Models.ts) | 40 | 53.99 MB | 32.16 MB |
| [폭포·강·해변](src/game/Waterways.ts) | 3 | 31.29 MB | 5.22 MB |
| **전체** | **43** | **85.28 MB** | **37.38 MB** |

[압축 마을 전경](http://localhost:5174/?view=overview)과 [원본 전경](http://localhost:5174/?props=original&water=original&view=overview)을 비교할 수 있습니다.

<details>
<summary>현재 마을에서 요청하는 GLB 43개 펼치기</summary>

[기준 폴더](assets/blender_lab/han_glb/glb)에서 아래 파일을 사용합니다. 화면의 `flowers_01`은 실제 파일명 `flowers_01_natural.glb`에 연결됩니다.

- 건물·시설 — `cottage.glb`, `bakery.glb`, `town_hall.glb`, `bus_stop.glb`, `bench.glb`, `bridge.glb`, `wood_stairs.glb`, `fence.glb`, `streetlamp.glb`, `fountain.glb`
- 놀이·휴식 — `slide.glb`, `swing.glb`, `seesaw.glb`, `sandbox.glb`, `cafe_set.glb`, `beach_lounger.glb`
- 화분 — `pot_daisy.glb`, `pot_marigold.glb`, `pot_pink.glb`, `pot_primrose.glb`, `pot_violet.glb`
- 나무·관목 — `apple_tree.glb`, `orange_tree.glb`, `pine.glb`, `palm.glb`, `foliage_06.glb`, `foliage_08.glb`, `foliage_12.glb`, `foliage_17.glb`
- 들꽃 — `flowers_01_natural.glb`, `flowers_02.glb`, `flowers_04.glb`, `flowers_05.glb`, `flowers_07.glb`, `flowers_08.glb`, `flowers_15.glb`
- 바위 — `rock_03.glb`, `rock_08.glb`, `rock_10.glb`, `rock_12.glb`
- 물 표현 — `waterfall.glb`, `river.glb`, `beach.glb`

</details>

1. [x] **서비스 빌드 분리** — 서비스 빌드는 압축본 43개만 포함합니다. 아래 명령으로 별도 생성하고 검증합니다.
2. [x] **마을 GLB 경량화** — 물 모델은 마을에 필요한 부분만 추출하고 메시를 Meshopt로 압축했습니다. 텍스처 해상도는 유지했습니다.
3. [x] **압축 전후 화면 비교** — Chrome에서 같은 시점과 시간으로 비교한 9개 화면 중 8개가 일치했고 울타리 근접 화면에서만 2픽셀 차이가 있었습니다. 실기기 성능은 별도로 측정해야 합니다.
4. [ ] **배치와 충돌 회귀 검사** — 메시·재질 이름과 축, 크기, 바닥 기준점을 보존합니다. 특히 울타리의 `Pickets`, 그네의 `Seat`, 물 재질 이름을 확인합니다. 압축본을 읽도록 검사를 맞춘 뒤 `npm test`와 `npm run build`를 실행하고 다리, 계단, 출입구를 직접 걸어 봅니다.
5. [ ] **실기기 성능과 복구 확인** — 모바일·태블릿·PC에서 첫 방문과 재방문 시 전송량, 조작 가능 시점, 걷기 중 FPS와 메모리를 기록합니다. 느린 네트워크나 다운로드 실패 시 대체 도형과 재시도를 확인하고, 배포 후 문제가 생기면 이전 파일로 복구할 수 있게 버전을 관리합니다.

### 모델 수정 요청

**수정을 요청하는 팀원**은 파일명과 원하는 변화, 유지할 부분을 알려 주세요. 단독 보기와 마을 화면을 한 장씩 붙이면 위치와 크기를 확인하기 쉽습니다. 아래 문장을 복사해 바꿔 쓰세요.

> `fountain.glb`의 석재 테두리를 조금 더 둥글고 밝은 베이지색으로 다듬어 주세요. 현재 크기 3.76 × 2.22 × 3.75m와 광장 중심 위치, 물줄기 움직임은 유지해 주세요. 적용 후 벤치 사이를 한 바퀴 걸을 수 있는지 확인하고 정면, 측면, 마을 배치 전후 사진을 PR에 올려 주세요.

### 직접 교체하는 사람을 위한 순서

1. 작업 중인 변경을 먼저 저장하고 최신 `dev`에서 작업 브랜치를 만듭니다.

   ```sh
   git switch dev
   git pull --ff-only
   git switch -c codex/refine-fountain
   ```

2. [assets/blender_lab/han_glb/glb](assets/blender_lab/han_glb/glb) 안의 대상 파일을 **같은 이름**으로 교체합니다. 저장소 밖 폴더나 별도 다운로드는 필요 없습니다. 일반적으로 1단위는 1m, Y축은 위, 정면은 +Z입니다. 기존 모델의 바닥 기준점, 크기와 축을 먼저 확인하세요.

   **마을에 반영하려면** 폭포·강·해변은 `npm run compact:water`, 분수와 나머지 마을 모델은 `npm run compact:props`를 실행합니다. 생성된 `water-compact` 또는 `props-compact` 폴더의 GLB와 `sizes.json`도 원본과 함께 커밋하세요.
3. 단독 뷰어에서 **파일 다시 읽기**를 누르고 마을은 새로고침합니다. 새 파일이 목록에 없으면 서버를 재시작합니다. 새 파일을 폴더에 넣으면 단독 목록에는 나타나지만 마을에 자동 배치되지는 않습니다.
4. 아래 표에서 해당 항목을 점검한 뒤 `npm test`와 `npm run build`를 실행합니다. 테스트는 주요 목적지 접근, 장애물, 다리 판자 높이, 식생과 길·물의 겹침 등을 검사합니다. 모델의 외형과 카메라 가림은 직접 비교해야 합니다.
5. `git status`로 파일을 확인하고 수정한 GLB와 필요한 코드만 커밋합니다. 작업 브랜치에서 `dev`로 PR을 열고 이슈 번호, 크기 변화, 테스트 결과와 전후 사진을 첨부합니다.

| 바뀐 내용 | 함께 확인할 곳 |
| --- | --- |
| 새 모델, 파일명, 가까이 보기 | [Models.ts](src/game/Models.ts)의 모델 목록, GLB 경로 목록, `focus`·`height`·`span`. 반복 모델은 단색 재질을 묶으므로 텍스처나 투명 재질을 추가했다면 로딩 경고도 확인합니다. |
| 위치, 회전, 스케일, 대체 도형 | [Village.ts](src/game/Village.ts)의 `lots`, `place`, `slot`, `mark`와 충돌 도형. 놀이터와 단차는 [Terraces.ts](src/game/Terraces.ts)에서 맞춥니다. |
| 통로 폭과 지면 높이 | [Collision.ts](src/game/Collision.ts)의 `bridgeSize`, `deck` 및 [배치 검사](scripts/check-layout.mjs)의 개수와 접근 좌표. 다리 3곳은 같은 GLB를 사용합니다. |
| 분수·그네·식생의 움직임 | [Environment.ts](src/game/Environment.ts). [Water.ts](src/game/Water.ts)는 `Water_` 수면에 색상·노멀 맵을 사용하고 `Fall_`·`Jet_` 재질의 무늬를 이동합니다. 그네의 `Seat` 메시와 회전축 높이 2.23m가 바뀌면 연결 코드도 수정합니다. |
| 그림자와 바닥 질감 | [Daylight.ts](src/game/Daylight.ts)의 `footprints`와 [Surfaces.ts](src/game/Surfaces.ts). 마을의 고정 그림자는 모델 전환 때 갱신됩니다. |
| 꽃과 지형 | 마을의 `flowers_01`은 `flowers_01_natural.glb`를 사용합니다. 나머지 들꽃은 마을에서만 받침을 숨기고 4cm 내립니다. 강·해변의 Water_river, Water_sea 재질과 폭포의 Fall_ 메시를 유지하세요. 위치와 높이가 바뀌면 [Waterways.ts](src/game/Waterways.ts)의 낙수 기준점, Village.ts의 물길과 충돌을 확인하세요. |

### 실행이 안 될 때

- `npm`을 찾지 못하면 Node.js 설치 후 VS Code를 완전히 다시 엽니다. `package.json`이 없다는 메시지가 나오면 열어 둔 폴더를 확인합니다.
- 화면이 비어 있으면 WebGL 2를 지원하는 최신 브라우저에서 하드웨어 가속을 확인합니다. `GLB 없음` 또는 개수가 부족하면 폴더와 파일명 대소문자, 브라우저 개발자 도구의 Console에서 `GLB 로딩 실패`를 확인합니다.
- 모델이 작아 보이거나 떠 있으면 단독 화면의 치수와 마을의 1m 격자를 비교한 뒤 배치의 높이와 스케일을 점검합니다. 변경 전후를 비교할 때는 같은 시점에서 환경을 잠시 멈춥니다.

<a id="history"></a>

## 4. STEP 1~14 개발 기록

**각 PR 본문의 실행 화면 사진**에서 단계별 변화를 확인할 수 있습니다. STEP 6~12는 당시 캡처와 함께 한 작업 트리의 코드를 기능별로 나눠 기록했습니다. 실행은 이 저장소의 최신 `main`에서 진행하세요.

| STEP | 작업 | 이슈 | 실행 화면 |
| --- | --- | --- | --- |
| 1 | 첫 장면과 카메라 | [#1](https://github.com/OneStep-team/onestep-3d-test/issues/1) | [PR #6 사진](https://github.com/OneStep-team/onestep-3d-test/pull/6) |
| 2 | 1m 격자와 좌표 | [#2](https://github.com/OneStep-team/onestep-3d-test/issues/2) | [PR #7 사진](https://github.com/OneStep-team/onestep-3d-test/pull/7) |
| 3 | 모바일 조작과 3인칭 시점 | [#3](https://github.com/OneStep-team/onestep-3d-test/issues/3) | [PR #8 사진](https://github.com/OneStep-team/onestep-3d-test/pull/8) |
| 4 | 마을 배치와 계단식 지형 | [#4](https://github.com/OneStep-team/onestep-3d-test/issues/4) | [PR #9 사진](https://github.com/OneStep-team/onestep-3d-test/pull/9) |
| 5 | 충돌 영역과 보행 경로 | [#5](https://github.com/OneStep-team/onestep-3d-test/issues/5) | [PR #10 사진](https://github.com/OneStep-team/onestep-3d-test/pull/10) |
| 6 | GLB 로딩과 블록아웃 비교 | [#11](https://github.com/OneStep-team/onestep-3d-test/issues/11) | [PR #18 사진](https://github.com/OneStep-team/onestep-3d-test/pull/18) |
| 7 | 지형 질감과 자연광 적용 | [#12](https://github.com/OneStep-team/onestep-3d-test/issues/12) | [PR #19 사진](https://github.com/OneStep-team/onestep-3d-test/pull/19) |
| 8 | 건물과 과일나무 배치 및 단독 뷰어 | [#13](https://github.com/OneStep-team/onestep-3d-test/issues/13) | [PR #20 사진](https://github.com/OneStep-team/onestep-3d-test/pull/20) |
| 9 | 광장과 놀이터 공공시설 교체 | [#14](https://github.com/OneStep-team/onestep-3d-test/issues/14) | [PR #21 사진](https://github.com/OneStep-team/onestep-3d-test/pull/21) |
| 10 | 놀이터 이동과 강변 식생 배치 | [#15](https://github.com/OneStep-team/onestep-3d-test/issues/15) | [PR #22 사진](https://github.com/OneStep-team/onestep-3d-test/pull/22) |
| 11 | 물길과 자연환경 애니메이션 | [#16](https://github.com/OneStep-team/onestep-3d-test/issues/16) | [PR #23 사진](https://github.com/OneStep-team/onestep-3d-test/pull/23) |
| 12 | 마을과 모델 뷰어의 조명 및 색감 통일 | [#17](https://github.com/OneStep-team/onestep-3d-test/issues/17) | [PR #24 사진](https://github.com/OneStep-team/onestep-3d-test/pull/24) |
| 13 | 물 모델 4개와 단독 뷰어 애니메이션 | [#30](https://github.com/OneStep-team/onestep-3d-test/issues/30) | [PR #31 사진](https://github.com/OneStep-team/onestep-3d-test/pull/31) |
| 14 | 4단 폭포와 바위 | [#32](https://github.com/OneStep-team/onestep-3d-test/issues/32) | [PR #35 사진](https://github.com/OneStep-team/onestep-3d-test/pull/35) |
| 14 | 강과 두 갈래 물길 | [#33](https://github.com/OneStep-team/onestep-3d-test/issues/33) | [PR #36 사진](https://github.com/OneStep-team/onestep-3d-test/pull/36) |
| 14 | 해안선과 파도 적용 | [#34](https://github.com/OneStep-team/onestep-3d-test/issues/34) | [PR #37 사진](https://github.com/OneStep-team/onestep-3d-test/pull/37) |
| 14 | 서쪽 물길 단축과 모래사장 보행 구간 복원 | [#38](https://github.com/OneStep-team/onestep-3d-test/issues/38) | [PR #39 사진](https://github.com/OneStep-team/onestep-3d-test/pull/39) |
| 14 | 해변 선베드와 마을 소품, 윤슬과 조명 개선 | [#41](https://github.com/OneStep-team/onestep-3d-test/issues/41) | [PR #42 전경 GIF와 사진](https://github.com/OneStep-team/onestep-3d-test/pull/42) |
| 14 | 마을회관·놀이터 울타리와 서비스 적용 준비 | [#44](https://github.com/OneStep-team/onestep-3d-test/issues/44) | [PR #45 전경 GIF와 사진](https://github.com/OneStep-team/onestep-3d-test/pull/45) |
