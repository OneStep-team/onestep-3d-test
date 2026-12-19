import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import meshoptimizer from 'meshoptimizer'

const {MeshoptEncoder,MeshoptDecoder}=meshoptimizer
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const root='assets/blender_lab/han_glb'
const extension='EXT_meshopt_compression'
const align=n=>(n+3)&~3
const sizes={}
const props=process.argv.includes('--props')
const destination=root+(props?'/props-compact':'/water-compact')
await mkdir(destination,{recursive:true})

// Only the primitives consumed by Waterways.ts belong in the village builds.
// Keep the original accessor precision, triangle order, PNGs and material names.
async function villageFiles(){
  const vite=await createServer({
    configFile:false, optimizeDeps:{noDiscovery:true},
    server:{middlewareMode:true,hmr:false,watch:null}, appType:'custom'
  })
  try{
    const {names,modelFile}=await vite.ssrLoadModule('/src/game/Models.ts')
    return Object.fromEntries(names.map(name=>[modelFile(name),null]))
  }finally{
    await vite.close()
  }
}
const filters=props?await villageFiles():{
  waterfall:/^Fall_/,river:/^Water_river$/,beach:/^Water_sea$/,
}
for(const [name,accept] of Object.entries(filters)){
  const source=await readFile(root+'/glb/'+name+'.glb')
  const end=20+source.readUInt32LE(12)
  const src=JSON.parse(source.toString('utf8',20,end))
  const bin=source.subarray(end+8)
  assert(!src.extensionsUsed && !src.animations && src.buffers.length===1)
  const out={
    asset:{version:'2.0',generator:props?'OneStep village props':'OneStep village water'},
    extensionsUsed:[extension],extensionsRequired:[extension],
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],
    images:[],textures:[],samplers:src.samplers,accessors:[],bufferViews:[],
  }
  let size=0,decodedSize=0
  const chunks=[]
  function store(bytes){
    const offset=size
    chunks.push(bytes,Buffer.alloc(align(bytes.length)-bytes.length))
    size+=align(bytes.length)
    return offset
  }
  const cache=new Map()
  function copy(kind,id){
    const key=kind+id
    if(cache.has(key))return cache.get(key)
    const item=structuredClone(src[kind][id])
    const index=out[kind].push(item)-1
    cache.set(key,index)
    if(kind==='materials'){
      for(const texture of [item.pbrMetallicRoughness?.baseColorTexture,item.normalTexture,
        item.pbrMetallicRoughness?.metallicRoughnessTexture,item.occlusionTexture,item.emissiveTexture]){
        if(texture)texture.index=copy('textures',texture.index)
      }
    }else if(kind==='textures')item.source=copy('images',item.source)
    else if(kind==='accessors'||kind==='images'){
      const view=src.bufferViews[item.bufferView]
      const offset=view.byteOffset??0
      let bytes=bin.subarray(offset,offset+view.byteLength)
      assert.equal(bytes.length,view.byteLength)
      if(kind==='images'){
        item.bufferView=out.bufferViews.push({buffer:0,byteOffset:store(bytes),byteLength:bytes.length})-1
      }else{
        assert(!item.sparse&&!item.byteOffset)
        const mode=item.type==='SCALAR'?'INDICES':'ATTRIBUTES'
        // A view can still contain unused indices after removing tree bases.
        const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[item.type]
        const stride=components*({5121:1,5123:2,5125:4,5126:4}[item.componentType])
        assert(stride*item.count<=bytes.length,name+' truncated accessor')
        bytes=bytes.subarray(0,stride*item.count)
        assert(Number.isInteger(stride)&&(!view.byteStride||view.byteStride===stride),name+' invalid stride')
        const encoded=MeshoptEncoder.encodeGltfBuffer(bytes,item.count,stride,mode)
        const check=Buffer.alloc(bytes.length)
        MeshoptDecoder.decodeGltfBuffer(check,item.count,stride,encoded,mode)
        assert(check.equals(bytes),name+' changed '+key)
        const ext={buffer:0,byteOffset:store(encoded),byteLength:encoded.length,byteStride:stride,count:item.count,mode}
        item.bufferView=out.bufferViews.push({...view,byteLength:bytes.length,buffer:1,byteOffset:decodedSize,extensions:{[extension]:ext}})-1
        decodedSize+=align(bytes.length)
      }
    }
    return index
  }
  // Full props retain the root transform, children and original mesh references.
  if(props){
    out.nodes=src.nodes
    out.scenes=src.scenes
    out.scene=src.scene
  }
  for(const node of props?src.meshes.map((_,mesh)=>({mesh})):src.nodes){
    if(node.mesh===undefined)continue
    const mesh=structuredClone(src.meshes[node.mesh])
    if(accept&&!accept.test(src.materials[mesh.primitives[0].material].name))continue
    assert(!node.children&&!node.skin&&!mesh.weights)
    for(const p of mesh.primitives){
      p.material=copy('materials',p.material)
      p.indices=copy('accessors',p.indices)
      for(const key in p.attributes)p.attributes[key]=copy('accessors',p.attributes[key])
    }
    if(props){out.meshes.push(mesh);continue}
    out.scenes[0].nodes.push(out.nodes.length)
    out.nodes.push({...node,mesh:out.meshes.push(mesh)-1})
  }
  assert(out.nodes.length>0)
  for(const field of ['images','textures','samplers']){
    if(!out[field]?.length)delete out[field]
  }
  out.buffers=[{byteLength:size},{byteLength:decodedSize,extensions:{[extension]:{fallback:true}}}]
  const json=Buffer.from(JSON.stringify(out))
  const header=Buffer.alloc(20)
  const chunk=Buffer.alloc(8)
  const length=28+align(json.length)+size
  ;[0x46546c67,2,length,align(json.length),0x4e4f534a].forEach((n,i)=>header.writeUInt32LE(n,i*4))
  chunk.writeUInt32LE(size)
  chunk.writeUInt32LE(0x004e4942,4)
  const glb=Buffer.concat([header,json,Buffer.alloc(align(json.length)-json.length,32),chunk,...chunks])
  assert.equal(glb.length,length)
  await writeFile(destination+'/'+name+'.glb',glb)
  sizes[name]={original:source.length,compact:length}
  console.log(name,out.nodes.length,out.images?.length??0,sizes[name])
}
await writeFile(destination+'/sizes.json',JSON.stringify(sizes,null,2)+'\n')
