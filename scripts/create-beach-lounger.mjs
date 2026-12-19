import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFile } from 'node:fs/promises'

globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const scene=new T.Scene()
const groups=new Map()
function piece(name,geometry) {
  if(!groups.has(name))groups.set(name,[])
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.deleteAttribute('uv')
  groups.get(name).push(g)
}
// Y up, foot end towards +Z. All dimensions are in metres.
function beam(name,a,b,width,height,bevel=.016){
  const start=new T.Vector3(...a), end=new T.Vector3(...b)
  const axis=end.clone().sub(start), mid=start.lerp(end,.5)
  const g=new RoundedBoxGeometry(width,height,axis.length(),2,bevel)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize()))
  piece(name,g.translate(...mid))
}
function pin(x,y,z,r){
  piece('Dowel',new T.CylinderGeometry(r,r,.007,16).rotateZ(Math.PI/2).translate(x,y,z))
}
for(const s of [-1,1]){
  const x=s*.422
  beam('Honey oak',[x,.37,-.994],[x,.37,.994],.087,.135,.024)
  beam('Honey oak',[s*.351,.344,-.115],[s*.351,1.132,-.928],.078,.109,.019)
  beam('Support',[s*.36,.013,.822],[s*.36,.36,.747],.092,.106)
  beam('Support',[s*.36,.013,-.855],[s*.36,.37,-.773],.092,.106)
  beam('Support',[s*.287,.341,-.824],[s*.287,.781,-.555],.069,.084)
  for(const z of [-.82,-.75,-.15,.72,.79])pin(s*.466,.37,z,z===-.15?.021:.014)
  pin(s*.392,.777,-.562,.018)
  for(const z of [.801,-.831])pin(s*.407,.124,z,.017)
}
for(const [y,z,w,h] of [[.127,.797,.721,.068],[.127,-.83,.721,.068],[.367,-.824,.846,.079],[.372,.926,.846,.083],[.35,-.132,.846,.075],[1.074,-.873,.694,.073]]){
  beam('Support',[-w/2,y,z],[w/2,y,z],h,h,.018)
}

// Sweep a slightly sagging canvas around both crossbars, with folded side hems.
const curve=new T.CatmullRomCurve3([
  [.33,.865],[.328,.934],[.345,.971],[.389,.982],[.417,.959],[.423,.905],
  [.407,.65],[.395,.32],[.401,.016],[.428,-.15],[.47,-.219],
  [.659,-.427],[.892,-.677],[1.077,-.832],[1.121,-.88],[1.114,-.912],
  [1.074,-.929],[1.035,-.904],[1.008,-.863]
].map(([y,z])=>new T.Vector3(0,y,z)))
const rows=curve.getPoints(90)
function fabricPoint(i,u){
  const p=rows[i].clone()
  p.x=.304*u
  p.y-=(1-u*u)*(.019*Math.exp(-(((p.z-.22)/.38)**2))+.011*Math.exp(-(((p.z+.54)/.18)**2)))
  return p
}
const vertices=[],indices=[]
for(let i=0;i<rows.length;i++){
  for(let j=0;j<=16;j++){
    vertices.push(...fabricPoint(i,j/8-1))
    const k=i*17+j
    if(i&&j)indices.push(k-18,k-17,k,k-18,k,k-1)
  }
}
const cloth=new T.BufferGeometry()
cloth.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
cloth.setIndex(indices)
cloth.computeVertexNormals()
piece('Linen',cloth)
for(const side of [-1,1])for(const u of [1,.954]){
  const edge=new T.CatmullRomCurve3(rows.map((_,i)=>fabricPoint(i,side*u)))
  piece(u===1?'Linen':'Stitch',new T.TubeGeometry(edge,96,u===1?.005:.0016,6,false))
}
for(const i of [30,66]){
  const seam=new T.CatmullRomCurve3(Array.from({length:17},(_,j)=>fabricPoint(i,j/8-1)))
  piece('Stitch',new T.TubeGeometry(seam,16,.0018,6,false))
}
const colors={'Honey oak':0xc68a54,Support:0xac7043,Dowel:0x8e5936,Linen:0xfff2d6,Stitch:0xdec8a5}
for(const [name,parts] of groups){
  const mat=new T.MeshStandardMaterial({color:colors[name],roughness:name==='Linen'?.94:.64,side:name==='Linen'?T.DoubleSide:T.FrontSide})
  mat.name=name
  const mesh=new T.Mesh(mergeVertices(mergeGeometries(parts)),mat)
  mesh.name=name
  scene.add(mesh)
}
const file=await new GLTFExporter().parseAsync(scene,{binary:true})
await writeFile('assets/blender_lab/han_glb/glb/beach_lounger.glb',new Uint8Array(file),{flag:'wx'})
console.log(file.byteLength,new T.Box3().setFromObject(scene))
