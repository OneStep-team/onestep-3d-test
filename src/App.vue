<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { createWorld, type Cell } from './game/World'
import { SIZE } from './game/Terrain'

const grid = ref(true)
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
    world = createWorld(canvas.value!, value => cell.value = value)
  } catch (error) {
    console.error(error)
    failed.value = true
  }
})
onUnmounted(() => world?.dispose())
</script>

<template>
  <main>
    <canvas ref="canvas" aria-label="마을 평지 · 드래그로 시점 회전"></canvas>
    <header>
      <svg width="34" height="34" viewBox="0 0 36 36" fill="#82a741" aria-hidden="true">
        <path d="M17 32Q17 23 14 21Q0 21 2 7Q16 6 17 18Q18 2 34 4Q35 21 20 21L21 32Z"/>
      </svg>
      <strong>한걸음</strong> 마을 실험실
    </header>
    <aside v-if="failed" role="alert">3D 화면을 열 수 없어요. 브라우저의 WebGL 2 지원을 확인해 주세요.</aside>
    <template v-else>
      <section>
        <b>{{ SIZE }} × {{ SIZE }} m</b>
        <span v-if="grid">칸 좌표
          <i>X {{ cell?.x ?? '–' }}</i><em>Z {{ cell?.z ?? '–' }}</em>
        </span>
      </section>
      <footer>
        <span>드래그 회전 · 우클릭 이동 · 휠 확대</span>
        <button :aria-pressed="grid" @click="toggleGrid">▦ 1m 격자</button>
        <button @click="world?.reset(true)">탑뷰</button>
        <button @click="world?.reset()">↺ 처음 시점</button>
      </footer>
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
@media(max-width:680px){footer span{display:none} header,section{font-size:12px;padding:4px 8px;top:8px} section{top:65px}}
</style>
