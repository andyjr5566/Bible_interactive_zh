// 每個人、每隻牲畜、每樣東西轉一圈（0、45、90…315 度），看側面和背後有沒有浮起來、破洞、穿過去。
// node scripts/turn.mjs <輸出資料夾> <網址> <案子id>    最後拼成 總覽.jpg，一排是同一個
const { launch, sleep } = await import('../../../../tools/browser.mjs').catch(() => import('../../../../../../tools/browser.mjs'));
import { mkdirSync } from 'node:fs';
import { python } from './python.mjs';
const [out,url,id]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const W=820,H=900,per=Math.min(W,700)/2.8,t=await launch({width:W,height:H,gpu:true}),js=x=>t.evaluate(x);
try{
  await t.send('Page.navigate',{url:url+'?check#case-'+id});
  for(let i=0;i<80&&!(await js("!!window.__game&&!!document.querySelector('[data-action=begin]')").catch(()=>0));i++)await sleep(150);
  await sleep(900);await js("document.querySelector('main [data-action=begin]').click()");
  for(let i=0;i<90;i++){await js("document.querySelector('main.play .dialogue')?.click()");await sleep(150);if(await js("!!document.querySelector('#names [data-action=target]')"))break}
  await sleep(700);
  const who=await js("[...document.querySelectorAll('#names [data-action=target]')].map(e=>[e.dataset.id,e.textContent.trim()])");
  console.log(id,JSON.stringify(who));
  await js("(()=>{const s=document.createElement('style');s.textContent='header,main,#names,#guide,aside{opacity:0!important}';document.head.append(s)})()");
  for(const [k,name] of who){
    await js(`window.__game.stage.focus(null)`);await sleep(150);await js(`window.__game.stage.focus(${JSON.stringify(k)})`);await sleep(900);
    for(let a=0;a<8;a++){await t.shot(`${out}/${id}-${name}-${a}.png`);await js(`window.__game.stage.orbit(${Math.PI/4*per},0)`);await sleep(260)}
  }
  console.log('錯誤',t.consoleLog.filter(l=>/^\[(error|exception)\]/.test(l)).slice(0,3));
}catch(e){console.log('中斷',e.message)}finally{await t.close()}
python(['scripts/sheet.py',out]);
