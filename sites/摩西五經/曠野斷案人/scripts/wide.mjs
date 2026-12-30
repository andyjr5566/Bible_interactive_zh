// 全景和觀眾：拍開場、全景、選第一個人、看觀眾。 node scripts/wide.mjs <輸出資料夾> <網址> <案子id> <尺寸>
const { launch, sleep } = await import('../../../../tools/browser.mjs').catch(() => import('../../../../../../tools/browser.mjs'));
import { mkdirSync } from 'node:fs';
const [out,url,id,size]=process.argv.slice(2),[W,H]=size.split('x').map(Number);
mkdirSync(out,{recursive:true});
const t=await launch({width:W,height:H,mobile:W<=844,gpu:true}),js=x=>t.evaluate(x);
try{
  await t.send('Page.navigate',{url:url+'?check#case-'+id});
  for(let i=0;i<80&&!(await js("!!window.__game&&!!document.querySelector('[data-action=begin]')").catch(()=>0));i++)await sleep(150);
  await sleep(1200);await t.shot(`${out}/${id}-${size}-0開場.png`);await js("document.querySelector('main [data-action=begin]').click()");
  for(let i=0;i<90;i++){await js("document.querySelector('main.play .dialogue')?.click()");await sleep(150);if(await js("!!document.querySelector('#names [data-action=target]')"))break}
  await js("window.__game.stage.focus(null)");await sleep(2200);await t.shot(`${out}/${id}-${size}-1全景.png`);
  await js("document.querySelector('#names [data-action=target]').click()");await sleep(2200);await t.shot(`${out}/${id}-${size}-2選人.png`);
  await js("window.__game.stage.focus('crowd')");await sleep(1500);await t.shot(`${out}/${id}-${size}-3觀眾.png`);
}catch(e){console.log('中斷',e.message)}finally{console.log(id,size,'錯誤',t.consoleLog.filter(l=>/^\[(error|exception)\]/.test(l)).slice(0,3));await t.close()}
