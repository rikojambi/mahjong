import type { ReactNode } from 'react'

interface ModalProps {
  open: boolean
  title: string
  children: ReactNode
  actions?: ReactNode
  onClose?: () => void
}

export function Modal({ open, title, children, actions, onClose }: ModalProps) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      <div className="panel w-full max-w-md animate-fade-up p-6">
        <h2 className="mb-3 text-xl font-extrabold text-[var(--text)]">{title}</h2>
        <div className="text-sm leading-relaxed text-[var(--text-soft)]">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {actions}
          {onClose && (
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
