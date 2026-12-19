import { hanWater } from './game/Water'
import * as T from 'three'
import { daylight,softenColors } from './game/Daylight'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { modelFile, models, names } from './game/Models'

const canvas=document.querySelector('canvas')!
const select=document.querySelector('select')!
// Keep the full file catalogue in the viewer entry only. Fetch one model at a time.
const files=import.meta.glob<string>('../assets/blender_lab/han_glb/glb/*.glb',
  {query:'?url',import:'default',eager:true})
const urls=new Map(Object.entries(files).map(([path,url])=>[path.split('/').pop()!.slice(0,-4),url]))
const placed=new Map(names.map(name=>[modelFile(name),name]))
const village=document.querySelector<HTMLAnchorElement>('#village')!
for(const inUse of [true,false]){
  const group=document.createElement('optgroup')
  group.label=inUse?'마을에 배치됨':'그 외 GLB'
  for(const file of [...urls.keys()].sort()){
    const name=placed.get(file)
    if(Boolean(name)!==inUse)continue
    group.append(new Option(name?models[name].label+' · '+file:file,file))
  }
  select.append(group)
}
if(urls.has('cottage'))select.value='cottage'
const status=document.querySelector('output')!
const button=(id:string)=>document.getElementById(id) as HTMLButtonElement
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(34,1,.01,100)
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
daylight(scene)
const controls=new OrbitControls(camera,canvas)
controls.enablePan=false
controls.minDistance=1.12
controls.maxDistance=18
const render=()=>renderer.render(scene,camera)
controls.addEventListener('change',render)
const waterBar=document.querySelector<HTMLElement>('#water')!
const motion=button('motion')
const views:Record<string,[number,number,number,number]>={
  fountain:[.13,.54,1,.81], waterfall:[.78,.8,1,1.02],
  river:[.85,.8,1,1.04], beach:[.83,.78,1,1.04]
}
let water:ReturnType<typeof hanWater>|undefined
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
let frame=0, last=0, seconds=0
function tick(now:number){
  if(!water)return
  if(now-last>=32){
    seconds+=Math.min(.1,(now-last)/1000)
    last=now
    water.update(seconds)
    render()
  }
  frame=requestAnimationFrame(tick)
}
function sync(){
  cancelAnimationFrame(frame)
  motion.textContent=playing?'Ⅱ 멈춤':'▶ 재생'
  motion.disabled=!water
  last=performance.now()
  if(water && playing && !document.hidden)frame=requestAnimationFrame(tick)
}
motion.onclick=()=>{playing=!playing;sync()}
document.addEventListener('visibilitychange',sync)
const shortcuts=waterBar.querySelectorAll<HTMLButtonElement>('button[value]')
for(const tab of shortcuts){
  tab.disabled=!urls.has(tab.value)
  tab.onclick=()=>{select.value=tab.value;view();show()}
}
function view(...direction:[]|[number,number,number]){
  const config=views[select.value]
  const [x,y,z,fit]=direction.length?[...direction,1.12]:config??[.53,.32,1,1.12]
  camera.fov=config?22:34
  camera.updateProjectionMatrix()
  const distance=fit/Math.sin(Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect)))
  camera.position.set(x,y,z).setLength(distance)
  controls.update()
  render()
}
new ResizeObserver(()=>{
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  view()
}).observe(canvas)
const loader=new GLTFLoader()
let current:T.Group|undefined
let serial=0
function dispose(root:T.Group){
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.geometry.dispose()
    for(const m of [o.material].flat()){
      for(const item of Object.values(m))if(item instanceof T.Texture)item.dispose()
      m.dispose()
    }
  })
}
async function show(){
  const id=++serial
  const name=select.value
  water=undefined
  seconds=0
  waterBar.hidden=!views[name]
  for(const tab of shortcuts)tab.setAttribute('aria-pressed',String(tab.value===name))
  sync()
  const file=name+'.glb'
  const model=placed.get(name)
  village.textContent=model?'마을에서 보기':'마을 전경'
  village.href=model?'./?model='+encodeURIComponent(model):'./?view=overview'
  history.replaceState(null,'','?model='+encodeURIComponent(name))
  status.textContent=file+' 불러오는 중…'
  if(current){scene.remove(current);dispose(current);current=undefined;render()}
  try{
    const url=urls.get(name)
    if(!url) throw new Error('Missing '+file)
    const gltf=await loader.loadAsync(url+(url.includes('?')?'&':'?')+'t='+Date.now())
    if(id!==serial){dispose(gltf.scene);return}
    const bounds=new T.Box3().setFromObject(gltf.scene,true)
    const sphere=bounds.getBoundingSphere(new T.Sphere())
    if(!Number.isFinite(sphere.radius)||sphere.radius<=0){
      dispose(gltf.scene)
      throw new Error('Empty model: '+file)
    }
    const group=new T.Group()
    if(views[name])water=hanWater(gltf.scene)
    softenColors(gltf.scene)
    group.add(gltf.scene)
    group.scale.setScalar(1/sphere.radius)
    group.position.copy(sphere.center).multiplyScalar(-1/sphere.radius)
    scene.add(group)
    current=group
    sync()
    const dims=bounds.getSize(new T.Vector3()).toArray().map(v=>v.toFixed(2))
    status.textContent=file+' · '+dims.join(' × ')+' m'
    render()
  }catch(e){
    if(id===serial)status.textContent=file+' 로드 실패'
    console.error(e)
  }
}
const initial=new URLSearchParams(location.search).get('model')
if(initial && Array.from(select.options).some(o=>o.value===initial))select.value=initial
select.onchange=()=>{view();show()}
button('refresh').onclick=()=>show()
button('front').onclick=()=>view(0,0,1)
button('side').onclick=()=>view(1,0,0)
button('reset').onclick=()=>view()
show()
