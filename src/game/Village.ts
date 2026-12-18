import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { type Point, type Pose, stairs, falls, rise, reach, terraces, terraceHeight, tread, world } from './Terraces'
import { SIZE } from './Terrain'
const edge = SIZE/2
import { Collision, bridges, local } from './Collision'
const rad = T.MathUtils.degToRad
const pathTint = 0xd69961, sand = 0xffe8b2, water = 0x69bcd7, wood = 0x965735, oak = 0xd6985b
const cream = 0xffeac0, roof = 0xd76643, stone = 0xe3ceb4, leaf = 0x86b949

// Keep the player at deck, tread and terrace height during layout testing.
export function surface(x: number, z: number) {
  const [side,run] = local(x,z,stairs)
  if (Math.abs(side)<=1.45 && Math.abs(run)<=3.8) return tread(run)
  const hill=terraceHeight(x,z)
  if(hill) return hill
  for (const pose of bridges) {
    const [along,across] = local(x,z,pose)
    if (Math.abs(along)<=2.5 && Math.abs(across)<=1.25) return deck(along)
  }
  if (Math.hypot(x,z-5) <= 5.15) return .0625
  return 0
}
const deck = (d: number) => .15 + .34 * (1 - (d/2.5)**2)

export function createVillage() {
  const collision = new Collision()
  const parts: T.BufferGeometry[] = []
  // Rotate whole lots before merging so doors, roofs and props stay aligned.
  function place([x,z,angle]:Pose, build:()=>void) {
    const start = parts.length
    collision.place([x,z,angle],build)
    for(let i=start;i<parts.length;i++) parts[i].rotateY(rad(angle)).translate(x,0,z)
  }
  function add(shape: T.BufferGeometry, color: number, x: number,y: number,z: number,
    yaw = 0, roll = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    g.rotateZ(roll).rotateY(yaw).translate(x,y,z)
    const rgb = new T.Color(color)
    const data = new Float32Array(g.attributes.position.count * 3)
    for (let i=0; i<data.length; i+=3) rgb.toArray(data,i)
    g.setAttribute('color', new T.BufferAttribute(data,3))
    parts.push(g)
  }
  function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,roll=0,r=0) {
    add(r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d),c,x,y,z,yaw,roll)
  }
  function disc(c:number,x:number,y:number,z:number,r:number,h:number,top=r) {
    add(new T.CylinderGeometry(top,r,h,32),c,x,y,z)
  }
  function ball(c:number,x:number,y:number,z:number,r:number) {
    add(new T.IcosahedronGeometry(r,1),c,x,y,z)
  }
  function strip(points:Point[], width:number, color:number, height:number) {
    const path = new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,height,z)))
    const coords:number[] = []
    const count = points.length * 6
    if(color===water || color===0x86d7db) {
      collision.line(path.getPoints(count).map(p=>[p.x,p.z]),width/2,'bank')
    }
    for (let i=0;i<=count;i++) {
      const p = path.getPoint(i/count), t = path.getTangent(i/count)
      for (const k of [-width/2,width/2]) {
        const x = Math.abs(p.x) >= edge ? Math.sign(p.x)*edge : p.x+t.z*k
        const z = Math.abs(p.z)>=edge ? Math.sign(p.z)*edge : p.z-t.x*k
        coords.push(T.MathUtils.clamp(x,-edge,edge),height,T.MathUtils.clamp(z,-edge,edge))
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    const faces:number[] = []
    for (let i=0;i<count*2;i+=2) faces.push(i,i+2,i+1,i+1,i+2,i+3)
    g.setIndex(faces)
    g.computeVertexNormals()
    add(g,color,0,0,0)
  }

  // South entrance, west playground, riverside lanes and bakery approach.
  strip([[-10,26],[-8,20],[-5,17],[-2,14],[-.7,11],[0,7]],3,pathTint,.008)
  strip([[-10.55,13.25],[-9,14.8],[-6.8,15.4],[-3.5,15.3]],2.1,pathTint,.009)
  strip([[-2,5],[-6.7,4.4],[-8.3,1],[-8,-4],[-9,-6],[-11.6,-7.8],[-13.1,-10.4],[-15.3,-12.4]],2.15,pathTint,.011)
  strip([[-9,-6],[-5,-7],[-2,-7.6],[1,-6.8],[4.5,-4.7],[8,-5.4]],2.1,pathTint,.012)
  strip([[.8,2],[3,-1.65],[5,-4.7]],2.35,pathTint,.014)
  strip([[3,4.7],[8,5.5],[12,5.7],[16,6.8],[21,7],[26,5]],2.5,pathTint,.015)
  strip([[13,1.6],[12.3,3.2],[11.8,5.8]],2.05,pathTint,.016)
  const river:Point[] = [[-4.5,-11.8],[-5,-11],[-5.5,-9.7],[-5,-7],[-3.5,-4.1],[.5,-2.85],[3,-1.65],[6.8,.9],[8,4],[8,7],[9.6,11],[10,16],[12,20],[14.8,24],[15,26]]
  collision.circle(-5.65,-9.65,1.78)
  strip(river,3.95,0xe4bc87,.022)
  strip(river,3.35,water,.03)
  // Carry water over the front cut of the terrain instead of ending on exposed soil.
  box(water,15,-.71,edge+.012,3.35,1.49,.06)
  function slab(points:Point[],bottom:number,top:number,color:number) {
    const shape = new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    const solid = new T.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false})
    add(solid.rotateX(-Math.PI/2),color,0,bottom,0)
  }
  // Follow the beach around the west edge of the waterfall.
  slab([[-26,-26],[-2,-26],[-8.4,-13],[-9.4,-11.8],[-11.8,-10.9],
    [-14,-10.2],[-17,-9.4],[-22,-10.7],[-26,-11]],0,.02,sand)
  const coast:Point[]=[[-26,-16],[-22,-15.5],[-18,-15.7],[-14,-17.1],[-11,-19],[-8,-22],[-6,-26]]
  // Fill the offshore side of the shore as well as its curved edge.
  for(let i=1;i<coast.length;i++){
    const [x,z]=coast[i-1], [u,v]=coast[i]
    for(let k=0;k<=12;k++){
      const depth=edge+z+(v-z)*k/12
      collision.box(x+(u-x)*k/12,-edge+depth/2,.37,depth)
    }
  }
  slab([...coast,[-26,-26]],.02,.04,0x509fcf)
  strip(coast,1.45,0x86d7db,.048)
  strip(coast.map(([x,z])=>[x+.18,z+.52]),.27,0xfffcdf,.057)

  // The lowest plunge pool feeds both the village river and the beach outlet.
  const outlet:Point[]=[river[2],[-7.6,-9.55],[-9.95,-10.8],[-11.55,-13.1],
    [-11.7,-15.5],[-13.4,-18.15]]
  strip(outlet,3.38,0xe4bc87,.024)
  strip(outlet,2.95,water,.033)
  // Break the surf line at the mouth and blend the last reach into the sea.
  strip(outlet.slice(-3),2.96,water,.059)
  disc(water,-5.65,.023,-9.65,1.78,.029)

  for(const {level,outline} of terraces) {
    const h=level*rise
    slab(outline,h-rise-.01,h-.25,level%2 ? 0xdca273 : 0xe4ad7e)
    slab(outline,h-.25,h-.14,0xc88b5c)
    slab(outline,h-.14,h,level%2 ? 0xa7ce65 : 0x9bc45c)
  }
  const upper=2*rise
  strip([[7.5,-13.55],[11,-13.35],[16,-12.6],[20,-12.6],[26,-11]],1.85,0xaaa39b,upper+.02)
  place(stairs,()=>{
    for(let flight=0;flight<2;flight++){
      const start=3.8-4.4*flight
      for(let i=0;i<8;i++) {
        const run=start-.2-i*.4,h=tread(run)
        box(oak,0,h/2,run,2.9,h,.404)
        box(0xf0bd80,0,h-.035,run+.16,2.92,.07,.095)
        if(i===0||i===4||i===7) for(const x of [-1.38,1.38])
          box(wood,x,h+.3,run,.14,.68,.14)
      }
      for(const x of [-1.38,1.38])
        add(new T.BoxGeometry(.13,.12,3.59).rotateX(.464),wood,x,flight*rise+1.52,start-1.6)
    }
    box(oak,0,rise-.04,0,2.9,.1,1.23)
  })

  // A single headwater flows into the first cascade.
  const crest=4*rise
  const source:Point[]=[[3.8,-edge],[3.6,-25],[2.45,-23.15],world(falls,0,-3*reach-.65)]
  strip(source,3.55,0xe4bc87,crest+.014)
  strip(source,3.15,water,crest+.03)

  // All four reaches share a slanted axis. Each curtain lands in the next pool.
  place(falls,()=>{
    collision.box(0,-6.4,4.6,13.6)
    for(let i=0;i<4;i++){
      const h=(i+1)*rise, z=-i*reach
      const length=i===3 ? 1.42 : reach
      box(water,0,h+.022,z-length/2,3.15,.055,length+.12)
      box(0x87cce8,0,h-rise/2,z+.055,3.14,rise+.08,.18)
      for(let j=0;j<12;j++) {
        const x=-1.46+j*.265
        box(j%3 ? 0xb2e1f3 : 0xe3f6fa,x,h-.74,z+.156,.055,.93+.48*Math.abs(Math.sin(j*4)),.036)
        ball(0xe5fbff,x,h-rise+.11,z+.22+.09*Math.sin(j),.19+.055*(j%3))
      }
      for(const s of [-1,1]) {
        for(let j=0;j<(i===3?1:3);j++) ball(j%2 ? 0xb6a795 : 0xc6b9ac,s*(1.82+.14*j),h-.17+j*.12,z-.4-j*.86,.53-j*.075)
        ball(0xb2a59a,s*1.82,h-.97,z+.25,.51)
      }
    }
  })
  for (const pose of bridges) place(pose,()=>{
    for(let i=-6;i<=6;i++) {
      const t = i*5/13, y = deck(t)
      box(i%2 ? oak : 0xe5ae73,t,y-.08,0,.38,.16,2.5)
      for(const s of [-1.16,1.16]) {
        if(i%3===0) box(wood,t,y+.32,s,.15,.79,.15)
        box(wood,t,y+.61,s,.42,.12,.12)
      }
    }
  })

  // Central square with tiered fountain and seating.
  disc(0xc5aa8c,0,.025,5,5.15,.05)
  disc(stone,0,.05,5,4.94,.025)
  collision.circle(0,5,1.55)
  disc(cream,0,.235,5,1.55,.36)
  disc(water,0,.42,5,1.37,.045)
  disc(cream,0,.78,5,.41,.77,.24)
  disc(cream,0,1.18,5,.38,.25,.86)
  disc(water,0,1.32,5,.76,.05)
  disc(0x9edff2,0,1.63,5,.09,.67,.045)
  ball(0xb5eaff,0,1.96,5,.11)
  function bench(x:number,z:number,angle:number) {
    collision.box(x,z,1.95,.66,angle)
    box(oak,x,.45,z,1.95,.16,.62,angle)
    box(wood,x-.27*Math.sin(angle),.83,z-.27*Math.cos(angle),1.95,.52,.12,angle)
    for(const s of [-.72,.72]) box(wood,x+s*Math.cos(angle),.21,z-s*Math.sin(angle),.14,.42,.51,angle)
  }
  for(const a of [-1.12,.48,1.98,-2.68]) {
    bench(-4*Math.sin(a),5-4*Math.cos(a),a)
    const x=-4.75*Math.sin(a+.28),z=5-4.75*Math.cos(a+.28)
    collision.circle(x,z,.1)
    disc(0x594d43,x,1,z,.075,2)
    box(0xffedab,x,2.14,z,.31,.45,.31)
    add(new T.ConeGeometry(.35,.28,4),0x594d43,x,2.5,z)
  }

  function building(x:number,z:number,y:number,kind:'home'|'bakery'|'hall') {
    const w=kind==='home'?5.4:6, d=4.4, front=z+d/2
    collision.box(x,z,w+.12,d+.12)
    collision.box(x,front,1.45,.42)
    box(cream,x,y+1.53,z,w,3.06,d,0,0,.1)
    box(wood,x,y+.2,z,w+.12,.38,d+.12)
    for(const s of [-1,1]) {
      box(roof,x+s*w*.27,y+3.58,z,w*.64,.27,d+.8,0,-s*.46,.095)
      box(wood,x+s*1.78,y+1.55,front,1.28,1.47,.17)
      box(0x90bfca,x+s*1.78,y+1.55,front+.1,1.08,1.26,.08)
      box(cream,x+s*1.78,y+1.55,front+.16,.075,1.26,.055)
      box(cream,x+s*1.78,y+1.55,front+.16,1.08,.08,.055)
      box(wood,x+s*(w/2-.15),y+1.48,front,.2,2.95,.15)
    }
    add(new T.CylinderGeometry(1,1,d,3).rotateX(-Math.PI/2).scale(w/1.732,.92,1),cream,x,y+3.46,z)
    box(wood,x,y+1.12,front,1.45,2.24,.31,0,0,.14)
    box(oak,x,y+1.06,front+.14,1.2,2.1,.14,0,0,.07)
    ball(0xffda66,x+.42,y+1,front+.24,.085)
    box(stone,x,y+.08,front+.4,1.89,.16,.75)
    if(kind==='hall') {
      place([0,.68,0],()=>{
        box(cream,x,y+4.88,z+.9,1.65,2.35,1.62)
        add(new T.ConeGeometry(1.54,1.2,4).rotateY(Math.PI/4),roof,x,y+6.62,z+.9)
        add(new T.CylinderGeometry(.57,.57,.09,24).rotateX(Math.PI/2),wood,x,y+5.36,z+1.76)
        add(new T.CylinderGeometry(.48,.48,.1,24).rotateX(Math.PI/2),cream,x,y+5.36,z+1.81)
        box(wood,x,y+5.51,z+1.88,.065,.32,.05)
        box(wood,x+.12,y+5.36,z+1.88,.25,.065,.05)
      })
    } else box(0xb87550,x+1.62,y+4,z-.65,.67,1.85,.66)
    if(kind==='bakery') {
      for(let i=-5;i<=5;i++) {
        const c=i%2 ? 0xff995a : 0xfff4d7
        add(new T.BoxGeometry(.52,.16,1.2).rotateX(.32),c,x+i*.52,y+2.68,front+.55)
        box(c,x+i*.52,y+2.37,front+1.1,.52,.32,.15,0,0,.07)
      }
    }
  }
  place([-12.2,11,36],()=>{
    building(0,0,0,'home')
    for(const x of [-4,4]) {
      collision.box(x,.35,.2,7)
      collision.box(x*.7,3.6,2.7,.2)
      box(oak,x,.46,.35,.13,.21,7)
      for(let i=0;i<12;i++) box(oak,x,.45,-3+i*.6,.2,.9,.29,0,0,.07)
      for(let i=1;i<=4;i++) box(oak,x-Math.sign(x)*i*.6,.45,3.6,.28,.9,.2,0,0,.07)
      box(oak,x*.7,.46,3.6,2.55,.2,.13)
    }
  })
  place([14.5,-.7,-31],()=>{
    building(0,0,0,'bakery')
    for(const x of [-3.15,3.15]) {
      collision.circle(x,3.9,.68)
      disc(wood,x,.39,3.9,.09,.78)
      disc(oak,x,.8,3.9,.68,.12)
      for(const s of [-1,1]) {
        collision.circle(x+s*.87,3.9+s*.42,.31)
        disc(wood,x+s*.87,.23,3.9+s*.42,.11,.46)
        disc(oak,x+s*.87,.48,3.9+s*.42,.31,.1)
      }
    }
  })
  place([9.4,-16.55,-17],()=>building(0,0,upper,'hall'))
  place([17,-14.65,-9],()=>{
    collision.box(0,-.22,3.4,1)
    box(0x70808a,0,upper+2.23,0,3.8,.27,1.65,0,0,.13)
    for(const x of [-1.6,1.6]) box(wood,x,upper+1.1,-.25,.13,2.2,.13)
    box(oak,0,upper+.52,-.07,3.2,.2,.6)
    box(0x74989e,0,upper+1.1,-.63,3.4,1.95,.1)
  })
  // Playground equipment opens onto the curved approach from the plaza.
  place([-14.2,-1.6,22],()=>{
    collision.box(0,0,3.6,1.8)
    for(const x of [-1.7,1.7]) {
      for(const s of [-1,1]) add(new T.BoxGeometry(.15,2.85,.15).rotateX(s*.31),0x458bab,x,1.36,s*.43)
    }
    box(roof,0,2.7,0,3.9,.17,.2)
    for(const x of [-.75,.75]) {
      for(const s of [-.32,.32]) disc(wood,x+s,1.6,0,.036,2.14)
      box(oak,x,.55,0,.85,.14,.44)
    }
  })
  place([-10.95,.45,48],()=>{
    collision.box(0,0,3.1,1.05)
    box(0xffbe38,0,1,0,3.4,.19,1,0,.54)
    for(const z of [-.46,.46]) box(0x498aac,1.4,1,z,.13,2.3,.13)
    for(let i=1;i<=5;i++) box(0x498aac,1.4,.36*i,0,.12,.1,.98)
  })
  place([-14.95,2.7,28],()=>{
    collision.box(0,0,3.1,2)
    box(0x729ac1,0,.14,0,3.1,.28,2,0,0,.12)
    box(sand,0,.26,0,2.8,.1,1.7)
  })
  place([-10.7,3.45,24],()=>{
    collision.box(0,0,3.1,.54)
    box(wood,0,.27,0,.44,.54,.55)
    box(roof,0,.64,0,3.1,.13,.46,0,.16)
  })
  bench(-17.8,2,1.88)

  function tree(x:number,z:number,y=0) {
    collision.circle(x,z,.29)
    disc(wood,x,y+1,z,.29,2,.18)
    ball(0x619737,x,y+2.38,z,1.21)
    ball(leaf,x-.39,y+2.91,z+.2,.89)
    ball(0x91bf41,x+.52,y+2.56,z+.38,.79)
    for(const a of [-1,.2,1.4]) ball(x%2?0xff9631:0xe85638,x+Math.sin(a)*1.09,y+2.27+.24*a,z+Math.cos(a)*1.09,.21)
  }
  const orchard:Point[] = [
    [-18.5,-8],[-15,-6.2],[-12.5,-4.2],[-18.3,-3.1],[-18,1],[-17.6,6],
    [-13.7,5.1],[-8.9,5.9],[-6.4,10.3],[-18.5,14.4],[-15.4,17.8],
    [4.3,12.4],[1.3,17.6],[13.9,16.6],[18,12],[18.5,2.8],
    [18,-5.8],[12.7,-6.6],[4,-8.6],[-1.5,-9.4],[-6.4,-1.9]
  ]
  const groves:Point[]=[
    [-24,6],[-21,10],[-23,15],[-19,19],[-14,22],[-5,23],[1,20],[6,23],
    [7.6,18],[18,22],[21,18],[24,12],[22,8.5],[23,1],[21,-3],
    [-24,-8],[-19,-8.5],[-21,-3.6],[-16,-8.8],[-22,.5],
    [-5.7,-15],[-2.5,-19.1],[1.3,-11],[4.95,-13.7],[14.2,-16.2],
    [20,-9.6],[23.4,-12.5],[18.4,-17.8],[11.8,-21.9],[21,-20]
  ]
  for(const [x,z] of [...orchard,...groves]) tree(x,z,terraceHeight(x,z))
  for(const [x,z,k] of [[10.7,-24.7,.73],[16.7,-24.1,1.18],[22,-22.8,.9],
    [24.2,-21,.69],[24,-17,1],[15,-20.7,.85],[6,-18.5,.88],[-24,-3.8,.83],[-23,20,1],[23,21,.8],[21,13,1]]) {
    const y=terraceHeight(x,z)
    collision.circle(x,z,.25*k)
    disc(wood,x,y+.8*k,z,.25*k,1.6*k,.15*k)
    for(let i=0;i<3;i++) add(new T.ConeGeometry((1.55-i*.27)*k,2.5*k,10),[0x487f51,0x56955b,0x68a364][i],x,y+(2.15+i*.9)*k,z)
  }
  for(const [x,z] of [[-23,-13.4],[-18,-12.4],[-9.35,-13.35],[-15.6,-15.3]]) {
    collision.circle(x,z,.2)
    disc(oak,x,1.5,z,.2,3,.12)
    for(let i=0;i<7;i++) {
      const a=i*2*Math.PI/7
      box(0x79ac44,x+.75*Math.cos(a),3,z-.75*Math.sin(a),2,.18,.55,a,-.26,.09)
    }
  }
  // Low planting and a picket fence frame the upper overlook.
  place([6.3,-11.55,-12],()=>{
    collision.box(0,0,4.45,.16)
    box(oak,0,upper+.42,0,4.45,.16,.12)
    for(let i=-5;i<=5;i++) box(oak,i*.42,upper+.39,0,.23,.8,.16,0,0,.06)
  })
  const hedges:Pose[] = [[-5.5,1.9,-55],[2.8,9.6,33],[6.4,2,50],[-3,17,22],
    [12.6,8.6,41],[16,10,-18],[5.7,-8.3,20],[-16,-10,30],[-8,7,42],[10.6,-6.2,-32],[-21,-6,20],[2.6,-10,25],[13,-8.7,-10],[21,-12,35],[12,-21,22],[-21,4,-22],[5,19,55],[19,14,17]]
  hedges.push([18.5,-8.7,-5],[23.5,-7.2,-15],[-14.1,-6.4,7],[-23.3,-1.95,32],
    [7.4,-21.3,8],[19.5,-19.8,-5],[3.8,-17.8,-25],[-.4,-14.8,32])
  for(const pose of hedges) place(pose,()=>{
    for(let i=0;i<4;i++) {
      collision.circle((i-1.5)*.51,0,.48)
      const y=terraceHeight(...world(pose,(i-1.5)*.51,0))
      ball(0x629b46,(i-1.5)*.51,y+.31,0,.48)
      ball(i%2 ? 0xff9eab : 0xffed93,(i-1.5)*.51,y+.73,.11,.15)
    }
  })

  // Bake the static blockout into one draw call for mobile.
  const village = new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true}))
  village.castShadow = village.receiveShadow = true
  return {village,collision}
}
