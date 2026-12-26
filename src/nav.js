// Plain addresses (/admin, /order/...) without reloading the page.
import { useEffect, useState } from 'react'

export const go = (path, { replace = false } = {}) => {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

const clean = () => window.location.pathname.replace(/\/+$/, '') || '/'

export function usePath() {
  const [path, setPath] = useState(clean)
  useEffect(() => {
    const move = () => setPath(clean())
    const click = (e) => {
      const a = e.target.closest?.('a[href^="/"]')
      if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      go(a.getAttribute('href'))
    }
    window.addEventListener('popstate', move)
    document.addEventListener('click', click)
    return () => { window.removeEventListener('popstate', move); document.removeEventListener('click', click) }
  }, [])
  return path
}
