<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { createWorld, type Cell } from './game/World'
import { SIZE } from './game/Terrain'
import { modelFile,models,names,props,type Model } from './game/Models'
import { scenery,type ViewTarget } from './game/Environment'

import waterSizes from '../assets/blender_lab/han_glb/water-compact/sizes.json'

import propSizes from '../assets/blender_lab/han_glb/props-compact/sizes.json'

const query=new URLSearchParams(location.search)
const propsMode=query.get('props')??'compact'
const comparingProps=propsMode==='compare'
const waterMode=comparingProps?'compact':query.get('water')??'compact'
const comparing=comparingProps||waterMode==='compare'
const compact=ref(false)
const comparisonError=ref(false)
const sizes={...waterSizes,...propSizes}
const views=comparingProps?props:['waterfall','river','beach'] as const
const targets={...models,...scenery}
const mb=(value:number)=>(value/1e6).toFixed(2)+' MB'
function selectVersion(value:boolean){
  compact.value=value
  if(comparingProps)world?.switchProps(value)
  else world?.switchWater(value)
}
const available=ref<Model[] | null>(null)
const useModels=ref(true)
const focus=ref<ViewTarget | ''>('')
const bytes=computed(()=>sizes[focus.value as keyof typeof sizes])
const motion=ref(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
function toggleMotion(){
  motion.value=!motion.value
  world?.setMotion(motion.value)
}
function viewerLink(){
  const name=focus.value
  if(name==='playground') return './viewer.html?model=fence'
  if(name && name in scenery) return './viewer.html?model='+(name==='outlet'?'river':name==='estuary'?'beach':name)
  return name && names.includes(name as Model)
    ? './viewer.html?model='+modelFile(name) : './viewer.html'
}
function compare(){
  useModels.value=!useModels.value
  world?.setModels(useModels.value)
}
function inspect(){
  if (!focus.value) return
  if (mask.value) toggleMask()
  if (walking.value) {
    walking.value=false
    world?.setWalking(false)
  }
  world?.inspect(focus.value)
}

const grid = ref(false)
const walking = ref(true)
const mask = ref(false)
function toggleMask() {
  if (!mask.value) focus.value=''
  mask.value = !mask.value
  world?.setMask(mask.value)
}
function resetView() {
  focus.value=''
  if(mask.value) toggleMask()
  world?.reset()
}
const stick = ref<HTMLElement>()
function switchView() {
  focus.value=''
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
    world = createWorld(canvas.value!, stick.value!, value => cell.value = value, waterMode,propsMode)
    world.setMotion(motion.value)
    world.ready.then(result=>{
      available.value=result
      comparisonError.value=comparingProps?!world?.hasProps()||!world.hasWater(true)
        :comparing&&(!world?.hasWater(false)||!world.hasWater(true))
      const param=new URLSearchParams(location.search).get('model')
      const requested=comparing?views.find(id=>id===param)??views[0]:param
      const selected=result.find(name=>name===requested) ??
        (Object.keys(scenery) as (keyof typeof scenery)[]).find(name=>name===requested)
      if(selected){
        focus.value=selected
        inspect()
      } else if(new URLSearchParams(location.search).get('view')==='overview'){
        switchView()
        resetView()
      }
    })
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
    <header v-if="!comparing">
      <svg width="34" height="34" viewBox="0 0 36 36" fill="#82a741" aria-hidden="true">
        <path d="M17 32Q17 23 14 21Q0 21 2 7Q16 6 17 18Q18 2 34 4Q35 21 20 21L21 32Z"/>
      </svg>
      <strong>한걸음</strong> 마을 실험실
    </header>
    <div v-show="walking && !comparing" ref="stick" class="stick" aria-label="이동 조이스틱">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M45 13l5-5 5 5 M45 87l5 5 5-5 M13 45l-5 5 5 5 M87 45l5 5-5 5"/>
      </svg>
      <div></div>
    </div>
    <aside v-if="failed" role="alert">3D 화면을 열 수 없어요. 브라우저의 WebGL 2 지원을 확인해 주세요.</aside>
    <template v-else-if="comparing">
      <div v-if="available" class="water-controls">
        <nav aria-label="비교 시점">
          <button v-for="id in views" :key="id" :aria-pressed="focus===id"
            @click="focus=id;inspect()">{{ targets[id].label }}</button>
        </nav>
        <button @click="toggleMotion">{{ motion?'Ⅱ 멈춤':'▶ 재생' }}</button>
      </div>
      <div class="water-switch" aria-live="polite">
        <span v-if="comparisonError" role="alert">모델을 불러오지 못해 비교를 중단했어요.</span>
        <span v-else-if="!available||!bytes">마을과 두 버전을 불러오는 중…</span>
        <template v-else>
          <button :aria-pressed="!compact" @click="selectVersion(false)">원본 <b>{{ mb(bytes.original) }}</b></button>
          <button :aria-pressed="compact" @click="selectVersion(true)">압축본 <b>{{ mb(bytes.compact) }}</b></button>
          <strong>{{ ((1-bytes.compact/bytes.original)*100).toFixed(1) }}% 절감</strong>
        </template>
      </div>
    </template>
    <template v-else>
      <section>
        <b>{{ walking ? '내 위치' : SIZE + ' × ' + SIZE + ' m' }}</b>
        <span v-if="grid || walking" :title="walking ? '현재 위치 (m)' : '칸의 X, Z 최솟값 (m)'">
          <i>X {{ cell?.x ?? '–' }}</i><em>Z {{ cell?.z ?? '–' }}</em>
        </span>
      </section>
      <div class="models">
        <button :disabled="!available?.length" :aria-pressed="!!available?.length && useModels" @click="compare">
          {{ !available ? 'GLB 로딩…' : !available.length ? 'GLB 없음' : useModels ? 'GLB '+available.length+'/'+names.length : '블록아웃' }}
        </button>
        <select v-if="available" v-model="focus" aria-label="모델 가까이 보기" @change="inspect">
          <option disabled value="">가까이 보기</option>
          <option v-for="(view,name) in scenery" :key="name" :value="name">{{ view.label }}</option>
          <option v-for="name in names" :key="name" :value="name" :disabled="!available.includes(name)">{{ models[name].label }}</option>
        </select>
        <a class="viewer" :href="viewerLink()">단독 보기</a>
        <button class="motion" :aria-label="motion?'환경 애니메이션 일시정지':'환경 애니메이션 재생'" @click="toggleMotion">{{ motion?'Ⅱ':'▶' }}</button>
      </div>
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
.water-controls,.water-switch {
  display:flex; align-items:center; gap:6px; position:absolute; left:50%; transform:translateX(-50%);
  background:#fff9e7; border-radius:32px; padding:6px; box-shadow:0 4px 16px #354b2629;
  white-space:nowrap; font-variant-numeric:tabular-nums;
}
.water-controls { top:max(14px,env(safe-area-inset-top)) }
.water-controls nav {display:flex; gap:4px}
.water-switch { bottom:max(16px,env(safe-area-inset-bottom)) }
.water-switch strong {font-size:14px;color:#4b6f39;letter-spacing:0;padding:0 9px}
.water-switch span {padding:9px}
.water-switch b {font-size:12px;font-weight:500}
@media(max-width:520px){
  .water-controls button,.water-switch button {padding:7px 10px;font-size:13px}
  .water-controls button {padding-inline:7px;font-size:12px}
  .water-switch b {display:block;font-size:11px}
  .water-switch strong {font-size:12px;padding:0 5px}
}

.models {
  display:flex; align-items:center; gap:4px; position:absolute;
  top:calc(4% + 70px); right:4%; background:#fff9e7; padding:4px 9px 4px 4px;
  border-radius:28px; box-shadow:0 3px 0 #695e3920;
}
.viewer { color:#466139; font-weight:700; padding:10px 4px; text-underline-offset:3px; white-space:nowrap }
.models { max-width:96vw; box-sizing:border-box }
.models select { min-width:0; background:#fff9e7; border:0; color:inherit; font:inherit; min-height:36px; cursor:pointer }
.motion { width:40px; padding-inline:0; font-weight:800 }
@media (max-width:960px) {
  .walking .models { top:calc(140px + env(safe-area-inset-top)) }
}
@media (max-width:600px) {
  .models { right:auto; left:50%; transform:translateX(-50%); top:calc(96px + env(safe-area-inset-top)); white-space:nowrap }
  .walking .models { top:calc(52px + env(safe-area-inset-top)) }
  main:not(.walking) header { display:none }
  main:not(.walking) section { top:calc(8px + env(safe-area-inset-top)) }
  main:not(.walking) .models { top:calc(52px + env(safe-area-inset-top)) }
}
@media (max-height:500px) and (min-width:601px) {
  .models, .walking .models { top:calc(66px + env(safe-area-inset-top)); right:2% }
}
main {
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  touch-action: none; overflow: hidden; position: relative;
  height: 100dvh;
  background: linear-gradient(#a7d6fc, #d6edff 46%, #fff4dc);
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
