import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { StatCard } from '@/components/ui/StatCard'
import { api } from '@/lib/api'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts'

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

type AnalyticsTool = {
  tool: string
  calls?: number
  cost?: number
}

type ClientBreakdown = {
  name: string
  calls: number
  cost: number
}

type AnalyticsPoint = {
  time: string
  calls: number
  cost: number
}

type AnalyticsData = {
  totalCalls?: number
  totalCost?: number
  topTool?: string
  topToolCalls?: number
  avgCostPerCall?: string | number
  topTools?: AnalyticsTool[]
  timeSeries?: AnalyticsPoint[]
  clientBreakdown?: ClientBreakdown[]
}

const zeroTimeSeries: AnalyticsPoint[] = [{ time: '0', calls: 0, cost: 0 }]
const zeroTopTools: AnalyticsTool[] = [{ tool: '0', calls: 0, cost: 0 }]
const zeroClientBreakdown: ClientBreakdown[] = [{ name: '0', calls: 0, cost: 0 }]

function normalizeAnalytics(data: AnalyticsData | undefined) {
  return {
    totalCalls: data?.totalCalls ?? 0,
    totalCost: data?.totalCost ?? 0,
    topTool: data?.topTool ?? '0',
    topToolCalls: data?.topToolCalls ?? 0,
    avgCostPerCall: data?.avgCostPerCall ?? 0,
    topTools: data?.topTools?.length ? data.topTools : zeroTopTools,
    timeSeries: data?.timeSeries?.length ? data.timeSeries : zeroTimeSeries,
    clientBreakdown: data?.clientBreakdown?.length ? data.clientBreakdown : zeroClientBreakdown,
  }
}

const CustomTooltip = ({ active, payload, label }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded border px-3 py-2 text-xs font-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--border-2)' }}>
      <p className="mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {payload.map(p => <p key={String(p.dataKey ?? p.name)} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

export function AnalyticsPage() {
  const query = useQuery<AnalyticsData>({ queryKey: ['analytics'], queryFn: async () => (await api.getAnalytics()) as AnalyticsData, retry: false, refetchInterval: 60_000 })
  const data = normalizeAnalytics(query.data)

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title="Analytics" sub="Aggregate usage across all clients" />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="Total Calls" value={formatNumber(data.totalCalls)} sub="all clients · all time" accent />
        <StatCard label="Total Cost" value={formatCurrency(data.totalCost)} sub="revenue generated" />
        <StatCard label="Top Tool" value={data.topTool} sub={`${formatNumber(data.topToolCalls)} calls`} />
        <StatCard label="Avg Cost/Call" value={`$${data.avgCostPerCall}`} sub="blended rate" />
      </div>

      <div className="grid grid-cols-2 gap-5 px-8">
        <div className="rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Total calls — last 14 days</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data.timeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="calls" name="calls" stroke="#c8ff00" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Top tools by cost</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.topTools} layout="vertical">
              <defs>
                <linearGradient id="barBlueH" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4d9fff" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#4d9fff" stopOpacity={0.15} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis dataKey="tool" type="category" tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} width={90} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="cost" name="cost ($)" fill="url(#barBlueH)" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Calls by client</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.clientBreakdown}>
              <defs>
                <linearGradient id="barGreenV" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c8ff00" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#c8ff00" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="calls" name="calls" fill="url(#barGreenV)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border p-5 animate-fade-in-4" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Cost by client</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.clientBreakdown}>
              <defs>
                <linearGradient id="barAmberV" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffb020" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#ffb020" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="cost" name="cost ($)" fill="url(#barAmberV)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
