import { useParams } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { api } from '@/lib/api'
import { formatCurrency, formatNumber, formatMs, daysUntilExhaustion, timeAgo } from '@/lib/utils'
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { useState } from 'react'
import { Plus, Ban, RotateCcw, Loader2 } from 'lucide-react'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded border px-3 py-2 text-xs font-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)' }}>
      <p className="mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {payload.map((p: any) => <p key={p.dataKey} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

export function ClientDetailPage() {
  const { id } = useParams({ from: '/billing/client/$id' })
  const qc = useQueryClient()
  const [topupAmount, setTopupAmount] = useState('50')

  const { data: client, isLoading: loadingClient } = useQuery({ queryKey: ['client', id], queryFn: () => api.getClient(id) })
  const { data: tools = [] }      = useQuery({ queryKey: ['client-tools', id],      queryFn: () => api.getClientTools(id),      enabled: !!client })
  const { data: series = [] }     = useQuery({ queryKey: ['client-series', id],     queryFn: () => api.getClientTimeSeries(id), enabled: !!client })
  const { data: balHistory = [] } = useQuery({ queryKey: ['client-bal-hist', id],   queryFn: () => api.getClientBalHist(id),    enabled: !!client })

  const topup = useMutation({
    mutationFn: () => api.topupClient(id, parseFloat(topupAmount)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['client', id] }); qc.invalidateQueries({ queryKey: ['client-bal-hist', id] }); qc.invalidateQueries({ queryKey: ['clients'] }) },
  })

  const revoke = useMutation({
    mutationFn: () => api.revokeClient(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['client', id] }); qc.invalidateQueries({ queryKey: ['clients'] }) },
  })

  const restore = useMutation({
    mutationFn: () => api.restoreClient(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['client', id] }); qc.invalidateQueries({ queryKey: ['clients'] }) },
  })

  if (loadingClient) return (
    <div className="flex items-center justify-center h-64 gap-2" style={{ color: 'var(--text-muted)' }}>
      <Loader2 size={16} className="animate-spin" /> Loading…
    </div>
  )
  if (!client) return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Client not found</div>

  const days = daysUntilExhaustion(client.balance, client.dailyBurn)
  const statusVariant = client.status === 'active' ? 'active' : client.status === 'revoked' ? 'revoked' : 'low'

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title={client.name} sub={client.key}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={statusVariant}>{client.status.toUpperCase()}</Badge>
            {client.status !== 'revoked'
              ? <button onClick={() => revoke.mutate()} disabled={revoke.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border disabled:opacity-40"
                  style={{ borderColor: 'var(--red)', color: 'var(--red)', background: 'var(--red-dim)' }}>
                  <Ban size={12} /> Revoke
                </button>
              : <button onClick={() => restore.mutate()} disabled={restore.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border disabled:opacity-40"
                  style={{ borderColor: 'var(--green)', color: 'var(--green)', background: 'var(--green-dim)' }}>
                  <RotateCcw size={12} /> Restore
                </button>
            }
          </div>
        }
      />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="Balance" value={formatCurrency(client.balance)} sub={`${formatCurrency(client.dailyBurn)}/day burn`}
          danger={client.balance < 5} warn={client.balance < 20 && client.balance >= 5} accent={client.balance >= 20} />
        <StatCard label="Runway" value={days === Infinity ? '∞' : `${days} days`} sub="at current burn rate"
          danger={days < 3} warn={days < 7 && days >= 3} />
        <StatCard label="Total Calls" value={formatNumber(client.totalCalls)} sub="all time" />
        <StatCard label="Last Active" value={timeAgo(new Date(client.lastActivity))} sub="most recent request" />
      </div>

      <div className="grid grid-cols-3 gap-5 px-8">
        <div className="col-span-2 rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Calls over time</h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="callGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#c8ff00" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#c8ff00" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="calls" name="calls" stroke="#c8ff00" strokeWidth={2} fill="url(#callGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 flex flex-col gap-4 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Top-up Balance</h3>
          <div className="flex flex-col gap-2">
            {['10', '25', '50', '100'].map(v => (
              <button key={v} onClick={() => setTopupAmount(v)}
                className="w-full py-2 rounded text-sm font-mono font-semibold border transition-all"
                style={topupAmount === v
                  ? { background: 'var(--accent)', color: '#000', borderColor: 'var(--accent)' }
                  : { background: 'transparent', color: 'var(--text-muted)', borderColor: 'var(--border)' }
                }>${v}</button>
            ))}
            <input value={topupAmount} onChange={e => setTopupAmount(e.target.value)}
              className="w-full px-3 py-2 rounded text-sm font-mono border outline-none"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--border-2)', color: 'var(--text)' }}
              placeholder="Custom amount" />
            <button onClick={() => topup.mutate()} disabled={topup.isPending || !topupAmount}
              className="flex items-center justify-center gap-2 w-full py-2 rounded text-sm font-bold disabled:opacity-40"
              style={{ background: 'var(--accent)', color: '#000' }}>
              <Plus size={14} /> {topup.isPending ? 'Processing…' : `Top-up $${topupAmount}`}
            </button>
            {topup.isSuccess && <p className="text-xs text-center" style={{ color: 'var(--green)' }}>Balance updated</p>}
          </div>
          <div className="pt-2 border-t text-xs font-mono" style={{ borderColor: 'var(--border)' }}>
            <p style={{ color: 'var(--text-dim)' }}>Projected exhaustion</p>
            <p className="font-semibold mt-0.5" style={{ color: days < 7 ? 'var(--red)' : 'var(--text)' }}>
              {days === Infinity ? 'No burn rate' : `in ~${days} days`}
            </p>
          </div>
        </div>

        <div className="col-span-2 rounded-lg border p-5 animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Cost over time</h3>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#4d9fff" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#4d9fff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="cost" name="cost ($)" stroke="#4d9fff" strokeWidth={2} fill="url(#costGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Balance history</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={balHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="balance" name="balance ($)" stroke="#ffb020" strokeWidth={2} dot={{ fill: '#ffb020', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-3 rounded-lg border animate-fade-in-5" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Per-tool breakdown</h3>
            <span className="text-xs font-mono" style={{ color: 'var(--text-dim)' }}>{tools.length} tools</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b" style={{ borderColor: 'var(--border)' }}>
                {['Tool', 'Backend', 'Classification', 'Calls', 'Cost', 'Avg Latency'].map(h => (
                  <th key={h} className="px-5 py-3 text-[10px] font-mono tracking-widest uppercase" style={{ color: 'var(--text-dim)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...tools].sort((a: any, b: any) => b.cost - a.cost).map((t: any, i: number) => (
                <tr key={t.tool} className="border-b last:border-0"
                    style={{ borderColor: 'var(--border)', background: i % 2 !== 0 ? 'var(--surface-2)' : 'transparent' }}>
                  <td className="px-5 py-3 font-mono font-semibold text-xs" style={{ color: 'var(--text)' }}>{t.tool}</td>
                  <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{t.backend}</td>
                  <td className="px-5 py-3">
                    <Badge variant={t.classification.toLowerCase() as 'read' | 'write' | 'destructive'}>{t.classification}</Badge>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text)' }}>{formatNumber(t.calls)}</td>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text)' }}>{formatCurrency(t.cost)}</td>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{formatMs(t.avgLatencyMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
