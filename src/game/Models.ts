import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Pose, playground } from './Terraces'

export const models = {
  fountain: { label:'분수', focus:[0,5,0], height:1.05, span:6.6 },
  bridge: { label:'다리', focus:[8,5.5,-10], height:.6, span:7.5 },
  bench: { label:'벤치', focus:[-1.85,1.45,28], height:.6, span:4.5 },
  streetlamp: { label:'가로등', focus:[3.54,1.83,-48], height:1.35, span:5 },
  swing: { label:'그네', focus:playground.swing, height:1.3, span:6.2 },
  slide: { label:'미끄럼틀', focus:playground.slide, height:1.1, span:5.6 },
  cottage: { label:'주택', focus:[-12.2,11,36], height:2, span:7.8 },
  bakery: { label:'빵집', focus:[14.5,-.7,-31], height:2, span:7.9 },
  town_hall: { label:'마을회관', focus:[9.4,-16.55,-17], height:6.15, span:8.6 },
  apple_tree: { label:'사과나무', focus:[-15.4,17.8,-50], height:1.95, span:5.2 },
  orange_tree: { label:'오렌지나무', focus:[13.9,16.6,0], height:1.95, span:5.2 },
  bus_stop: { label:'정류장', focus:[17,-14.65,-9], height:4.5, span:7 },
  fence: { label:'울타리', focus:[5.9,-11.9,14], height:3.6, span:6 },
  pine: { label:'소나무', focus:[21,13,0], height:2, span:7 },
  palm: { label:'야자수', focus:[-18,-12.4,150], height:1.5, span:7 },
  flowers_01: { label:'꽃', focus:[2.8,10.64,-54], height:.18, span:2.65 },
} satisfies Record<string,{label:string;focus:Pose;height:number;span:number}>

export type Model = keyof typeof models
export type Slot = {name:Model; matrix:T.Matrix4}
export const names = Object.keys(models) as Model[]

// Checkouts without local GLBs still run.
const urls = import.meta.glob<string>(
  '../../assets/blender_lab/han_glb/glb/{fountain,bridge,bench,streetlamp,swing,slide,cottage,bakery,town_hall,apple_tree,orange_tree,bus_stop,fence,pine,palm,flowers_01_natural}.glb',
  {query:'?url', import:'default', eager:true},
)

export function modelUrl(name:string) {
  const file=name==='flowers_01'?'flowers_01_natural':name
  return urls['../../assets/blender_lab/han_glb/glb/'+file+'.glb']
}

export function disposeMesh(root:T.Object3D) {
  const textures=new Set<T.Texture>()
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)) return
    if(mesh instanceof T.InstancedMesh) mesh.dispose()
    mesh.geometry.dispose()
    for(const material of [mesh.material].flat()){
      for(const value of Object.values(material)) if(value instanceof T.Texture) textures.add(value)
      material.dispose()
    }
  })
  textures.forEach(t=>{t.dispose();t.image?.close?.()})
}

// Bake solid colors per vertex, retaining separate glossy and matte batches.
export function batch(root:T.Group, name:Model, slots:Slot[]) {
  root.updateMatrixWorld(true)
  const groups=new Map<string,{parts:T.BufferGeometry[],source:T.MeshStandardMaterial}>()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)) return
    const m=o.material
    if(!(m instanceof T.MeshStandardMaterial) || m.map || m.transparent || m.vertexColors)
      throw new Error('Unsupported material in '+name)
    const key=[m.roughness,m.metalness,m.side].join('/')
    if(!groups.has(key)) groups.set(key,{parts:[],source:m})
    const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3) m.color.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    groups.get(key)!.parts.push(g)
  })
  if(!groups.size) throw new Error('Empty model: '+name)
  const group=new T.Group()
  group.name=name
  for(const {source,parts} of groups.values()){
    const material=source.clone()
    material.vertexColors=true
    material.color.set(0xffffff)
    const mesh=new T.InstancedMesh(mergeGeometries(parts),material,slots.length)
    slots.forEach(({matrix},i)=>mesh.setMatrixAt(i,matrix))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.computeBoundingBox()
    group.add(mesh)
  }
  return group
}

export async function loadModels(slots:Slot[]) {
  const loader=new GLTFLoader()
  const loaded=new Map<Model,T.Object3D>()
  await Promise.all(names.map(async name=>{
    const url=modelUrl(name)
    if(!url) return
    try {
      const {scene}=await loader.loadAsync(url)
      const placements=slots.filter(s=>s.name===name)
      // Single placements keep their imported materials and textures.
      if(placements.length===1 && name!=='bus_stop'){
        scene.applyMatrix4(placements[0].matrix)
        scene.traverse(o=>{
          if(o instanceof T.Mesh) o.castShadow=o.receiveShadow=true
        })
        loaded.set(name,scene)
        return
      }
      try {
        loaded.set(name,batch(scene,name,placements))
      } finally {
        disposeMesh(scene)
      }
    } catch(error) {
      console.warn('GLB 로딩 실패',name,error)
    }
  }))
  return loaded
}
