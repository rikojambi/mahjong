import type { ReactNode } from 'react'

interface TopBarProps {
  title: string
  subtitle?: string
  onBack?: () => void
  actions?: ReactNode
}

export function TopBar({ title, subtitle, onBack, actions }: TopBarProps) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {onBack && (
          <button type="button" className="btn btn-ghost min-w-11 px-3" onClick={onBack} aria-label="Kembali">
            ←
          </button>
        )}
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[var(--text)] sm:text-3xl">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--text-soft)]">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
