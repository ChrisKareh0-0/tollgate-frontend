import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { StatCard } from '@/components/ui/StatCard'
import { api } from '@/lib/api'
import { formatMs } from '@/lib/utils'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'

type ChartPayload = {
  color?: string
  dataKey?: string | number
  name?: string | number
  value?: string | number
}

type ChartTooltipProps = {
  active?: boolean
  payload?: ChartPayload[]
  label?: string | number
}

type LatencyPoint = {
  time: string
  p50: number
  p95: number
  p99: number
}

type ToolLatency = {
  tool: string
  avg: number
}

type LatencyData = {
  p50?: number
  p95?: number
  p99?: number
  slowestTool?: string
  slowestToolAvgMs?: number
  timeSeries?: LatencyPoint[]
  toolAvgLatencies?: ToolLatency[]
}

const zeroLatencySeries: LatencyPoint[] = [{ time: '0', p50: 0, p95: 0, p99: 0 }]
const zeroToolLatencies: ToolLatency[] = [{ tool: '0', avg: 0 }]

function normalizeLatency(data: LatencyData | undefined) {
  return {
    p50: data?.p50 ?? 0,
    p95: data?.p95 ?? 0,
    p99: data?.p99 ?? 0,
    slowestTool: data?.slowestTool ?? '0',
    slowestToolAvgMs: data?.slowestToolAvgMs ?? 0,
    timeSeries: data?.timeSeries?.length ? data.timeSeries : zeroLatencySeries,
    toolAvgLatencies: data?.toolAvgLatencies?.length ? data.toolAvgLatencies : zeroToolLatencies,
  }
}

const CustomTooltip = ({ active, payload, label }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded border px-3 py-2 text-xs font-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)' }}>
      <p className="mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {payload.map(p => <p key={String(p.dataKey ?? p.name)} style={{ color: p.color }}>{p.name}: {p.value}ms</p>)}
    </div>
  )
}

export function LatencyPage() {
  const query = useQuery<LatencyData>({
    queryKey: ['latency'],
    queryFn: async () => (await api.getLatency()) as LatencyData,
    retry: false,
    refetchInterval: 60_000,
  })
  const data = normalizeLatency(query.data)

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title="Latency" sub="Request duration histograms and percentiles" />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="p50 Latency" value={formatMs(data.p50)} sub="median response" accent />
        <StatCard label="p95 Latency" value={formatMs(data.p95)} sub="95th percentile" />
        <StatCard label="p99 Latency" value={formatMs(data.p99)} sub="99th percentile" warn />
        <StatCard label="Slowest Tool" value={data.slowestTool} sub={formatMs(data.slowestToolAvgMs)} danger />
      </div>

      <div className="grid grid-cols-2 gap-5 px-8">
        <div className="col-span-2 rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Latency percentiles — last 14 days (prod-backend-svc)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis unit="ms" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }} />
              <Line type="monotone" dataKey="p50" name="p50" stroke="#00e87a" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="p95" name="p95" stroke="#ffb020" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="p99" name="p99" stroke="#ff4545" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Avg latency by tool</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.toolAvgLatencies} layout="vertical">
              <defs>
                <linearGradient id="barLatencyH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4d9fff" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#4d9fff" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" unit="ms" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis dataKey="tool" type="category" width={100} tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="avg" name="avg ms" fill="url(#barLatencyH)" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Slowest tools ranking</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b" style={{ borderColor: 'var(--border)' }}>
                {['#', 'Tool', 'Avg Latency'].map(h => (
                  <th key={h} className="px-5 py-3 text-[10px] font-mono tracking-widest uppercase" style={{ color: 'var(--text-dim)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.toolAvgLatencies.map((t, i) => (
                <tr key={t.tool} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-dim)' }}>{i + 1}</td>
                  <td className="px-5 py-3 font-mono font-semibold text-xs" style={{ color: 'var(--text)' }}>{t.tool}</td>
                  <td className="px-5 py-3 font-mono text-xs"
                      style={{ color: t.avg > 300 ? 'var(--red)' : t.avg > 100 ? 'var(--amber)' : 'var(--green)' }}>
                    {formatMs(t.avg)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
