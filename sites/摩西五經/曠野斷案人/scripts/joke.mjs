// 離譜判決連拍：擺好判決 → 宣判 → 問 → 就這樣判 → 演 → 回來。
// node scripts/joke.mjs <輸出> <網址> <寬x高> <案子 id> [笑話編號，或照判決格子的順序寫 誰/做什麼/對誰 …]    不寫就全部演一遍
const { launch, sleep, SLOW } = await import('../../../../tools/browser.mjs').catch(() => import('../../../../../../tools/browser.mjs'));
import { mkdirSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { python } from './python.mjs';
const [out,url,size,id,...picked]=process.argv.slice(2),[w,h]=(size??'').split('x').map(Number);
const all=readFileSync(new URL('../src/data/cases.json',import.meta.url),'utf8'),c=JSON.parse(all).find(x=>x.id===id);
if(!c||!w||!h)throw Error('node scripts/joke.mjs <輸出> <網址> <寬x高> <案子 id> [笑話編號或判決…]');
mkdirSync(out,{recursive:true});
// 用遊戲自己的規則，替每一個笑話找一種真的拼得到的判決。
const engine=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(readFileSync(new URL('../src/engine/game.ts',import.meta.url),'utf8').replace(/^const data = .+$/m,()=>'const data = '+all))).toString('base64'));
const keys=c.slots.map(([k])=>k),law=c.solutions[0][0],facts=c.correct.map((read,i)=>Object.keys(c.cards).find(k=>c.cards[k].reads[String(i)]===read));
const rows=c.slots.slice(1).reduce((all,[,options])=>all.flatMap(row=>Object.keys(options).map(o=>[...row,o])),[[]]);
const list=(picked.length?picked:c.jokes.map((_,i)=>String(i+1))).flatMap(one=>{
  if(one.includes('/'))return [{name:law+'_'+one.replaceAll('/','_'),row:[law,...one.split('/')]}];
  const laws=[c.jokes[one-1]?.match.law??law].flat();
  const found=laws.flatMap(key=>rows.map(row=>[key,...row])).find(r=>c.jokes.indexOf(engine.jokeFor(c,Object.fromEntries(keys.map((k,i)=>[k,r[i]])),c.correct))===one-1);
  if(!found){console.log('!! 第',one,'個笑話拼不到');process.exitCode=1;return []}
  return [{name:String(one).padStart(2,'0')+'-'+found.join('_'),row:found}];
});
const progress=engine.fresh(c);
if(c.id==='enemy-donkey'){
  engine.act(c,progress,'touch','load');
  engine.act(c,progress,'touch','donkey');
}
const problems=[],queue=[...list];
async function worker(){
  const t=await launch({width:w,height:h,mobile:w<=844,gpu:true}),js=x=>t.evaluate(x);
  const press=a=>js(`(()=>{const b=document.querySelector('[data-action="${a}"]');if(!b||b.disabled)return false;b.click();return true})()`);
  try{
    await t.send('Page.navigate',{url:url+'?check#case-'+id});
    for(let i=0;i<200&&!(await js("!!window.__game?.state").catch(()=>0));i++)await sleep(150);
    while(queue.length){
      const one=queue.shift(),tag=size+'-'+one.name,log=[],bad=why=>{problems.push(tag+' '+why);log.push('!! '+why)};
      const state={phase:'play',tab:'verdict',cards:Object.keys(c.cards),items:Object.keys(c.items),hidden:progress.hidden,facts,filed:c.correct,verdict:Object.fromEntries(keys.map((k,i)=>[k,one.row[i]])),times:Object.fromEntries(c.heard.map(k=>[k,1]))};
      await js(`window.__game.load(${JSON.stringify(JSON.stringify(state))})`);await sleep(700);
      await press('judge');await sleep(500);await t.shot(`${out}/${tag}-0.png`);
      log.push(tag+' 問｜'+await js("document.querySelector('.reply')?.innerText.replace(/\\s+/g,' ')"));
      const hidden=await js(`[...document.querySelectorAll('[data-action=confirmJoke],[data-action=cancelJoke]')].filter(b=>{const r=b.getBoundingClientRect();return r.bottom>innerHeight||r.right>innerWidth||document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')!==b}).map(b=>b.innerText.trim()).join()`);
      if(hidden)bad('按鈕看不到 '+hidden);
      if(await press('confirmJoke')){
        let n=1,last='',mark;const start=Date.now();
        while(Date.now()-start<30000){
          const s=JSON.parse(await js("JSON.stringify({p:document.querySelector('main').className,cam:document.querySelector('canvas').dataset.camera??'',lines:document.querySelectorAll('main.acting .dialogue p').length,text:document.querySelector('main.acting .dialogue')?.innerText.replace(/\\s+/g,' ').slice(-40)??''})"));
          if(!/acting/.test(s.p))break;
          const line=s.cam+'｜'+s.text;
          if(line!==last){last=line;mark=Date.now()+450;log.push('   '+((Date.now()-start)/1000).toFixed(1)+'s '+line)}
          if(mark&&Date.now()>=mark){mark=0;await t.shot(`${out}/${tag}-${n++}.png`)} // 每一句拍一張，等動作做到一半
          await sleep(120);
        }
        await sleep(500);await t.shot(`${out}/${tag}-9.png`);
        const after=JSON.parse(await js("JSON.stringify({stuck:window.__game.state.stuck,tab:window.__game.state.tab,phase:window.__game.state.phase,width:document.documentElement.scrollWidth,reply:document.querySelector('.reply')?.innerText.replace(/\\s+/g,' ')})"));
        log.push('   回來｜'+after.reply);
        if(after.phase!=='play'||after.tab!=='verdict')bad('演完沒有回到判決頁');
        if(after.stuck)bad('不該算判錯');
        if(after.width>w)bad('橫向溢出');
      }else bad('沒有問「真的要這樣判？」');
      console.log(log.join('\n'));
    }
  }catch(e){problems.push('中斷 '+e.message)}
  problems.push(...t.consoleLog.filter(l=>/^\[(error|exception)\]/.test(l)));
  await t.close();
}
await Promise.all(Array.from({length:Math.min(list.length,SLOW?1:3)},worker));
python(['scripts/sheet.py',out]);
console.log(c.title,size,list.length+' 種笑話，有問題',problems.length,'個');
for(const problem of problems)console.log('!!',problem);
process.exit(problems.length||process.exitCode?1:0);
