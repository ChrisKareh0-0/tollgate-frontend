import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  accent?: boolean
  warn?: boolean
  danger?: boolean
  className?: string
}

export function StatCard({ label, value, sub, accent, warn, danger, className }: StatCardProps) {
  return (
    <div className={cn(
      'rounded-lg border p-4 flex flex-col gap-1',
      'bg-[var(--surface)] border-[var(--border)]',
      accent && 'border-[var(--accent)]/30',
      warn   && 'border-[var(--amber)]/30',
      danger && 'border-[var(--red)]/30',
      className
    )}>
      <span className="text-xs font-mono text-[var(--text-muted)] tracking-widest uppercase">{label}</span>
      <span className={cn(
        'text-2xl font-bold tracking-tight',
        accent && 'text-[var(--accent)]',
        warn   && 'text-[var(--amber)]',
        danger && 'text-[var(--red)]',
        !accent && !warn && !danger && 'text-[var(--text)]'
      )}>{value}</span>
      {sub && <span className="text-xs text-[var(--text-muted)]">{sub}</span>}
    </div>
  )
}
