import { useCallback, useEffect, useState } from 'react'

function currentRoute(): string {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return hash || 'home'
}

export function useHashRoute() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const onChange = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: string) => {
    const target = `#/${next.replace(/^#?\/?/, '')}`
    if (window.location.hash === target) setRoute(currentRoute())
    else window.location.hash = target
  }, [])

  return { route, navigate }
}
