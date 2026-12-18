import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  configFile:false, optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null}, appType:'custom'
})
try {
  const { createVillage,surface } = await vite.ssrLoadModule('/src/game/Village.ts')
  const { spawn, bridges, radius } = await vite.ssrLoadModule('/src/game/Collision.ts')
  const { stairs,world } = await vite.ssrLoadModule('/src/game/Terraces.ts')
  const { SIZE } = await vite.ssrLoadModule('/src/game/Terrain.ts')
  const { collision }=createVillage()
  const step=.1, width=Math.round(SIZE/step)+1, mid=(width-1)/2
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
    plaza:[0,8], home:world([-12.2,11,36],0,3.1), playground:[-12.7,1.9],
    swing:[-14,.35], slide:[-12.65,2.48], sandpit:[-14.8,1], seesaw:[-10.4,2.5],
    beach:[-16,-13],bakery:world([14.5,-.7,-31],0,3.5),
    hall:world([9.4,-16.55,-17],0,3.35), bus:[17,-13.4],
  }
  for(const [name,point] of Object.entries(targets)) check(seen[index(...point)]===1,name)
  for(const [name,point] of Object.entries({
    water:[-5.5,-9.7], sea:[-23,-21], outlet:[-11.55,-13.1], fountain:[0,5],
    home:[-12.2,11],tree:[4.3,12.4],fence:world([-12.2,11,36],4,0),
    cliff:[25,-6],swing:[-14.2,-1.6],edge:[25.9,0]
  })) check(collision.blocked(...point),'blocked '+name)
  for(const [i,pose] of [...bridges,stairs].entries()){
    const stair=i===bridges.length
    const extent=stair?4.1:2.8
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
    check(free(0)&&seen[index(...pose)]===1,name+' center')
    console.log(name,'clear width >=',(lanes*.05+2*radius).toFixed(2),'m')
    check(lanes>=20,name+' lateral clearance')
    const [x,z]=point(-extent,0),[u,v]=point(extent,0)
    const pos={x,z}
    collision.move(pos,u-x,v-z)
    check(Math.hypot(pos.x-u,pos.z-v)<.01,name+' movement')
  }
  const pos={x:0,z:9}
  collision.move(pos,0,-10)
  check(pos.z>=6.89 && pos.z<7,'no tunnelling')
  check(jump<.24,'walkable height changes')
  assert.deepEqual(failures,[])
} finally {
  await vite.close()
}
