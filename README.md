# 한걸음 · 3D 마을 실험실

Vue 3와 Three.js로 마을을 직접 걸어 보며 길의 폭, 카메라 시야, 건물 사이의 간격을 검증하는 웹 프로젝트입니다. 52 × 52m 맵에 분수 광장, 놀이터, 빵집과 마을회관을 배치했습니다. 폭포 아래에서 갈라진 물길은 해변과 광장 쪽으로 이어집니다.

![분수 광장을 중심으로 집과 놀이터, 빵집, 회관, 폭포가 배치된 마을 전경](docs/screenshots/step-4.png)

## 실행하기

**[STEP 5 소스 보기](https://github.com/OneStep-team/onestep-3d-test/tree/feat/%235-collision)** · [충돌 검사 코드](https://github.com/OneStep-team/onestep-3d-test/blob/feat/%235-collision/scripts/check-layout.mjs)

`main`에는 개발 기록과 화면을 모았습니다. 아래 명령은 이동과 충돌 검증까지 포함한 STEP 5 브랜치를 받습니다. Node.js 22.14와 npm, WebGL 2를 지원하는 브라우저에서 확인했습니다.

```sh
git clone --branch "feat/#5-collision" https://github.com/OneStep-team/onestep-3d-test.git
cd onestep-3d-test
npm ci
npm run dev
```

터미널에 표시되는 로컬 주소를 엽니다. 시작 지점에서 앞으로 걸으면 분수 광장에 도착합니다. **탑뷰 → 마을 전경**으로 전체 지형을 살펴보고 **걷기**로 돌아오면 이동한 위치가 유지됩니다.

| 동작 | 모바일 | PC |
| --- | --- | --- |
| 걷기와 달리기 | 왼쪽 스틱을 끝까지 밀면 달리기 | WASD와 Shift |
| 카메라 회전 | 화면 드래그 | 마우스 드래그 |
| 확대와 축소 | 두 손가락으로 벌리기와 오므리기 | 휠 |
| 배치 확인 | 탑뷰에서 격자 또는 충돌 선택 | 탑뷰에서 격자 또는 충돌 선택 |

## 단계별 개발 기록

| 단계 | 바뀐 점 | 이슈 | PR | 화면 |
| --- | --- | --- | --- | --- |
| STEP 1 | 과일나무와 2m 잔디 블록으로 조명과 카메라 확인 | [#1](https://github.com/OneStep-team/onestep-3d-test/issues/1) | [#6](https://github.com/OneStep-team/onestep-3d-test/pull/6) | [보기](docs/screenshots/step-1.png) |
| STEP 2 | 40m 평지에 1m 격자와 칸 좌표 표시 | [#2](https://github.com/OneStep-team/onestep-3d-test/issues/2) | [#7](https://github.com/OneStep-team/onestep-3d-test/pull/7) | [보기](docs/screenshots/step-2.png) |
| STEP 3 | 모바일 조이스틱과 3인칭 카메라 연결 | [#3](https://github.com/OneStep-team/onestep-3d-test/issues/3) | [#8](https://github.com/OneStep-team/onestep-3d-test/pull/8) | [보기](docs/screenshots/step-3.png) |
| STEP 4 | 52m로 확장하고 다리 세 곳과 계단식 지형 배치 | [#4](https://github.com/OneStep-team/onestep-3d-test/issues/4) | [#9](https://github.com/OneStep-team/onestep-3d-test/pull/9) | [보기](docs/screenshots/step-4.png) |
| STEP 5 | 충돌 처리와 11개 목적지의 도달 가능성 검사 | [#5](https://github.com/OneStep-team/onestep-3d-test/issues/5) | [#10](https://github.com/OneStep-team/onestep-3d-test/pull/10) | [보기](docs/screenshots/step-5.png) |

각 PR은 직전 단계에서 달라진 부분을 보여 줍니다. 첫 PR의 기준 브랜치는 `dev`입니다. 이전 Git 기록이 없는 STEP 1~4는 개발 기록과 현재 소스를 바탕으로 재구성했습니다. 각 화면은 해당 단계의 빌드를 브라우저에서 실행해 캡처했습니다.

## 충돌과 보행 검증

| 분수 앞에서 멈춘 캡슐 | 탑뷰의 충돌 범위 |
| --- | --- |
| ![분수 접근](docs/screenshots/step-5-walk.png) | ![장애물, 물과 절벽의 진입 제한 영역](docs/screenshots/step-5.png) |

빨간 영역은 지름 0.7m 캡슐의 중심이 들어갈 수 없는 곳입니다. 나무는 줄기를 기준으로 막고, 물 위에서는 다리 난간 안쪽을 통과할 수 있습니다.

- `npm test`는 시작점에서 10cm 간격으로 경로를 탐색합니다. 광장, 주택, 놀이 공간, 해변, 빵집, 회관, 정류장 등 11개 지점과 장애물 충돌을 검사합니다.
- 다리와 계단은 5cm 간격으로 통과 가능한 폭을 확인합니다. 해변 쪽 다리는 최소 1.95m, 나머지 두 다리는 최소 2.10m, 회관 계단은 최소 2.55m입니다.
- `npm run build`는 TypeScript 검사와 Vite 프로덕션 빌드를 실행합니다.

## 다음 단계

현재 마을은 기본 도형으로 만든 블록아웃입니다. 다음 단계에서는 GLB 모델을 일부 배치해 크기, 충돌 범위, 실기기 성능을 비교합니다. 원본 GLB와 Blender 제작 스크립트는 이 저장소에 포함하지 않았습니다.
