import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { api } from '@/lib/api'
import { timeAgo } from '@/lib/utils'
import { PieChart, Pie, Tooltip, ResponsiveContainer } from 'recharts'
import { ShieldAlert, ShieldOff, ScanLine, Download, Loader2 } from 'lucide-react'

const PIE_COLORS: Record<string, string> = { DESTRUCTIVE: '#ff4545', WRITE: '#ffb020', READ: '#4d9fff' }

const typeVariant: Record<string, 'blocked' | 'auth' | 'arg'> = { blocked: 'blocked', auth_failure: 'auth', arg_scan: 'arg' }
const typeLabel:   Record<string, string> = { blocked: 'BLOCKED', auth_failure: 'AUTH FAIL', arg_scan: 'ARG SCAN' }
const typeIcon:    Record<string, any>    = { blocked: ShieldOff, auth_failure: ShieldAlert, arg_scan: ScanLine }

function EventRow({ event }: { event: any }) {
  const [open, setOpen] = useState(false)
  const Icon = typeIcon[event.type] ?? ShieldAlert

  return (
    <div className="border-b cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => setOpen(o => !o)}>
      <div className="flex items-start gap-4 px-5 py-3 hover:bg-[var(--surface-2)] transition-colors">
        <div className="mt-0.5 shrink-0"
             style={{ color: event.type === 'blocked' ? 'var(--red)' : event.type === 'auth_failure' ? 'var(--amber)' : 'var(--text-muted)' }}>
          <Icon size={15} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={typeVariant[event.type]}>{typeLabel[event.type]}</Badge>
            <Badge variant={event.classification.toLowerCase() as any}>{event.classification}</Badge>
            <span className="font-mono font-semibold text-xs" style={{ color: 'var(--text)' }}>{event.tool}</span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>· {event.clientName}</span>
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>{event.reason}</p>
          {open && event.args && (
            <pre className="mt-2 p-3 rounded text-xs overflow-x-auto animate-slide-in"
                 style={{ background: 'var(--surface-2)', color: 'var(--red)', fontFamily: 'var(--font-mono)', border: '1px solid var(--red-dim)' }}>
              {JSON.stringify(JSON.parse(event.args), null, 2)}
            </pre>
          )}
        </div>
        <span className="text-[11px] font-mono shrink-0" style={{ color: 'var(--text-dim)' }}>{timeAgo(new Date(event.timestamp))}</span>
      </div>
    </div>
  )
}

export function ThreatFeedPage() {
  const [filter, setFilter] = useState<'all' | string>('all')

  const { data, isLoading } = useQuery({
    queryKey: ['security-events', filter],
    queryFn: () => api.getSecurityEvents(filter !== 'all' ? { type: filter } : undefined),
    refetchInterval: 15_000,
  })

  const events = data?.events ?? []
  const total  = data?.total ?? 0

  const blocked   = events.filter((e: any) => e.type === 'blocked').length
  const authFails = events.filter((e: any) => e.type === 'auth_failure').length
  const argScans  = events.filter((e: any) => e.type === 'arg_scan').length

  const classCounts: Record<string, number> = {}
  for (const e of events) classCounts[e.classification] = (classCounts[e.classification] ?? 0) + 1
  const pieData = Object.entries(classCounts).map(([name, value]) => ({ name, value }))

  const exportCSV = async () => {
    const res = await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:4000'}/security/events/export`, {
      headers: { 'x-admin-key': import.meta.env.VITE_ADMIN_KEY ?? 'tollgate-admin-secret' },
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'tollgate-security-events.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title="Threat Feed" sub="Blocked calls, auth failures, and argument scan alerts"
        actions={
          <button onClick={exportCSV} className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-bold border transition-opacity hover:opacity-70"
            style={{ borderColor: 'var(--border-2)', color: 'var(--text-muted)', background: 'var(--surface)' }}>
            <Download size={12} /> Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="Total Events" value={total} sub="matching filter" danger={total > 0} />
        <StatCard label="Blocked"      value={blocked}   sub="tool blocked entirely" danger />
        <StatCard label="Auth Failures" value={authFails} sub="invalid / revoked keys" warn />
        <StatCard label="Arg Scans"    value={argScans}  sub="dangerous args detected" />
      </div>

      <div className="grid grid-cols-3 gap-5 px-8 mb-5">
        <div className="rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--text)' }}>By classification</h3>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} innerRadius={30}
                fill="#4d9fff"
                stroke="none">
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)', borderRadius: 6, fontSize: 11, fontFamily: 'var(--font-mono)' }} itemStyle={{ color: 'var(--text)' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-col gap-1 mt-2">
            {pieData.map(d => (
              <div key={d.name} className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: PIE_COLORS[d.name] ?? '#6b6b80' }} />
                  <span style={{ color: 'var(--text-muted)' }}>{d.name}</span>
                </div>
                <span style={{ color: 'var(--text)' }}>{d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-2 rounded-lg border overflow-hidden animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex border-b" style={{ borderColor: 'var(--border)' }}>
            {(['all', 'blocked', 'auth_failure', 'arg_scan'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className="px-4 py-2.5 text-xs font-mono border-r transition-colors"
                style={{ borderColor: 'var(--border)', background: filter === f ? 'var(--surface-2)' : 'transparent', color: filter === f ? 'var(--accent)' : 'var(--text-muted)' }}>
                {f === 'all' ? 'ALL' : f === 'auth_failure' ? 'AUTH' : f === 'arg_scan' ? 'ARGS' : f.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 340 }}>
            {isLoading
              ? <div className="flex items-center justify-center py-8 gap-2" style={{ color: 'var(--text-dim)' }}><Loader2 size={14} className="animate-spin" /> Loading…</div>
              : events.length === 0
              ? <p className="p-6 text-sm text-center" style={{ color: 'var(--text-dim)' }}>No events</p>
              : events.map((e: any) => <EventRow key={e.id} event={e} />)
            }
          </div>
        </div>
      </div>
    </div>
  )
}
