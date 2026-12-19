<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { createWorld } from './game/World'
import { names } from './game/Models'

const canvas = ref<HTMLCanvasElement>()
const stick = ref<HTMLElement>()
const ready = ref(false)
const failed = ref(false)
const walking = ref(true)
let world: ReturnType<typeof createWorld> | undefined

const query = new URLSearchParams(location.search)
const compare = query.get('perf') === 'compare'
const optimized = ref(true)
const motion = ref(!matchMedia('(prefers-reduced-motion: reduce)').matches)
const calls = ref(0)
const triangles = ref(0)
const fps = ref('–')
let started = 0
let frames = 0

function resetSample() {
  started = 0
  frames = 0
  fps.value = '–'
}
function measure(draws: number, faces: number) {
  calls.value = draws
  triangles.value = faces
  const now = performance.now()
  if (!ready.value || !motion.value || document.hidden) return
  if (!started) { started = now; return }
  frames++
  if (now - started >= 1200) {
    fps.value = (frames * 1000 / (now - started)).toFixed(1)
    frames = 0
    started = now
  }
}
function select(value: boolean) {
  optimized.value = value
  resetSample()
  world?.setOptimized(value)
}
function toggleMotion() {
  motion.value = !motion.value
  resetSample()
  world?.setMotion(motion.value)
}
function switchView() {
  resetSample()
  walking.value = !walking.value
  world?.setWalking(walking.value)
  if (!walking.value) world?.reset()
}

onMounted(async () => {
  try {
    world = createWorld(canvas.value!, stick.value!, () => {}, 'compact', 'compact', true, compare ? measure : undefined)
    if (compare) document.addEventListener('visibilitychange', resetSample)
    world.setMotion(motion.value)
    const loaded = await world.ready
    if (!world) return
    if (loaded.length !== names.length || !world.hasWater(true)) {
      throw new Error('Incomplete village assets')
    }
    if (query.get('view') === 'overview') switchView()
    ready.value = true
  } catch (error) {
    console.error(error)
    failed.value = true
  }
})
onUnmounted(() => {
  document.removeEventListener('visibilitychange', resetSample)
  world?.dispose()
  world = undefined
})
</script>

<template>
  <main>
    <canvas ref="canvas" aria-label="한걸음 마을 · 드래그로 시점 회전"></canvas>
    <div v-show="walking && ready" ref="stick" class="stick" aria-label="이동 조이스틱">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M45 13l5-5 5 5 M45 87l5 5 5-5 M13 45l-5 5 5 5 M87 45l5 5-5 5"/>
      </svg>
      <div></div>
    </div>
    <section v-if="ready && compare" aria-label="렌더링 비교">
      <div class="options">
        <button :aria-pressed="!optimized" @click="select(false)">최적화 전</button>
        <button :aria-pressed="optimized" @click="select(true)">최적화 후</button>
        <button @click="toggleMotion">{{ motion ? '멈춤' : '재생' }}</button>
      </div>
      <div class="stats">{{ fps }} FPS · 호출 {{ calls }} · 삼각형 {{ triangles.toLocaleString('ko-KR') }}</div>
    </section>
    <button class="view" v-if="ready" @click="switchView">{{ walking ? '마을 전경' : '걷기' }}</button>
    <div v-else class="loading">
      <p v-if="failed" role="alert">마을을 열지 못했어요. 연결과 브라우저의 WebGL 2 지원을 확인해 주세요.</p>
      <p v-else role="status">마을을 불러오고 있어요…</p>
    </div>
  </main>
</template>

<style scoped>
button, p {
  background: #fff9e7; color: #48452f; border: 1px solid #fff;
  border-radius: 28px; padding: 12px 20px; font: inherit;
  box-shadow: 0 3px 12px #493c2826;
}
section {
  position: absolute; top: max(16px, env(safe-area-inset-top)); left: max(12px, env(safe-area-inset-left));
  padding: 5px; background: #fff9e7f5; box-shadow: 0 3px 12px #493c2826; border-radius: 19px;
}
.options { display: flex; gap: 3px }
.options button { flex: auto; padding: 9px 6px; font-size: 13px; background: transparent; border: none; box-shadow: none; cursor: pointer }
.options [aria-pressed=true] { color: white; background: #516d36 }
.stats { padding: 5px 7px; font-size: 12px; font-variant-numeric: tabular-nums }
@media(max-width: 370px) { section + .view { top: calc(91px + env(safe-area-inset-top)) } }
.view {
  position: absolute; top: max(16px, env(safe-area-inset-top));
  right: max(16px, env(safe-area-inset-right)); cursor: pointer;
}
.loading { position: absolute; inset: 0; display: grid; place-items: center; background: inherit; padding: 20px }
</style>
