import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BoxGeometry, InstancedMesh, Matrix4, PerspectiveCamera, Raycaster,Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createServer } from 'vite'

const vite = await createServer({
  configFile:false, optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null}, appType:'custom'
})
try {
  const { createVisibility } = await vite.ssrLoadModule('/src/game/Visibility.ts')
  const camera = new PerspectiveCamera(60, 1, .1, 50)
  const row = new InstancedMesh(new BoxGeometry(), undefined, 3)
  for (let i = 0; i < 3; i++) row.setMatrixAt(i, new Matrix4().makeTranslation(i * 12, 0, -5))
  const original = row.instanceMatrix.array
  const visibility = createVisibility([row])
  for (const x of [0, 12, 12, 24, 48, 0]) {
    camera.position.x = x
    visibility.draw(camera, () => {
      assert.equal(row.visible, x !== 48)
      assert.equal(row.count, x === 48 ? 0 : 1)
      if (row.visible) assert.equal(row.instanceMatrix.array[12], x)
    })
    assert.equal(row.instanceMatrix.array, original)
    assert.equal(row.count, 3)
    assert(row.visible)
  }
  visibility.restore()
  camera.position.z = 30
  camera.position.x = 12
  visibility.draw(camera, () => assert.equal(row.count, 3))
  console.log('PASS per-instance culling and full camera collision data')
  const { beachHeight,riverBed,waterLevel }=await vite.ssrLoadModule('/src/game/Shore.ts')
  const { createVillage,surface,lots,lotPoint,fountainRadius } = await vite.ssrLoadModule('/src/game/Village.ts')
  const { spawn, bridges, bridgeSize, deck, radius } = await vite.ssrLoadModule('/src/game/Collision.ts')
  const { stairs,rise,world,playground,terraceHeight } = await vite.ssrLoadModule('/src/game/Terraces.ts')
  const { SIZE, unit, metresPerUnit, MAP_METRES } = await vite.ssrLoadModule('/src/game/Terrain.ts')
  assert.equal(SIZE*metresPerUnit, MAP_METRES)
  assert.equal(radius*metresPerUnit,.35)
  const { collision,slots,fallback,surfaces }=createVillage()
  for (const name of ['cottage','bakery','town_hall','swing','fountain']) {
    const matrix=slots.find(slot=>slot.name===name).matrix
    assert(Math.abs(matrix.getMaxScaleOnAxis()*metresPerUnit-1)<1e-6,name+' real size')
  }
  // Check animation inputs directly in the GLB JSON, without decoding the images in Node.
  const waterAssets={
    fountain:['Water_basin','Water_bowl','Jet_water'],
    waterfall:['Water_top','Water_mid','Water_low','Fall_front','Fall_back','Fall_splash'],
    river:['Water_river'],
    beach:['Water_sea'],
  }
  for(const [file,names] of Object.entries(waterAssets)){
    const bytes=readFileSync('assets/blender_lab/han_glb/glb/'+file+'.glb')
    const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
    const parts=gltf.meshes.flatMap(mesh=>mesh.primitives)
    for(const name of names){
      const part=parts.find(p=>gltf.materials[p.material]?.name===name)
      assert(part,file+' missing '+name)
      const material=gltf.materials[part.material]
      assert(part.attributes.TEXCOORD_0!=null && material.pbrMetallicRoughness?.baseColorTexture,name+' texture')
      if(name.startsWith('Water_'))assert(material.normalTexture,name+' normal map')
    }
    if(file==='fountain'){
      const stone=parts.find(p=>gltf.materials[p.material]?.name==='Han_stone')
      const bounds=gltf.accessors[stone.attributes.POSITION]
      assert(Math.abs(bounds.min[1])<.01,'fountain ground contact')
      for(const axis of [0,2]){
        assert(Math.abs((bounds.max[axis]-bounds.min[axis])/2-fountainRadius)<.02,'fountain collider size')
        assert(Math.abs(bounds.min[axis]+bounds.max[axis])<.02,'fountain center')
      }
    }
    console.log('PASS water GLB',file)
  }
  const {position,current,channel}=surfaces.get('river').geometry.attributes
  assert.equal(position.count,current.count)
  assert.equal(channel.count,position.count)
  assert(channel.array.every(Number.isFinite),'finite channel coordinates')
  assert(channel.array.some((d,i)=>i%2===1 && d>30),'continuous main river distance')
  // Each flat reach between drops needs both banks and a continuous downstream coordinate.
  for(let level=1;level<=4;level++){
    const banks=new Set(),distances=new Set()
    for(let i=0;i<position.count;i++){
      if(current.getZ(i)!==0||Math.abs(position.getY(i)-level*rise-.0495)>.001)continue
      banks.add(Math.round(channel.getX(i)*100))
      distances.add(channel.getY(i))
    }
    assert(banks.has(0)&&banks.has(100)&&distances.size>=2,'waterfall pool '+level)
  }
  const types=new Set()
  let toInlet=false, toVillage=false
  for(let i=0;i<current.count;i++){
    const x=position.getX(i),z=position.getZ(i),type=current.getZ(i)
    types.add(type)
    if(type!==0)continue
    if(x < -9 && z < -9 && current.getX(i)<-.5)toInlet=true
    if(x>6 && z>8 && current.getY(i)>.5)toVillage=true
  }
  assert.equal(types.size,5,'flow, sea, cascades, surf and landing foam')
  assert(toInlet&&toVillage,'both downstream branches carry water away from the falls')
  const groundRay=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const keepClear=['soil','river','square'].map(kind=>surfaces.get(kind))
  // The former outlet is dry up to the surf, with room to cross on foot.
  for(const [x,z] of [[-11.55,-13.1],[-11.7,-15.5],[-12.5,-16.3]]){
    groundRay.ray.origin.set(x,1,z)
    assert.equal(groundRay.intersectObject(surfaces.get('river')).length,0,'dry beach at '+[x,z])
    assert(Math.abs(surface(x,z)-riverBed(x,z))<.001 && surface(x,z)<-.45,'sand height at '+[x,z])
    assert(!collision.blocked(x,z),'walkable sand at '+[x,z])
  }
  assert(beachHeight(-13,-8)===0)
  assert(Math.abs(beachHeight(-13,-14)-waterLevel)<.03)
  assert(Math.abs(riverBed(8,5))>Math.abs(waterLevel))
  const descent={x:-13.05,z:-8.1}
  for(let i=0;i<60;i++){
    const y=surface(descent.x,descent.z)
    collision.move(descent,0,-.1)
    const drop=y-surface(descent.x,descent.z)
    assert(drop>=-1e-6 && drop<.04,'continuous sandy ramp')
  }
  assert(descent.z < -14 && surface(descent.x,descent.z)<-.6,'walk from lawn to sand')
  const crossing={x:-14,z:-13.1}
  collision.move(crossing,3.6,0)
  assert(Math.abs(crossing.x+10.4)<.01,'cross the former outlet')
  // Skip embedded images in Node. Raycast the original indexed geometry.
  for(const name of ['bridge','wood_stairs']){
    const bytes=Uint8Array.from(readFileSync('assets/blender_lab/han_glb/glb/'+name+'.glb'))
    const chunk=bytes.subarray(20,20+new DataView(bytes.buffer).getUint32(12,true))
    const json=JSON.parse(new TextDecoder().decode(chunk))
    delete json.images
    delete json.textures
    delete json.materials
    for(const m of json.meshes)for(const p of m.primitives)delete p.material
    chunk.fill(32)
    chunk.set(new TextEncoder().encode(JSON.stringify(json)))
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
    for(const {matrix} of slots.filter(s=>s.name===name)){
      scene.matrixAutoUpdate=false
      scene.matrix.copy(matrix)
      scene.updateMatrixWorld(true)
      for(let i=0;i<(name==='bridge'?15:10);i++){
        if(name==='bridge')ray.ray.origin.set((i-7)*.168,2,0)
        else ray.ray.origin.set(0,2,-.083-i*.1935)
        ray.ray.origin.applyMatrix4(matrix)
        const [hit]=ray.intersectObject(scene,true)
        assert(hit,'missing '+name+' board '+i)
        const delta=hit.point.y-surface(hit.point.x,hit.point.z)
        assert(Math.abs(delta)<.02,name+' mismatch '+i+' '+delta)
      }
    }
    console.log('PASS GLB boards',name)
  }
  for(let i=-18;i<=18;i++){
    const [x,z]=world(stairs,i/10,-.25)
    assert(!collision.blocked(x,z),'cross landing '+i)
    assert.equal(surface(x,z),terraceHeight(x,z))
  }
  const counts={wood_stairs:2,rock_08:22,rock_10:8,pot_marigold:1,pot_primrose:1,pot_violet:1,
    flowers_02:10,flowers_04:10,flowers_05:10,flowers_08:10,cafe_set:2,pot_pink:1,pot_daisy:1,sandbox:1,seesaw:1,bus_stop:1,palm:3,beach_lounger:1,pine:11,fence:10,flowers_01:12,
    foliage_06:52,foliage_08:13,foliage_12:13,foliage_17:40,
    flowers_07:14,flowers_15:14,rock_03:6,rock_12:6,
    fountain:1,bridge:3,bench:5,streetlamp:4,swing:1,slide:1,
    cottage:1,bakery:1,town_hall:1,apple_tree:26,orange_tree:25}
  assert.equal(slots.length,Object.values(counts).reduce((sum,n)=>sum+n,0))
  for(const [name,count] of Object.entries(counts)){
    const placements=slots.filter(slot=>slot.name===name)
    assert.equal(placements.length,count,name)
    const soft=name.startsWith('flowers_')||name==='foliage_17'
    if(!soft) assert(fallback.has(name),name+' fallback')
    for(const {matrix} of placements) {
      const [x,y,z]=matrix.elements.slice(12)
      if(name==='bridge'){
        assert(!collision.blocked(x,z),'open bridge center')
        assert(Math.abs(surface(x,z)-deck(0))<.01,'bridge crown')
        continue
      }
      if(name==='beach_lounger'){
        assert(matrix.elements[8]<-.35 && matrix.elements[10]<-.8,'lounger faces left towards the sea')
        const palms=slots.filter(s=>s.name==='palm').map(s=>s.matrix.elements[12])
        assert(Math.max(...palms)-x>=3,'horizontal clearance from eastern palm')
        for(const side of [-.36,.36])for(const end of [-.855,.822]){
          const foot=new Vector3(side,0,end).applyMatrix4(matrix)
          assert(Math.abs(foot.y-beachHeight(foot.x,foot.z))<.025,'lounger rests on sand')
        }
      }
      if(name==='wood_stairs'){
        assert(!collision.blocked(x,z))
        continue
      }
      if(name==='rock_08'||name==='rock_10'){
        assert(collision.blocked(x,z),'waterfall rock '+[x,z])
        continue
      }
      assert(Math.abs(y-surface(x,z))<.15,name+' ground contact at '+[x,z])
      if(/^(flowers|rock|foliage)_/.test(name)){
        const r=name==='rock_03'?.87:name==='rock_12'?.4:name==='foliage_17'?.12:.32
        for(let i=0;i<=8;i++){
          const a=i*Math.PI/4
          const u=x+(i?r:0)*Math.cos(a),v=z+(i?r:0)*Math.sin(a)
          assert.equal(terraceHeight(u,v),y,name+' overhang at '+[x,z])
          groundRay.ray.origin.set(u,8,v)
          const [hit]=groundRay.intersectObjects(keepClear,false)
          assert(!hit||hit.point.y<y,name+' overlaps path or water at '+[x,z])
        }
      }
      if(name==='fence') for(const sign of [-1,-.5,0,.5,1]) {
        const u=x+sign*matrix.elements[0], v=z+sign*matrix.elements[2]
        assert(Math.abs(y-surface(u,v))<.02,'fence ground contact at '+[u,v])
        assert(collision.blocked(u,v),'fence collision at '+[u,v])
      }
      if(!soft) assert(collision.blocked(x,z),name+' collider at '+[x,z])
    }
  }
  for(const [x,z] of [[-1.6,1.25],[1.707,-.277],[1.7,.566]]){
    assert(collision.blocked(...lotPoint([17,-14.65,-9],x,z)),'bus stop prop')
  }
  const step=.1*unit, width=Math.round(SIZE/step)+1, mid=(width-1)/2
  const index=(x,z)=>Math.round(x/step)+mid+width*(Math.round(z/step)+mid)
  const seen=new Uint8Array(width*width)
  const queue=[index(...spawn)]
  assert(!collision.blocked(...spawn))
  seen[queue[0]]=1
  let jump=0
  for(let i=0;i<queue.length;i++){
    const id=queue[i]
    const x=(id%width-mid)*step,z=(Math.floor(id/width)-mid)*step
    const y=surface(x,z)
    for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
      const next=id+dx+width*dz
      const u=x+dx*step,v=z+dz*step
      if(seen[next]===2) continue
      if(!seen[next]){
        seen[next]=collision.blocked(u,v)?2:1
        if(seen[next]===1) queue.push(next)
      }
      if(seen[next]===1){
        const delta=Math.abs(y-surface(u,v))
        if(delta>jump){jump=delta;if(jump>.24) console.log('height discontinuity',x,z,u,v,jump)}
      }
    }
  }
  const failures=[]
  function check(ok,name){
    console.log(ok?'PASS':'FAIL',name)
    if(!ok) failures.push(name)
  }
  const targets={
    playgroundGate:[-9.5,0], stairGate:world(stairs,0,-4.35),
    plaza:[0,8], home:lotPoint(lots.cottage,.74,2.72), playground:[-12.7,.35],
    swing:world(playground.swing,0,1.65), slide:world(playground.slide,-2.35,0),
    sandpit:world(playground.sandpit,0,-1.68), seesaw:world(playground.seesaw,0,-.95),
    beach:[-16,-13], sand:[-11.55,-13.1],bakery:lotPoint(lots.bakery,0,2.05),
    hall:lotPoint(lots.town_hall,0,2.68), bus:[17,-13.4],
  }
  for(const [name,point] of Object.entries(targets)) check(seen[index(...point)]===1,name)
  for(const {matrix} of slots.filter(s=>s.name==='bench')){
    const m=matrix.elements
    const x=m[12]+m[8],z=m[14]+m[10]
    check(seen[index(x,z)]===1,'bench approach '+[x,z].map(n=>n.toFixed(1)))
  }
  for(const [name,point] of Object.entries({
    water:[-5.5,-9.7], sea:[-23,-21], inlet:[-9.65,-10.05], fountain:[0,5],
    home:[-12.2,11],tree:[4.3,12.4],fence:lotPoint(lots.cottage,2.85,0),
    gate:lotPoint(lots.cottage,-.2,3),sign:lotPoint(lots.bakery,-2.14,2.64),
    barrel:lotPoint(lots.bakery,2.71,.8),table:lotPoint(lots.bakery,1.57,2.92),
    chair:lotPoint(lots.bakery,.68,3.13),planter:lotPoint(lots.town_hall,2,2.12),
    cliff:[25,-5.7],swing:world(playground.swing,0,0),edge:[25.9,0]
  })) check(collision.blocked(...point),'blocked '+name)
  for(const [key,pose] of Object.entries(playground)){
    check(collision.blocked(...world(pose,0,0)),key+' footprint')
    assert.equal(terraceHeight(...pose),0)
  }
  for(const x of [-1.78,1.78])for(const z of [-.9,.9]){
    assert.equal(terraceHeight(...world(playground.swing,x,z)),0,'swing legs on level ground')
  }
  for(const [name,u,v,from] of [['cottage',.74,2.67,4.3],['bakery',-.16,1.98,4.2],['town_hall',0,2.65,3.5]]){
    const [x,z]=lotPoint(lots[name],u,from),[a,b]=lotPoint(lots[name],u,v)
    const pos={x,z}
    collision.move(pos,a-x,b-z)
    check(Math.hypot(pos.x-a,pos.z-b)<.01,name+' entrance clearance')
    collision.move(pos,a-x,b-z)
    check(!collision.blocked(pos.x,pos.z)&&Math.hypot(pos.x-a,pos.z-b)<.25,name+' door stop')
  }
  for(const [i,pose] of [...bridges,stairs].entries()){
    const stair=i===bridges.length
    const extent=stair?4.1:bridgeSize.length/2+.3
    const point=(t,s)=>stair?world(pose,s,t):world(pose,t,s)
    const free=s=>{
      for(let j=0;j<=Math.round(extent*40);j++)
        if(collision.blocked(...point(j*.05-extent,s))) return false
      return true
    }
    let lanes=0
    if(free(0)){
      for(const sign of [-1,1]) for(let k=1;k<=30 && free(sign*k*.05);k++) lanes++
    }
    const name=stair?'stairs':'bridge '+(i+1)
    if(!stair) for(const sign of [-1,1]){
      check(collision.blocked(...point(0,sign*bridgeSize.rail)),name+' railing')
      const t=sign*(bridgeSize.length/2-.05)
      check(Math.abs(surface(...point(t,0))-deck(t))<.01,name+' deck height')
    }
    check(free(0)&&seen[index(...pose)]===1,name+' center')
    console.log(name,'clear width >=',((lanes*.05+2*radius)*metresPerUnit).toFixed(2),'m')
    check(lanes>=20,name+' lateral clearance')
    const [x,z]=point(-extent,0),[u,v]=point(extent,0)
    const pos={x,z}
    collision.move(pos,u-x,v-z)
    check(Math.hypot(pos.x-u,pos.z-v)<.01,name+' movement')
  }
  const pos={x:0,z:9}
  collision.move(pos,0,-10)
  const fountainStop=5+fountainRadius*unit+radius
  check(pos.z>=fountainStop-1e-6 && pos.z<=fountainStop+.06,'fountain rim stops movement')
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    const x=2.65*Math.cos(a),z=5+2.65*Math.sin(a)
    assert(seen[index(x,z)]===1,'clear loop around fountain at '+i)
  }
  check(jump<.24,'walkable height changes')
  assert.deepEqual(failures,[])
} finally {
  await vite.close()
}
