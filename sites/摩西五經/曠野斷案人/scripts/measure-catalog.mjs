import { build } from 'vite'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const entries=JSON.parse(readFileSync('src/data/catalog.json','utf8'))
async function measure(count) {
  const catalog=Array.from({length:count},(_,i)=>{
    const entry=entries[i%entries.length]
    return {...entry,id:'case-'+i,law:'ex-'+i,title:entry.title+i,number:'第'+i+'案'}
  })
  const result=await build({
    logLevel:'error',build:{write:false},
    plugins:[{name:'catalog-size',enforce:'pre',load(id){
      if(id.endsWith('/src/data/catalog.json')) return JSON.stringify(catalog)
    }}]
  })
  const initial=result.output.find(file=>file.isEntry)
  const files=[initial,...initial.dynamicImports.map(name=>result.output.find(file=>file.fileName===name))
    .filter(file=>file.name!=='lab')]
  const bytes=files.reduce((sum,file)=>sum+Buffer.byteLength(file.code),0)
  const zipped=files.reduce((sum,file)=>sum+gzipSync(file.code).length,0)
  console.log(count,bytes,zipped)
  return bytes
}
const baseline=await measure(2)
const increase=await measure(120)-baseline
console.log('增加',increase,'bytes')
if(increase>40000)process.exitCode=1
