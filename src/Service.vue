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

function switchView() {
  walking.value = !walking.value
  world?.setWalking(walking.value)
  if (!walking.value) world?.reset()
}

onMounted(async () => {
  try {
    world = createWorld(canvas.value!, stick.value!, () => {})
    world.setMotion(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    const loaded = await world.ready
    if (!world) return
    if (loaded.length !== names.length || !world.hasWater(true)) {
      throw new Error('Incomplete village assets')
    }
    if (new URLSearchParams(location.search).get('view') === 'overview') switchView()
    ready.value = true
  } catch (error) {
    console.error(error)
    failed.value = true
  }
})
onUnmounted(() => {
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
    <button v-if="ready" @click="switchView">{{ walking ? '마을 전경' : '걷기' }}</button>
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
button {
  position: absolute; top: max(16px, env(safe-area-inset-top));
  right: max(16px, env(safe-area-inset-right)); cursor: pointer;
}
.loading { position: absolute; inset: 0; display: grid; place-items: center; background: inherit; padding: 20px }
</style>
