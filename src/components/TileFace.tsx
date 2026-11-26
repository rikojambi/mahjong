import { getTileDefinition } from '../game/engine/tiles'
import type { TileGroup } from '../game/types'

interface TileFaceProps {
  typeId: string
  className?: string
}

const CHINESE_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九']

function BambooFace({ value }: { value: number }) {
  const columns = value <= 3 ? value : value <= 6 ? 3 : 3
  const rows = Math.ceil(value / columns)
  const stalks = Array.from({ length: value }, (_, index) => index)
  const gapX = columns === 1 ? 0 : 16
  const gapY = rows === 1 ? 0 : 20
  const startX = 30 - ((columns - 1) * gapX) / 2
  const startY = 38 - ((rows - 1) * gapY) / 2
  return (
    <g>
      {stalks.map((index) => {
        const col = index % columns
        const row = Math.floor(index / columns)
        const x = startX + col * gapX
        const y = startY + row * gapY
        const color = index === 0 && value === 1 ? '#c2410c' : '#15803d'
        return (
          <g key={index}>
            <rect x={x - 3} y={y - 11} width="6" height="22" rx="3" fill={color} />
            <rect x={x - 3} y={y - 5} width="6" height="2" fill="#f8fafc" opacity="0.65" />
            <rect x={x - 3} y={y + 2} width="6" height="2" fill="#f8fafc" opacity="0.65" />
            <circle cx={x} cy={y - 12} r="2.6" fill={color} />
          </g>
        )
      })}
    </g>
  )
}

function DotsFace({ value }: { value: number }) {
  const layouts: Record<number, Array<[number, number]>> = {
    1: [[30, 38]],
    2: [[30, 22], [30, 54]],
    3: [[18, 20], [30, 38], [42, 56]],
    4: [[18, 22], [42, 22], [18, 54], [42, 54]],
    5: [[18, 20], [42, 20], [30, 38], [18, 56], [42, 56]],
    6: [[18, 18], [42, 18], [18, 38], [42, 38], [18, 58], [42, 58]],
    7: [[18, 16], [42, 16], [30, 27], [18, 40], [42, 40], [18, 58], [42, 58]],
    8: [[18, 16], [42, 16], [18, 31], [42, 31], [18, 46], [42, 46], [18, 61], [42, 61]],
    9: [[16, 16], [30, 16], [44, 16], [16, 38], [30, 38], [44, 38], [16, 60], [30, 60], [44, 60]]
  }
  const dots = layouts[value] ?? layouts[1]!
  return (
    <g>
      {dots.map(([x, y], index) => (
        <g key={index}>
          <circle cx={x} cy={y} r="6.5" fill={index % 3 === 1 ? '#1d4ed8' : '#0e7490'} />
          <circle cx={x} cy={y} r="3" fill="#e0f2fe" />
          <circle cx={x - 1.5} cy={y - 1.5} r="1" fill="#ffffff" />
        </g>
      ))}
    </g>
  )
}

function CharactersFace({ value }: { value: number }) {
  const numeral = CHINESE_NUMBERS[value - 1] ?? '一'
  const color = value === 1 ? '#b91c1c' : '#1f2937'
  return (
    <g>
      <text x="30" y="50" textAnchor="middle" fontSize="34" fontWeight="900" fill={color}>
        {numeral}
      </text>
      <text x="30" y="65" textAnchor="middle" fontSize="13" fontWeight="800" fill="#334155">
        萬
      </text>
    </g>
  )
}

function WindsFace({ value }: { value: number }) {
  const labels = ['T', 'S', 'B', 'U']
  const colors = ['#0f766e', '#1d4ed8', '#b91c1c', '#4338ca']
  const label = labels[value - 1] ?? 'T'
  return (
    <g>
      <path d="M30 16 L39 42 L30 37 L21 42 Z" fill={colors[value - 1] ?? '#0f766e'} opacity="0.9" />
      <text x="30" y="62" textAnchor="middle" fontSize="28" fontWeight="900" fill="#0f172a">
        {label}
      </text>
      <text x="30" y="72" textAnchor="middle" fontSize="8" fill="#475569">
        {['TIMUR', 'SELATAN', 'BARAT', 'UTARA'][value - 1] ?? ''}
      </text>
    </g>
  )
}

function DragonsFace({ value }: { value: number }) {
  const colors = ['#dc2626', '#15803d', '#1e3a8a']
  const labels = ['MERAH', 'HIJAU', 'PUTIH']
  const glyphs = ['中', '發', '白']
  return (
    <g>
      <rect x="15" y="19" width="30" height="28" rx="6" fill={colors[value - 1] ?? '#dc2626'} opacity="0.16" />
      <text x="30" y="44" textAnchor="middle" fontSize="30" fontWeight="900" fill={colors[value - 1] ?? '#dc2626'}>
        {glyphs[value - 1] ?? '中'}
      </text>
      <text x="30" y="63" textAnchor="middle" fontSize="9" fontWeight="800" fill="#334155">
        NAGA {labels[value - 1] ?? ''}
      </text>
    </g>
  )
}

function FlowersFace({ value }: { value: number }) {
  const colors = ['#e11d48', '#a21caf', '#f59e0b', '#db2777']
  const petals = Array.from({ length: 6 }, (_, index) => index)
  const color = colors[value - 1] ?? '#e11d48'
  return (
    <g>
      {petals.map((index) => {
        const angle = (index * Math.PI) / 3
        const x = 30 + Math.cos(angle) * 11
        const y = 38 + Math.sin(angle) * 11
        return <ellipse key={index} cx={x} cy={y} rx="7" ry="5" fill={color} transform={`rotate(${(angle * 180) / Math.PI} ${x} ${y})`} />
      })}
      <circle cx="30" cy="38" r="6" fill="#fde68a" stroke="#b45309" strokeWidth="1.5" />
      <path d="M30 48 L30 62 M30 56 L22 52 M30 56 L38 52" stroke="#15803d" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  )
}

function SeasonsFace({ value }: { value: number }) {
  if (value === 4) {
    return (
      <g stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round">
        <path d="M30 18 V58 M16 38 H44 M20 28 L40 48 M40 28 L20 48" />
        <path d="M26 22 L30 18 L34 22 M26 54 L30 58 L34 54" />
      </g>
    )
  }
  if (value === 3) {
    return (
      <g>
        <path d="M18 28 Q30 16 42 28 Q36 52 30 58 Q24 52 18 28Z" fill="#ea580c" />
        <path d="M30 58 V64" stroke="#7c2d12" strokeWidth="3" />
      </g>
    )
  }
  if (value === 2) {
    return (
      <g>
        <circle cx="30" cy="38" r="12" fill="#f59e0b" />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index * Math.PI) / 4
          return (
            <line
              key={index}
              x1={30 + Math.cos(angle) * 15}
              y1={38 + Math.sin(angle) * 15}
              x2={30 + Math.cos(angle) * 21}
              y2={38 + Math.sin(angle) * 21}
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )
        })}
      </g>
    )
  }
  return (
    <g>
      <path d="M16 50 Q22 24 44 24 Q40 48 16 50Z" fill="#22c55e" />
      <path d="M16 50 Q30 42 44 24" stroke="#14532d" strokeWidth="1.6" fill="none" />
      <circle cx="30" cy="38" r="3" fill="#fef08a" />
    </g>
  )
}

const FACE_RENDERERS: Record<TileGroup, (props: { value: number }) => React.ReactElement> = {
  bamboo: BambooFace,
  dots: DotsFace,
  characters: CharactersFace,
  winds: WindsFace,
  dragons: DragonsFace,
  flowers: FlowersFace,
  seasons: SeasonsFace
}

export function TileFace({ typeId, className = '' }: TileFaceProps) {
  const definition = getTileDefinition(typeId)
  const Face = FACE_RENDERERS[definition.group]
  return (
    <svg viewBox="0 0 60 76" className={className} role="img" aria-label={definition.label}>
      <rect x="3" y="3" width="54" height="70" rx="7" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
      <Face value={definition.value} />
    </svg>
  )
}
