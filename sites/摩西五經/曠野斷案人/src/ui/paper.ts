import { button } from './pages'

export function scroll(content:string,actions='') {
  return `<div class="skin-scroll result-scroll"><div class="result-axis result-axis-top" aria-hidden="true"></div><div class="result-content">${content}</div>${actions?`<div class="result-actions">${actions}</div>`:''}<div class="result-axis result-axis-bottom" aria-hidden="true"></div></div>`
}
// 蓋在中間的紙卷；按紙外面、按 Esc、按下面那顆都會收起來
export function openPaper(content:string,signal:AbortSignal,closeLabel='收起') {
  const paper = document.createElement('dialog')
  paper.className = 'paper'
  paper.innerHTML = scroll(content,button('closePaper',closeLabel,'',true))
  document.body.append(paper)
  const remove = ()=>{
    signal.removeEventListener('abort',remove)
    paper.remove()
  }
  paper.addEventListener('close',remove,{once:true})
  signal.addEventListener('abort',remove,{once:true})
  paper.addEventListener('click',event=>{ if (event.target===paper) paper.close() })
  paper.tabIndex = -1
  paper.showModal()
  paper.focus() // 不然一打開，收起按鈕就套著一個黑框
  paper.querySelector('.result-content')!.scrollTop = 0
  return paper
}
export function closePaper() {
  document.querySelector<HTMLDialogElement>('dialog.paper')?.close()
}
