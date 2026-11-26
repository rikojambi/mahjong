import { useEffect, useState } from 'react'

/** Menghasilkan "tick" tiap detik untuk timer tampilan. */
export function useSecondTick(active = true): number {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setTick((value) => value + 1), 1000)
    return () => window.clearInterval(id)
  }, [active])
  return tick
}
