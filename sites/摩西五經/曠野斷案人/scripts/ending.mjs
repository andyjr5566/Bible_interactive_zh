import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {python} from './python.mjs'
const {launch,sleep,SLOW,pool}=await import('../../../../tools/browser.mjs').catch(()=>import('../../../../../../tools/browser.mjs'))
const [out,url,id,size]=process.argv.slice(2)
const c=JSON.parse(readFileSync(new URL('../src/data/cases.json',import.meta.url))).find(c=>c.id===id)
if(!out||!url||!c) throw new Error('node scripts/ending.mjs <out> <url> <case> [widthxheight]')
const sizes=size?[size]:['390x844','844x390','1440x900']
const verdict=row=>Object.fromEntries(c.slots.map(([key],i)=>[key,row[i]]))
const base={truth:c.truths[0],phase:'acting',filed:c.correct,verdict:verdict(c.solutions[0])}
const paths=[]
for(const [name,variant] of Object.entries(c.success.variants)){
  paths.push({name,state:{...base,verdict:{...base.verdict,[c.success.slot]:name}},scenes:[...variant,...c.success.scenes]})
}
for(const [next,entries] of Object.entries(c.next)){
  for(const [i,entry] of [entries].flat().entries()){
    const state={...base,next,confess:entry.after?[entry.after.split('/')[1]]:[]}
    paths.push({name:next+i,state,scenes:entry.scenes})
  }
}
for(const [swap,item] of c.swaps.entries()){
  if(item.ending) paths.push({name:item.truth,scenes:item.ending.scenes,
    state:{...base,swap,truth:item.truth,verdict:verdict(item.solution),original:{...base,phase:'result'}}})
}
const start=Date.now()
async function run(size){
  const [width,height]=size.split('x').map(Number)
  const tab=await launch({width,height,mobile:width<=844,gpu:true})
  const js=tab.evaluate
  const dir=join(out,id,size)
  mkdirSync(dir,{recursive:true})
  const errors=[]
  try{
    await tab.send('Page.navigate',{url:url+'?check#case-'+id})
    for(let i=0;i<250&&!await js('!!window.__game?.state').catch(()=>false);i++) await sleep(80)
    if(!await js('!!window.__game?.stage.probe')) throw new Error('WebGL probe unavailable '+tab.consoleLog.join('\n'))
    await js('window.__scene.manual(true)')
    for(const {name,state,scenes} of paths){
      const samples=[]
      await js('window.__game.load('+JSON.stringify(JSON.stringify(state))+')')
      if(!await js('window.__game.state?.phase==="acting"')) throw new Error(name+' save did not restore '+tab.consoleLog.slice(-3))
      let last, total=0, gap=0, count=0
      const fail=(key,info='')=>errors.push({name,key,info,frame:count})
      for(;count<150;count++){
        const p=await js(`(async()=>{
          const stage=window.__game.stage
          if(${count}>0){
            const before=stage.probe()
            window.__scene.advance(Math.min(.3,before.duration-before.time))
            await Promise.resolve()
          }
          window.__scene.advance(0)
          const probe=stage.probe()
          const box=document.querySelector('main').getBoundingClientRect()
          return {...probe,box:[box.left,box.top,box.right,box.bottom],phase:window.__game.state.phase}
        })()`)
        if(!p.shot) throw new Error(name+' '+p.phase+' '+tab.consoleLog.slice(-3))
        const file=join(dir,name+'-'+String(count).padStart(2,'0')+'.jpg')
        const {data}=await tab.send('Page.captureScreenshot',{format:'jpeg',quality:76, optimizeForSpeed:true,
          clip:{x:0,y:0,width,height,scale:Math.min(1,720/width)}})
        writeFileSync(file,Buffer.from(data,'base64'))
        samples.push({...p,file})
        if(p.shot==='report') break
        if(p.index!==last?.index){
          if(p.shot!=='night'){
            total+=p.duration
            if(p.duration<1.8) fail('short',p.duration)
          }
          if(scenes[p.index]?.steps[0].do!==p.shot) fail('order')
        }else if(JSON.stringify(p.camera)!==JSON.stringify(last.camera)) fail('camera')
        if(p.reactionAt>=0&&p.reactionAt!==last?.reactionAt&&p.reactionAt+1e-6<p.reactionLineEnd) fail('early')
        gap=p.text||p.time<=p.action?0:gap+.3
        if(gap>1.5) fail('gap')
        for(const [i,a] of p.bodies.entries()){
          for(const b of p.bodies.slice(i+1)){
            const distance=Math.hypot(a.feet[0]-b.feet[0],a.feet[2]-b.feet[2])
            if(p.shot==='carryChild'&&[a.id,b.id].includes('child')) continue // 抱在懷裡，本來就疊在一起
            const linked=p.linked.some(pair=>pair.includes(a.id)&&pair.includes(b.id))
            if(distance<(linked?.58:.85)*(a.radius+b.radius)) fail('overlap',[a.id,b.id,distance])
          }
        }
        const looks=c.cast.filter(m=>p.speaker&&m.name===p.speaker) // 同一個人可以有兩個樣子
        const actor=looks.find(m=>p.bodies.some(b=>b.id===m.id))??looks[0]
        const crowd=p.speaker===c.crowdName&&!p.bodies.some(b=>b.visible&&b.id===actor?.id) // 背景那群人說的，不是名單上的哪一個
        if(actor&&!crowd){
          const body=p.bodies.find(b=>b.id===actor.id)
          if(!body?.visible||body.head[1]>=p.box[1]) fail('outside',body?.head)
          if(body?.angle>80) fail('back',body.angle)
          if(body?.blocked) fail('blocked',actor.id)
        }
        last=p
      }
      if(total>35) fail('long',total)
      if(last?.index!==scenes.length-1||count===150) fail('incomplete')
      writeFileSync(join(dir,name+'.json'),JSON.stringify(samples))
      console.log(size,name,count,total.toFixed(2),errors.filter(e=>e.name===name).length)
    }
    writeFileSync(join(dir,'errors.json'),JSON.stringify(errors,null,2))
    if(errors.length){console.log(size,errors.slice(0,3));process.exitCode=1}
  }finally{
    try { await tab.close() }
    catch(error){
      if(error.code!=='EBUSY') throw error
      await sleep(500)
      await tab.close()
    }
  }
}
await pool(sizes,SLOW?1:3,size=>run(size).catch(error=>{console.error(error);process.exitCode=1}))
python(['-c',`from PIL import Image
import json,sys,pathlib
from concurrent.futures import ThreadPoolExecutor
root=pathlib.Path(sys.argv[1])
def compose(file):
 samples=json.loads(file.read_text(encoding='utf8'))
 w,h=Image.open(samples[0]['file']).size
 scale=min(240/w,165/h)
 w,h=int(w*scale),int(h*scale)
 sheet=Image.new('RGB',(w*6,h*((len(samples)+5)//6)))
 for i,p in enumerate(samples):
  with Image.open(p['file']) as frame:
   frame.draft('RGB',(w,h))
   sheet.paste(frame.resize((w,h),Image.Resampling.BILINEAR),(i%6*w,i//6*h))
 sheet.save(file.with_suffix('.jpg'),quality=85)
with ThreadPoolExecutor(4) as pool:
 list(pool.map(compose,(file for file in root.glob('*/*.json') if file.stem!='errors')))
`,join(out,id)])
console.log((Date.now()-start)/1000,'s')
