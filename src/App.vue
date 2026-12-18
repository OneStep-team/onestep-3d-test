<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { createWorld, type Cell } from './game/World'
import { SIZE } from './game/Terrain'

const grid = ref(false)
const walking = ref(true)
const mask = ref(false)
function toggleMask() {
  mask.value = !mask.value
  world?.setMask(mask.value)
}
function resetView() {
  if(mask.value) toggleMask()
  world?.reset()
}
const stick = ref<HTMLElement>()
function switchView() {
  if(mask.value) toggleMask()
  walking.value = !walking.value
  world?.setWalking(walking.value)
}
const cell = ref<Cell | null>(null)
function toggleGrid() {
  grid.value = !grid.value
  world?.setGrid(grid.value)
}

const canvas = ref<HTMLCanvasElement>()
const failed = ref(false)
let world: ReturnType<typeof createWorld> | undefined

onMounted(() => {
  try {
    world = createWorld(canvas.value!, stick.value!, value => cell.value = value)
  } catch (error) {
    console.error(error)
    failed.value = true
  }
})
onUnmounted(() => world?.dispose())
</script>

<template>
  <main :class="{ walking }">
    <canvas ref="canvas" aria-label="한걸음 마을 · 드래그로 시점 회전"></canvas>
    <header>
      <svg width="34" height="34" viewBox="0 0 36 36" fill="#82a741" aria-hidden="true">
        <path d="M17 32Q17 23 14 21Q0 21 2 7Q16 6 17 18Q18 2 34 4Q35 21 20 21L21 32Z"/>
      </svg>
      <strong>한걸음</strong> 마을 실험실
    </header>
    <aside v-if="failed" role="alert">3D 화면을 열 수 없어요. 브라우저의 WebGL 2 지원을 확인해 주세요.</aside>
    <template v-else>
      <div v-show="walking" ref="stick" class="stick" aria-label="이동 조이스틱">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <path d="M45 13l5-5 5 5 M45 87l5 5 5-5 M13 45l-5 5 5 5 M87 45l5 5-5 5"/>
        </svg>
        <div></div>
      </div>
      <section>
        <b>{{ walking ? '내 위치' : SIZE + ' × ' + SIZE + ' m' }}</b>
        <span v-if="grid || walking" :title="walking ? '현재 위치 (m)' : '칸의 X, Z 최솟값 (m)'">
          <i>X {{ cell?.x ?? '–' }}</i><em>Z {{ cell?.z ?? '–' }}</em>
        </span>
      </section>
      <footer>
        <span>{{ walking ? 'WASD 이동 · Shift 달리기 · 드래그 회전' : '드래그 회전 · 우클릭 이동 · 휠 확대' }}</span>
        <button :aria-pressed="grid" @click="toggleGrid">▦ 1m 격자</button>
        <button @click="switchView">{{ walking ? '탑뷰' : '걷기' }}</button>
        <button v-if="!walking" :aria-pressed="mask" @click="toggleMask">충돌</button>
        <button @click="resetView">{{ walking ? '↺ 처음 시점' : '마을 전경' }}</button>
      </footer>
      <div v-if="mask" class="legend">빨간색은 지름 0.7m 캡슐의 중심이 들어갈 수 없는 곳</div>
      <div v-if="walking" class="hint">화면을 밀어 시점 회전<br>스틱을 끝까지 밀어 달리기</div>
    </template>
  </main>
</template>

<style>
main {
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  touch-action: none; overflow: hidden; position: relative;
  height: 100dvh;
  background: linear-gradient(#abdafa, #e5f5ff 64%, #fff6dc);
  color: #48452f;
  font: 600 14px system-ui, sans-serif;
}
canvas { display: block; width: 100%; height: 100%; cursor: grab }
canvas:active { cursor: grabbing }
header, footer, aside, section {
  position: absolute; display: flex; align-items: center; gap: 10px;
  background: #fff9e7; padding: 12px 20px; border-radius: 36px;
  box-shadow: 0 4px 0 #695e3920, 0 8px 24px #48708c12;
}
header { top: 4%; left: 4% }
section { right: 4%; top: 4%; height: 34px; font-variant-numeric: tabular-nums }
section span { display: flex; gap: 10px; white-space: nowrap; text-align: center }
i, em { font-style: normal; display: inline-block; min-width: 53px }
i { color: #b14525 }
em { color: #216487 }
strong { font-size: 23px; letter-spacing: -1px }
footer, aside { bottom: 5%; left: 50%; transform: translateX(-50%) }
footer { white-space: nowrap; padding: 8px 8px 8px 18px }
button {
  background: #dfecb9; color: #405025; font: inherit; border: 0;
  padding: 10px 14px; border-radius: 24px; cursor: pointer;
}
button:hover { background: #cde39b }
button[aria-pressed=true] { color: white; background: #567c39 }
.stick {
  position: absolute; left: max(5%, env(safe-area-inset-left)); bottom: max(7%, env(safe-area-inset-bottom));
  width: clamp(110px, 24vmin, 146px); aspect-ratio: 1; border-radius: 50%;
  background: #38572b45; border: 3px solid #fffbe0ce; color: #fffbe0;
  touch-action: none; cursor: move; box-shadow: 0 4px 18px #28371422;
}
.stick > * { pointer-events: none }
.stick div {
  position: absolute; inset: 31%; border-radius: 50%; background: #fff9e7;
  box-shadow: 0 4px 0 #a4b471, 0 6px 12px #3d48144d;
  transform: translate(var(--x, 0px), var(--y, 0px));
}
.hint { display: none; pointer-events: none }
.legend { position: absolute; bottom: calc(6% + 64px); left: 50%; transform: translateX(-50%);
  color: #9c302c; white-space: nowrap; background: #fff9e7; padding: 6px 10px; border-radius: 16px; font-size: 12px; pointer-events: none }
@media (max-width: 380px) {
  footer button { padding-inline: 8px }
  .legend { font-size: 11px }
}
@media (max-width: 960px), (pointer: coarse) {
  footer span { display: none }
  footer { padding: 4px; gap: 3px; bottom: max(12px, env(safe-area-inset-bottom)) }
  button { min-height: 44px; padding: 8px 12px }
  .walking footer { top: calc(80px + env(safe-area-inset-top)); bottom: auto }
  .hint {
    display: block; position: absolute; bottom: max(8%, env(safe-area-inset-bottom)); right: max(5%, env(safe-area-inset-right));
    text-align: right; line-height: 1.7; font-size: 12px; color: #324522; text-shadow: 0 1px 3px #fff;
  }
  header { left: max(2%, env(safe-area-inset-left)) }
  section { right: max(2%, env(safe-area-inset-right)) }
}
@media (max-width: 600px) {
  header, section { left: 50%; right: auto; transform: translateX(-50%); white-space: nowrap; height: 28px; padding: 5px 14px }
  header { top: calc(8px + env(safe-area-inset-top)) }
  section { top: calc(52px + env(safe-area-inset-top)) }
  .walking footer { top: auto }
  .walking .stick, .walking .hint { bottom: calc(76px + env(safe-area-inset-bottom)) }
  .walking header { display: none }
  .walking section { top: calc(8px + env(safe-area-inset-top)) }
}
@media (max-height: 500px) and (min-width: 601px) {
  header { display: none }
  section, .walking footer { top: max(8px, env(safe-area-inset-top)) }
  section { padding: 8px 12px }
  .walking footer { left: max(2%, env(safe-area-inset-left)); transform: none }
}
</style>
