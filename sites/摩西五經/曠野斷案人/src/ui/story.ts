import { button } from './pages'

export function storyPaper(lines:string[],count:number,action='begin',label='開始審',extra='') {
  return '<div class="skin-hide story-paper" aria-live="polite">'+
    lines.map((line,i)=>'<p '+(i<count?'':'class="waiting"')+'>'+line+'</p>').join('')+
    extra+button(action,label)+'</div>'
}

export async function tellStory(count:number,length:number,reveal:(n:number)=>void,wait:(ms:number)=>Promise<unknown>,current:()=>boolean) {
  if (!count) await wait(650)
  while (current() && count<length) {
    reveal(++count)
    await wait(2300)
  }
}
