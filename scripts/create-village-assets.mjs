import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { writeFile } from 'node:fs/promises'

// Run from the project root with Node 22. All fronts face +Z, feet rest on Y=0.
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const parts=new Map()
function piece(color,geometry,x,y,z) {
  const g=geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute('uv')
  if(!parts.has(color)) parts.set(color,[])
  parts.get(color).push(g.translate(x,y,z))
}
async function save(name) {
  const scene=new T.Scene()
  for(const [color,list] of parts){
    const g=mergeVertices(mergeGeometries(list))
    const material=new T.MeshStandardMaterial({color,roughness:.73})
    material.name=name+'_'+color.toString(16)
    scene.add(new T.Mesh(g,material))
  }
  const data=await new GLTFExporter().parseAsync(scene,{binary:true})
  await writeFile('assets/blender_lab/han_glb/glb/'+name+'.glb',new Uint8Array(data),{flag:'wx'})
  console.log(name,data.byteLength)
  parts.clear()
}
function box(c,x,y,z,w,h,d,r=0,angle=0){
  const g=r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d)
  piece(c,g.rotateZ(angle),x,y,z)
}
function oval(c,x,y,z,w,h,d,detail=0,tilt=0){
  piece(c,new T.IcosahedronGeometry(1,detail).scale(w,h,d).rotateZ(tilt),x,y,z)
}
function circle(c,x,y,z,r,d){
  piece(c,new T.CylinderGeometry(r,r,d,24).rotateX(Math.PI/2),x,y,z)
}
const timber=0x935433, dark=0x643c2e, oak=0xc88248, milk=0xffecbc, white=0xfff7db
const gold=0xffc651, red=0xcd5540, slate=0x6994a0
const tau=Math.PI*2
for(const apple of [true,false]){
  piece(timber,new T.CylinderGeometry(.18,.29,1.94,10),0,.97,0)
  for(let i=0;i<5;i++){
    const a=i*tau/5
    piece(timber,new T.CylinderGeometry(.16,.23,.57,7).rotateZ(.73).rotateY(a),
      .275*Math.cos(a),.17,-.275*Math.sin(a))
    piece(oak,new T.CylinderGeometry(.09,.145,1.02,7).rotateZ(-.71).rotateY(a),
      .33*Math.cos(a),1.57,-.33*Math.sin(a))
  }
  const greens=apple?[0x56873d,0x75a345,0x8cb751,0xa7c850]:[0x497e40,0x649746,0x80ae4b,0x9abe4f]
  oval(greens[0],0,2.56,0,1.26,1.12,1.26,1)
  for(let i=0;i<9;i++){
    const a=tau*i/9, x=Math.sin(a),z=Math.cos(a)
    oval(greens[i%2],x*.81,2.31+.09*Math.cos(4*a),z*.81,.64,.66,.64,1)
    oval(greens[1+i%2],x*.58,2.99+.12*Math.sin(3*a),z*.58,.69,.67,.69,1)
    for(let j=0;j<3;j++){
      const t=a+j*.22,r=1.4-.18*j
      piece(greens[1+(i+j)%3],new T.IcosahedronGeometry(1,0).scale(.17,.31,.12)
        .rotateZ(.42*Math.sin(i+j)).rotateX(-.58).rotateY(t),r*Math.sin(t),2.45+.37*j,r*Math.cos(t))
    }
    if(i%2===0){
      const y=2.11+.28*Math.sin(4*a)
      oval(apple?0xe85136:0xff9d22,x*1.36,y,z*1.36,.212,.21,.212,1)
      oval(0x568638,x*1.38,y+.227,z*1.38,.16,.065,.093,0,.49)
    }
  }
  oval(greens[2],0,3.36,0,.8,.59,.8,1)
  await save(apple?'apple_tree':'orange_tree')
}

for(const kind of ['cottage','bakery','town_hall']){
  const shop=kind==='bakery', hall=kind==='town_hall'
  const w=hall||shop?6:5.4, z=2.2, wall=shop?0xffdda2:hall?0xffebc5:0xffe3ad
  const tiles=shop?[0xe07147,0xf08a50,0xd96342]:[0xd96042,0xeb7750,0xc9553d]
  box(wall,0,1.5,0,w,3,4.4,.09)
  box(timber,0,.23,0,w+.1,.4,4.5,.04)
  box(oak,0,.47,0,w+.12,.12,4.52)
  const shape=new T.Shape()
  shape.moveTo(-w/2,2.93);shape.lineTo(0,4.48);shape.lineTo(w/2,2.93)
  piece(wall,new T.ExtrudeGeometry(shape,{depth:4.4,bevelEnabled:false}),0,0,-2.2)
  function windowAt(x,y,side=0){
    const pane=(c,dx,dy,depth,width,height,thickness)=>{
      if(side) box(c,side*(w/2+depth),y+dy,x+dx,thickness,height,width)
      else box(c,x+dx,y+dy,z+depth,width,height,thickness)
    }
    pane(timber,0,0,.03,1.24,1.36,.14)
    pane(slate,0,0,.11,1.04,1.14,.08)
    pane(0xa6d4dd,0,.27,.16,.99,.5,.035)
    pane(white,0,0,.19,.07,1.12,.06)
    pane(white,0,0,.19,1.06,.075,.06)
    pane(oak,0,-.71,.14,1.39,.13,.3)
  }
  const length=Math.hypot(w/2,1.55)+.47, pitch=Math.atan2(1.55,w/2)
  for(const s of [-1,1]){
    const slope=(c,t,h,depth,width,height,d,r)=>box(c,s*(t*Math.cos(pitch)+h*Math.sin(pitch)),
      4.48-t*Math.sin(pitch)+h*Math.cos(pitch),depth,width,height,d,r,-s*pitch)
    slope(timber,length/2,0,0,length,.22,5.25,.05)
    for(let row=0;row<6;row++){
      for(let col=0;col<8;col++){
        slope(tiles[(row*5+col*7+row*col)%3],(row+.5)*length/6,.21-.013*row,
          (col-3.5)*.656,length/6+.055,.17,.648,.055)
      }
    }
    slope(oak,length/2,.065,2.65,length,.28,.14,.04)
    for(const front of [-1,1])box(timber,s*(w/2-.11),1.6,front*2.18,.23,2.87,.24,.035)
    for(const x of [-1.02,1.02])windowAt(x,1.66,s)
    const x=s*1.78
    windowAt(x,1.61)
    box(oak,x,.78,2.46,1.33,.27,.4,.045)
    for(let i=-2;i<=2;i++){
      oval(0x6c9d42,x+i*.23,.99,2.46,.21,.17,.21)
      oval(i%2?white:gold,x+i*.23,1.11,2.54,.099,.1,.1)
    }
  }
  piece(tiles[1],new T.CylinderGeometry(.2,.2,5.37,10).rotateX(Math.PI/2),0,4.66,0)
  box(timber,0,2.93,2.22,w,.17,.16)
  box(0xd7b68d,0,.09,2.59,1.88,.18,.76,.07)
  for(const [c,r,depth] of [[dark,.8,2.29],[oak,.665,2.37]]){
    box(c,0,.98,depth,2*r,1.64,.14)
    circle(c,0,1.79,depth,r,.14)
  }
  for(let i=-2;i<=2;i++)box(timber,.22*i,.75,2.45,.018,1.13,.02)
  circle(timber,0,1.8,2.46,.443,.05)
  circle(0xa2c9ce,0,1.8,2.5,.364,.04)
  for(const a of [0,Math.PI/2])box(milk,0,1.8,2.54,.71,.052,.05,0,a)
  oval(gold,.46,1.04,2.52,.093,.093,.09,1)
  box(dark,-.99,2.07,2.39,.31,.47,.26,.04)
  box(0xffdf80,-.99,2.07,2.48,.22,.31,.19,.045)
  if(!hall){
    box(0xb46649,1.61,4.21,-.67,.64,1.85,.64,.04)
    box(0x975038,1.61,5.13,-.67,.8,.19,.8,.045)
    box(dark,1.61,5.23,-.67,.52,.035,.52)
  }
  if(shop){
    for(let i=-5;i<=5;i++){
      const c=i%2?0xf38d48:white
      piece(c,new T.BoxGeometry(.52,.13,1.24).rotateX(.34),i*.52,2.72,2.81)
      box(c,i*.52,2.41,3.39,.52,.32,.18,.081)
    }
    oval(timber,0,3.54,2.34,1.19,.52,.14,2)
    oval(milk,0,3.54,2.42,1.08,.43,.12,2)
    oval(0xda8840,0,3.53,2.53,.69,.26,.14,1)
    for(let i=-1;i<=1;i++)box(milk,i*.27,3.6,2.667,.061,.22,.031,.01,-.42)
  } else if(hall){
    box(wall,0,4.98,1.59,1.75,2.08,1.86,.06)
    box(timber,0,6,1.59,2.05,.17,2.1,.045)
    piece(red,new T.ConeGeometry(1.54,1.21,4).rotateY(Math.PI/4),0,6.67,1.59)
    oval(gold,0,7.31,1.59,.14,.14,.14,1)
    circle(timber,0,5.26,2.55,.65,.17)
    circle(white,0,5.26,2.65,.54,.06)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      box(dark,.455*Math.sin(a),5.26+.455*Math.cos(a),2.7,.042,.084,.03,0,-a)
    }
    box(dark,0,5.44,2.73,.054,.38,.042)
    box(dark,.105,5.32,2.73,.29,.06,.04,0,.5)
    oval(gold,0,5.26,2.77,.07,.07,.07)
  } else {
    circle(timber,0,3.57,2.28,.4,.13)
    circle(slate,0,3.57,2.37,.31,.09)
    for(const a of [0,Math.PI/2])box(white,0,3.57,2.44,.61,.052,.05,0,a)
  }
  await save(kind)
}
