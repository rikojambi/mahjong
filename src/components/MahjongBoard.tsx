import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { isFreeTile } from '../game/engine/geometry'
import { getTileDefinition } from '../game/engine/tiles'
import type { Settings } from '../services/storage'
import type { Tile } from '../game/types'
import { TileFace } from './TileFace'

const BASE_TILE = { normal: [54, 70], besar: [64, 82], 'sangat-besar': [76, 96] } as const

interface MahjongBoardProps {
  tiles: readonly Tile[]
  selected: string | null
  hintPair: [string, string] | null
  settings: Settings
  keyboardEnabled?: boolean
  onTileClick: (uid: string) => void
}

export function MahjongBoard({ tiles, selected, hintPair, settings, keyboardEnabled = true, onTileClick }: MahjongBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const tileRefs = useRef(new Map<string, HTMLButtonElement>())
  const [scale, setScale] = useState(1)
  const [tileW, tileH] = BASE_TILE[settings.tileSize]

  const geometry = useMemo(() => {
    const active = tiles.filter((tile) => !tile.removed)
    const all = active.length > 0 ? active : tiles
    const minX = Math.min(...all.map((tile) => tile.x))
    const maxX = Math.max(...all.map((tile) => tile.x))
    const minY = Math.min(...all.map((tile) => tile.y))
    const maxY = Math.max(...all.map((tile) => tile.y))
    const maxZ = Math.max(0, ...all.map((tile) => tile.z))
    const width = ((maxX - minX) / 2 + 1) * tileW + maxZ * 4
    const height = ((maxY - minY) / 2 + 1) * tileH + maxZ * 7
    return { minX, minY, width, height }
  }, [tiles, tileW, tileH])

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const update = () => {
      const availableWidth = element.clientWidth - 16
      const availableHeight = Math.max(320, window.innerHeight * 0.62)
      const next = Math.min(1, availableWidth / geometry.width, availableHeight / geometry.height)
      setScale(Math.max(0.32, next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [geometry.width, geometry.height])

  const freeUids = useMemo(() => {
    const active = tiles.filter((tile) => !tile.removed)
    return active.filter((tile) => isFreeTile(tile, active)).map((tile) => tile.uid)
  }, [tiles])

  const handleKeyboard = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!keyboardEnabled || freeUids.length === 0) return
      const currentIndex = freeUids.findIndex((uid) => document.activeElement === tileRefs.current.get(uid))
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault()
        const next = freeUids[(currentIndex + 1 + freeUids.length) % freeUids.length]!
        tileRefs.current.get(next)?.focus()
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault()
        const previous = freeUids[(currentIndex - 1 + freeUids.length) % freeUids.length]!
        tileRefs.current.get(previous)?.focus()
      }
    },
    [freeUids, keyboardEnabled]
  )

  const hinted = new Set(hintPair ?? [])
  const active = tiles.filter((tile) => !tile.removed)

  return (
    <div
      ref={containerRef}
      className="w-full overflow-auto rounded-2xl border border-white/10 bg-black/20 p-2"
      onKeyDown={handleKeyboard}
      role="group"
      aria-label="Papan Mahjong. Gunakan tombol panah untuk berpindah antar ubin bebas."
    >
      <div
        className="relative mx-auto"
        style={{ width: geometry.width * scale, height: geometry.height * scale }}
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: geometry.width, height: geometry.height, transform: `scale(${scale})` }}
        >
          {tiles.map((tile) => {
            const free = !tile.removed && isFreeTile(tile, active)
            const stillFree = free
            const status = tile.removed ? 'removed' : selected === tile.uid ? 'selected' : !stillFree ? 'locked' : 'free'
            const definition = getTileDefinition(tile.typeId)
            const left = ((tile.x - geometry.minX) / 2) * tileW + tile.z * 4
            const top = ((tile.y - geometry.minY) / 2) * tileH - tile.z * 7 + tile.z * 1
            return (
              <button
                key={tile.uid}
                ref={(element) => {
                  if (element) tileRefs.current.set(tile.uid, element)
                  else tileRefs.current.delete(tile.uid)
                }}
                type="button"
                disabled={tile.removed}
                tabIndex={free ? 0 : -1}
                aria-label={`${definition.label}${stillFree ? ', bebas' : ', terkunci'}${selected === tile.uid ? ', dipilih' : ''}`}
                aria-pressed={selected === tile.uid}
                data-uid={tile.uid}
                data-tile-status={status}
                data-tile-theme={settings.tileTheme}
                onClick={() => onTileClick(tile.uid)}
                className={`tile-3d absolute flex items-center justify-center rounded-[7px] border transition-all duration-150
                  ${status === 'removed' ? 'pointer-events-none animate-tile-pop' : ''}
                  ${status === 'locked' ? 'tile-locked' : ''}
                  ${status === 'selected' ? 'tile-selected z-[900]' : ''}
                  ${hinted.has(tile.uid) && !tile.removed ? 'tile-hinted z-[800]' : ''}
                  ${!tile.removed && stillFree ? 'hover:-translate-y-1 hover:brightness-110' : ''}`}
                style={{ left, top, width: tileW, height: tileH, zIndex: 100 + tile.z * 100 + tile.y * 3 + tile.x }}
              >
                <TileFace typeId={tile.typeId} className="h-[88%] w-[88%]" />
                {settings.colorblind && status === 'selected' && (
                  <span className="absolute -right-1 -top-2 rounded-full bg-yellow-400 px-1 text-[9px] font-black text-black">
                    ✓
                  </span>
                )}
                {settings.colorblind && status === 'locked' && (
                  <span className="absolute bottom-0 right-0 text-[10px] font-black text-red-900">×</span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
