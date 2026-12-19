import * as T from 'three'
import type { Model } from './Models'
import { falls, reach, rise, world } from './Terraces'
import type { Pose } from './Terraces'

export const scenery={
  waterfall:{label:'폭포',focus:[-2.1,-15.9,-17],height:3.55,span:12.2},
  outlet:{label:'두 갈래 물길',focus:[-6.35,-9.35,-7],height:.7,span:12},
  beach:{label:'해변',focus:[-17,-16.6,155],height:.6,span:10},
} satisfies Record<string,{label:string;focus:Pose;height:number;span:number}>
export type ViewTarget=Model|keyof typeof scenery

// Material patches run on the GPU. Imported geometry and the collision map stay fixed.
type Time = {value:number}
type Effect = { vertex?:string; fragment?:string; declarations?:string; attributes?:string; sampleMap?:boolean }

function attach(material:T.MeshStandardMaterial, time:Time, key:string, fx:Effect) {
  material.customProgramCacheKey=()=>key
  material.onBeforeCompile=shader=>{
    shader.uniforms.uSeconds=time
    const header='uniform float uSeconds;\n'+(fx.declarations??'')+'\n'
    shader.vertexShader=header+(fx.attributes??'')+'\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(fx.vertex??''))
    shader.fragmentShader=header+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(fx.fragment??''))
    if(fx.sampleMap) shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','')
  }
  material.needsUpdate=true
}

const water:Effect={
  sampleMap:true,
  attributes:'attribute vec3 current;',
  declarations:'varying vec3 vCurrent; varying vec3 vPoint;',
  vertex:`
    vCurrent=current;
    vPoint=position;
    if(current.z>3.5){
      transformed.y+=.045*sin(5.*position.x+3.*position.z+uSeconds*6.);
      transformed.z+=.047*cos(7.*position.x+uSeconds*4.);
    }else if(current.z>2.5){
      float tide=sin(position.x*.85+position.z*.47-uSeconds*1.65);
      transformed.xz+=current.xy*(.13*tide+.04*sin(position.x*4.+uSeconds*2.));
    }
  `,
  fragment:`
    vec2 p=vPoint.xz;
    float t=uSeconds;
    if(vCurrent.z>2.5){
      diffuseColor.rgb*=.94+.06*cos(p.x*3.7-t*2.);
    }else if(vCurrent.z>1.5){
      // A continuous sheet with fast, broken streaks and a bright lip.
      float across=dot(p,vec2(vCurrent.y,-vCurrent.x));
      float band=sin(across*28.+.42*sin(across*17.+t*3.));
      float drop=vPoint.y*10.+t*14.+sin(across*23.)*3.;
      float streak=smoothstep(.35,1.,band)*(.38+.62*smoothstep(-.8,.6,sin(drop)));
      float height=fract((vPoint.y+.015)/${rise.toFixed(2)});
      float edge=pow(abs(height*2.-1.),5.);
      diffuseColor.rgb=mix(vec3(.20,.56,.84),vec3(.92,1.,1.),.17+.58*streak+.25*edge);
    }else{
      // Two overlapping advection phases avoid stretched ripples around bends.
      float sea=step(.5,vCurrent.z);
      float phase=fract(t*.32);
      vec2 flow=vCurrent.xy*.29;
      vec2 uv=vMapUv+vec2(.008*sin(p.y*5.+t*2.),.006*sin(p.x*7.-t*2.));
      vec3 a=texture2D(map,uv-flow*phase).rgb;
      vec3 b=texture2D(map,uv-flow*fract(phase+.5)).rgb;
      vec3 ripple=mix(a,b,abs(2.*phase-1.));
      diffuseColor.rgb*=ripple;
      float drift=sin(p.x*1.7+p.y*2.6+t*.43)+sin(p.y*3.4-t*.72);
      float crest=sin(p.x*2.2+p.y*14.-t*2.8+1.7*drift);
      float flicker=sin(p.x*6.1-p.y*3.+t*1.5+drift*2.)+sin(p.y*2.+p.x*4.3-t);
      float glint=smoothstep(.90,1.,crest)*smoothstep(.74,1.7,flicker);
      float wave=sin(p.x*2.8+p.y*4.1-t*1.3+.65*drift);
      diffuseColor.rgb+=vec3(.03,.043,.05)*wave+vec3(.36,.39,.40)*glint*(.57+sea*.43);
    }
  `
}

function wind(name:Model):Effect{
  const tree=name.endsWith('_tree')||name==='pine'||name==='palm'
  const small=name.startsWith('flowers')||name==='foliage_17'
  const strength=tree?.036:small?.17:.075
  return {vertex:`
    vec2 origin=instanceMatrix[3].xz;
    float phase=dot(origin,vec2(.61,.42));
    float gust=sin(uSeconds*1.83-phase)+.33*sin(uSeconds*3.16+phase*.63);
    float h=max(0.,position.y-${tree?1.05:.025});
    float bend=h*${strength}*gust;
    transformed.x+=bend;
    transformed.z+=bend*.42+h*.009*sin(uSeconds*3.9+phase+position.x*3.);
    transformed.y-=bend*bend*.19;
  `}
}

const swing:Effect={vertex:`
  float side=step(0.,position.x);
  float angle=mix(.12,.085,side)*sin(uSeconds*2.37+side*1.75);
  vec2 arm=position.yz-vec2(2.23,0.);
  transformed.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*arm+vec2(2.23,0.);
`}

const jets:Effect={
  declarations:'varying float vJet;',
  vertex:`
    float r=length(position.xz);
    float pulse=sin(uSeconds*3.1+position.x*2.);
    transformed.y+=smoothstep(1.06,1.62,position.y)*.086*pulse;
    vJet=r*53.-uSeconds*10.+position.y*2.;
  `,
  fragment:'diffuseColor.rgb+=vec3(.32)*smoothstep(.38,1.,sin(vJet));'
}
const basin:Effect={
  declarations:'varying vec3 vBasin;',
  vertex:'vBasin=position;',
  fragment:`
    // Fold the pool into one sector per landing stream.
    float upper=step(.7,vBasin.y);
    float sector=6.2831853/mix(7.,8.,upper);
    float angle=atan(vBasin.x,vBasin.z)-upper*.25;
    float delta=mod(angle+.5*sector,sector)-.5*sector;
    float radius=length(vBasin.xz);
    float d=length(radius*vec2(sin(delta),cos(delta))-vec2(0.,mix(.876,.336,upper)));
    float ring=sin(d*mix(62.,105.,upper)-uSeconds*5.8);
    diffuseColor.rgb+=vec3(.23,.29,.3)*smoothstep(.5,1.,ring)*exp(-6.*d);
  `
}

// A single draw call for ballistic spray at all four landings.
function spray(time:Time){
  const count=4*32
  const material=new T.MeshBasicMaterial({color:0xf2fcff})
  material.onBeforeCompile=s=>{
    s.uniforms.uSeconds=time
    s.vertexShader='uniform float uSeconds; attribute vec4 flight;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        float age=fract(uSeconds/flight.y+flight.x);
        vec3 transformed=position*flight.w*sin(age*3.14159);
        transformed.y+=4.9*flight.y*flight.y*age*(1.-age);
        transformed.xz+=vec2(-.35,.64)*age*flight.z;
      `)
  }
  const geo=new T.IcosahedronGeometry(1,0)
  const flight=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  geo.setAttribute('flight',flight)
  const mesh=new T.InstancedMesh(geo,material,count)
  mesh.name='Waterfall spray'
  for(let i=0;i<count;i++){
    const level=Math.floor(i/32)
    const [x,z]=world(falls,((i%32)/31-.5)*2.97,-level*reach+.29)
    const r=.019+.022*((i*17)%23)/23
    mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,level*rise+.18,z))
    flight.setXYZW(i,(i*.618)%1,.46+.23*((i*11)%19)/19,.36+.48*((i*13)%17)/17,r)
  }
  return mesh
}

export function createEnvironment(scene:T.Scene, river:T.MeshStandardMaterial, draw:()=>void){
  const time={value:0}
  // Replace only the static water sampling, retaining shadows, fog and color management.
  attach(river,time,'water',water)
  const mist=spray(time)
  scene.add(mist)
  function bind(models:Map<Model,T.Object3D>){
    models.forEach((root,name)=>root.traverse(o=>{
      if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return
      if(name==='swing' && o.name.startsWith('Seat')){
        o.geometry.computeBoundingBox()
        if(o.geometry.boundingBox!.min.y<2.2)attach(o.material,time,'swing',swing)
      }else if(name==='fountain'){
        if(o.name.startsWith('Jets'))attach(o.material,time,'jets',jets)
        if(o.material.name==='fountain_55BBD0')attach(o.material,time,'basin',basin)
      }else if(o instanceof T.InstancedMesh && /(_tree$|^pine$|^palm$|^flowers_|^foliage_)/.test(name)){
        attach(o.material,time,'wind-'+name,wind(name))
      }
    }))
  }

  let enabled=false,frame=0,last=0
  function tick(now:number){
    if(now-last>=32){
      time.value+=Math.min(.1,(now-last)/1000)
      last=now
      draw()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(frame)
    last=performance.now()
    if(enabled&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange',sync)
  return {
    bind,
    setEnabled(value:boolean){enabled=value;sync()},
    dispose(){
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',sync)
      scene.remove(mist)
      mist.dispose()
      mist.geometry.dispose()
      mist.material.dispose()
    }
  }
}
