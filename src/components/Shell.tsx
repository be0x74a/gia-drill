import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface ShellProps {
  children: ReactNode
  right?: ReactNode
}

export default function Shell({ children, right }: ShellProps) {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="border-b border-neutral-800/80">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-neutral-100 hover:text-indigo-400 transition-colors"
          >
            GIA Drill
          </Link>
          {right ? <div className="flex items-center gap-2">{right}</div> : null}
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-8">{children}</main>
    </div>
  )
}
