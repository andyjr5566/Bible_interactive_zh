import type { Stage } from '../scene/contract'

export function enableDrag(canvas: HTMLCanvasElement, stage: Stage) {
  if (!stage.orbit) return
  canvas.style.touchAction = 'none'
  canvas.style.cursor = 'grab'
  const pointers = new Map<number, PointerEvent>()
  let dragging = false
  let suppressClick = false
  let velocityX = 0, velocityY = 0, coast = 0

  function gap() {
    const [a,b] = pointers.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return
    cancelAnimationFrame(coast)
    velocityX = velocityY = 0
    if (!pointers.size) suppressClick = false
    pointers.set(event.pointerId,event)
    canvas.setPointerCapture(event.pointerId)
    if (pointers.size === 2) {
      dragging = suppressClick = true
      canvas.style.cursor = 'grabbing'
    }
  })
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    const dx = event.clientX-previous.clientX
    const dy = event.clientY-previous.clientY
    if (!dragging && Math.hypot(dx,dy) <= (event.pointerType === 'touch' ? 10 : 6)) return
    dragging = suppressClick = true
    canvas.style.cursor = 'grabbing'
    const before = pointers.size === 2 ? gap() : 0
    pointers.set(event.pointerId,event)
    if (pointers.size === 2) {
      const after = gap()
      if (before && after) stage.zoom?.(after/before)
      return
    }
    stage.orbit!(dx,dy)
    const dt = Math.max(12,event.timeStamp-previous.timeStamp)
    velocityX = dx/dt
    velocityY = dy/dt
  })
  function finish(event: PointerEvent) {
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    pointers.delete(event.pointerId)
    if (pointers.size) return
    if (dragging) canvas.dispatchEvent(new Event('orbit'))
    dragging = false
    canvas.style.cursor = 'grab'
    if (event.type !== 'pointerup' || event.timeStamp-previous.timeStamp > 80) return
    const start = performance.now()
    let expected = stage.turned?.()
    const speed = Math.hypot(velocityX,velocityY)
    const duration = Math.min(220,60/Math.max(.1,speed))
    let last = 0
    function slide(now: number) {
      if (stage.turned?.() !== expected) return
      const progress = Math.min(1,Math.max(0,(now-start)/duration))
      const travel = 1-(1-progress)**2
      const dt = (travel-last)*duration/2
      stage.orbit!(velocityX*dt,velocityY*dt)
      expected = stage.turned?.()
      last = travel
      if (progress < 1) coast = requestAnimationFrame(slide)
    }
    if (speed > .05) coast = requestAnimationFrame(slide)
  }
  canvas.addEventListener('pointerup',finish)
  canvas.addEventListener('pointercancel',finish)
  canvas.addEventListener('lostpointercapture',finish)
  canvas.addEventListener('click',event => {
    if (!suppressClick) return
    suppressClick = false
    event.stopImmediatePropagation()
    event.preventDefault()
  },true)
  canvas.addEventListener('wheel',event => {
    event.preventDefault()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1
    stage.zoom?.(Math.exp(-event.deltaY*unit*.002))
  },{passive:false})
  document.addEventListener('keydown',event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (document.activeElement?.closest('button,input,textarea,select,dialog,[role="dialog"],.dialogue,[contenteditable]')) return
    event.preventDefault()
    canvas.dispatchEvent(new Event('orbit'))
    stage.orbit!(event.key === 'ArrowLeft' ? -40 : 40,0)
  })
}
