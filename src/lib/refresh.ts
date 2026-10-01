type Unsub = () => void
let subs: Array<() => void> = []

export function subscribeRefresh(fn: () => void): Unsub {
  subs.push(fn)
  return () => { subs = subs.filter(s => s !== fn) }
}

export function triggerRefresh() {
  subs.forEach(s => { try { s() } catch { /* listener error ignored */ } })
}
