import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function createWorld(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40,1,.1,100)
  const controls = new OrbitControls(camera,canvas)
  controls.target.set(0,.55,0)
  controls.enablePan = false
  controls.minDistance = 2
  controls.maxPolarAngle = Math.PI*.48
  const sun = new T.DirectionalLight(0xffedd1,2)
  sun.position.set(4,7,3)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=.008
  scene.add(sun,new T.HemisphereLight(0xfffaff,0xffddbf,1.9))

  function add(shape:T.BufferGeometry,color:number,x:number,y:number,z:number) {
    const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color}))
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  add(new RoundedBoxGeometry(1.98,.46,1.98,3,.12),0xca8858,0,-.32,0)
  add(new RoundedBoxGeometry(2,.2,2,3,.09),0x9aca51,0,-.1,0)
  add(new T.CylinderGeometry(.12,.2,.95,10),0x945534,-.24,.46,-.18)
  for(const [x,y,z,r,color] of [
    [-.25,1.35,-.18,.69,0x629c43],[-.59,1.14,.05,.48,0x73ad41],
    [.15,1.18,-.07,.5,0x80b543],[-.13,1.5,.14,.45,0x92c24b],
    [.22,1.28,.41,.15,0xff9023],[-.49,1.12,.52,.15,0xff9a21],[-.18,1.65,.55,.14,0xffae21]
  ]) add(new T.IcosahedronGeometry(r,1),color,x,y,z)
  for(const [x,z] of [[.52,.42],[.73,.18],[-.6,.64]]) {
    add(new T.CylinderGeometry(.016,.016,.17),0x52873d,x,.08,z)
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*2/5
      add(new T.SphereGeometry(.053,8,6),0xfff8dd,x+Math.cos(a)*.073,.16,z+Math.sin(a)*.073)
    }
    add(new T.SphereGeometry(.05,8,6),0xffb300,x,.19,z)
  }
  const render=()=>renderer.render(scene,camera)
  function reset(){
    const scale=Math.max(1,.85/camera.aspect)
    controls.maxDistance=12*scale
    camera.position.set(3.1,3.1,5).multiplyScalar(scale).add(controls.target)
    controls.update()
    render()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h) return
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
    renderer.setSize(w,h,false)
    reset()
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  controls.addEventListener('change',render)
  return {reset,dispose(){
    observer.disconnect()
    controls.removeEventListener('change',render)
    controls.dispose()
    scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
    })
    sun.shadow.dispose()
    renderer.dispose()
  }}
}
