import { cn } from '@/lib/utils'

type Variant = 'active' | 'revoked' | 'low' | 'destructive' | 'write' | 'read' | 'blocked' | 'auth' | 'arg'

const styles: Record<Variant, string> = {
  active:      'bg-[var(--green-dim)] text-[var(--green)] border-[var(--green)]/20',
  revoked:     'bg-[var(--red-dim)] text-[var(--red)] border-[var(--red)]/20',
  low:         'bg-[var(--amber-dim)] text-[var(--amber)] border-[var(--amber)]/20',
  destructive: 'bg-[var(--red-dim)] text-[var(--red)] border-[var(--red)]/20',
  write:       'bg-[var(--amber-dim)] text-[var(--amber)] border-[var(--amber)]/20',
  read:        'bg-[var(--blue-dim)] text-[var(--blue)] border-[var(--blue)]/20',
  blocked:     'bg-[var(--red-dim)] text-[var(--red)] border-[var(--red)]/20',
  auth:        'bg-[var(--amber-dim)] text-[var(--amber)] border-[var(--amber)]/20',
  arg:         'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border-2)]',
}

export function Badge({ variant, children }: { variant: Variant; children: React.ReactNode }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-medium border tracking-wide',
      styles[variant]
    )}>
      {children}
    </span>
  )
}
