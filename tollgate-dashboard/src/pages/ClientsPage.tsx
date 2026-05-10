import { useMemo } from 'react'
import type { ElementType } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/Badge'
import { api } from '@/lib/api'
import { cn, daysUntilExhaustion, formatCurrency, formatNumber, timeAgo } from '@/lib/utils'
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import {
  AlertTriangle,
  ChevronDown,
  CircleDollarSign,
  KeyRound,
  MoreVertical,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'

type DashboardClient = {
  id: string
  name: string
  key: string
  status: 'active' | 'revoked' | 'low_balance'
  balance: number
  dailyBurn: number
  totalCalls: number
  totalCost: number
  lastActivity: string | Date
  createdAt: string | Date
}

type AnalyticsTool = {
  tool: string
  calls?: number
  callCount?: number
  cost?: number
}

type AnalyticsPoint = {
  time: string
  calls?: number
  cost?: number
}

type AnalyticsData = {
  totalCalls?: number
  totalCost?: number
  topTool?: string
  topToolCalls?: number
  avgCostPerCall?: string | number
  topTools?: AnalyticsTool[]
  timeSeries?: AnalyticsPoint[]
}

type SecurityEventsResponse = {
  total: number
  events: Array<{
    id: string
    timestamp: string | Date
    clientName: string
    tool: string
    type: string
    reason: string
  }>
}

type ComplianceData = {
  daysUntilDeadline: number
  checklistDone: number
  checklistTotal: number
  auditLog: unknown[]
}

type MetricCardProps = {
  label: string
  value: string
  sub: string
  icon: ElementType
  tone?: 'accent' | 'blue' | 'amber' | 'green' | 'red'
}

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

const chartColors = ['#a7ff35', '#63d1ff', '#ffc04d', '#19e887']
const emptyClients: DashboardClient[] = []
const emptyAnalytics: AnalyticsData = {
  totalCalls: 0,
  totalCost: 0,
  topTool: '0',
  topToolCalls: 0,
  avgCostPerCall: 0,
  topTools: [],
  timeSeries: [],
}
const zeroPieData = [{ name: '0', value: 1, color: 'var(--border-2)' }]
const zeroChartSeries: AnalyticsPoint[] = [{ time: '0', cost: 0, calls: 0 }]

function normalizeAnalytics(data: AnalyticsData | undefined) {
  return {
    totalCalls: data?.totalCalls ?? 0,
    totalCost: data?.totalCost ?? 0,
    topTool: data?.topTool ?? '0',
    topToolCalls: data?.topToolCalls ?? 0,
    avgCostPerCall: data?.avgCostPerCall ?? 0,
    topTools: data?.topTools ?? emptyAnalytics.topTools ?? [],
    timeSeries: data?.timeSeries ?? emptyAnalytics.timeSeries ?? [],
  }
}

function money(n: number, digits = 2) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: digits,
  }).format(n)
}

function statusVariant(status: DashboardClient['status']) {
  if (status === 'revoked') return 'revoked'
  if (status === 'low_balance') return 'low'
  return 'active'
}

function initials(name: string) {
  const value = name
    .split(/[-_\s]/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')

  return value || 'CL'
}

function toolValue(tool: AnalyticsTool) {
  return tool.calls ?? tool.callCount ?? tool.cost ?? 0
}

function MetricCard({ label, value, sub, icon: Icon, tone = 'accent' }: MetricCardProps) {
  const color =
    tone === 'blue' ? 'var(--blue)' :
    tone === 'amber' ? 'var(--amber)' :
    tone === 'green' ? 'var(--green)' :
    tone === 'red' ? 'var(--red)' :
    'var(--accent)'

  return (
    <div className="dashboard-card relative min-h-[108px] overflow-hidden p-4">
      <div className="metric-spark absolute inset-x-0 bottom-0 h-8 opacity-70" />
      <div className="relative flex items-start justify-between gap-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--text-muted)' }}>{label}</span>
        <span className="grid h-7 w-7 place-items-center rounded-md" style={{ color, background: `color-mix(in srgb, ${color} 13%, transparent)` }}>
          <Icon size={14} />
        </span>
      </div>
      <p className="relative mt-4 text-[25px] font-bold leading-none tracking-tight" style={{ color: 'var(--text)' }}>{value}</p>
      <p className="relative mt-2 text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{sub}</p>
    </div>
  )
}

function CustomTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-md border px-3 py-2 text-[10px] font-mono" style={{ background: 'var(--surface-2)', borderColor: 'var(--border-2)' }}>
      {label && <p className="mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>}
      {payload.map(item => (
        <p key={String(item.dataKey ?? item.name)} style={{ color: item.color }}>{item.name}: {item.value}</p>
      ))}
    </div>
  )
}

function MiniCard({ icon: Icon, label, value, sub, color }: { icon: ElementType; label: string; value: string; sub: string; color: string }) {
  return (
    <div className="dashboard-card p-3">
      <div className="mb-3 flex items-center justify-between">
        <span className="grid h-6 w-6 place-items-center rounded-full" style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>
          <Icon size={13} />
        </span>
        <MoreVertical size={13} style={{ color: 'var(--text-dim)' }} />
      </div>
      <p className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="mt-1 text-lg font-bold leading-none" style={{ color: 'var(--text)' }}>{value}</p>
      <p className="mt-1 text-[9px]" style={{ color: 'var(--text-dim)' }}>{sub}</p>
    </div>
  )
}

export function ClientsPage() {
  const navigate = useNavigate()
  const clientsQuery = useQuery<DashboardClient[]>({
    queryKey: ['clients'],
    queryFn: async () => (await api.getClients()) as DashboardClient[],
    retry: false,
    refetchInterval: 30_000,
  })
  const analyticsQuery = useQuery<AnalyticsData>({
    queryKey: ['analytics'],
    queryFn: async () => (await api.getAnalytics()) as AnalyticsData,
    retry: false,
    refetchInterval: 60_000,
  })
  const securityQuery = useQuery<SecurityEventsResponse>({
    queryKey: ['overview-security-events'],
    queryFn: async () => (await api.getSecurityEvents({ limit: 5 })) as SecurityEventsResponse,
    retry: false,
    refetchInterval: 30_000,
  })
  const complianceQuery = useQuery<ComplianceData>({
    queryKey: ['overview-compliance'],
    queryFn: async () => (await api.getCompliance()) as ComplianceData,
    retry: false,
    refetchInterval: 60_000,
  })

  const clients = clientsQuery.data ?? emptyClients
  const analytics = normalizeAnalytics(analyticsQuery.data)
  const security = securityQuery.data
  const compliance = complianceQuery.data

  const dashboard = useMemo(() => {
    const totalBalance = clients.reduce((sum, client) => sum + client.balance, 0)
    const activeClients = clients.filter(client => client.status === 'active').length
    const lowBalance = clients.filter(client => client.status === 'low_balance').length
    const usageMix = analytics.topTools.slice(0, 4).map((tool, index) => ({
      name: tool.tool,
      value: toolValue(tool),
      color: chartColors[index],
      cost: tool.cost ?? 0,
    }))

    return { activeClients, lowBalance, totalBalance, usageMix }
  }, [analytics.topTools, clients])

  const clientRows = [...clients].sort((a, b) => b.totalCost - a.totalCost).slice(0, 4)
  const chartSeries = analytics.timeSeries.length > 0 ? analytics.timeSeries : zeroChartSeries
  const pieData = dashboard.usageMix.length > 0 ? dashboard.usageMix : zeroPieData
  const totalUsage = dashboard.usageMix.reduce((sum, item) => sum + item.value, 0)
  const bestTool = dashboard.usageMix[0]
  const readiness = compliance ? `${compliance.checklistDone}/${compliance.checklistTotal}` : '0'
  const syncing = clientsQuery.isFetching || analyticsQuery.isFetching || securityQuery.isFetching || complianceQuery.isFetching
  const showingZeros = clientsQuery.isError || analyticsQuery.isError || securityQuery.isError || complianceQuery.isError

  return (
    <div className="animate-fade-in pb-5">
      <div className="flex items-start justify-between px-5 pb-4 pt-5">
        <div>
          <h1 className="text-xl font-bold leading-none" style={{ color: 'var(--text)' }}>Overview</h1>
          <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>Billing, tool usage, and security posture from backend data.</p>
        </div>
        <button className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[10px] font-mono" style={{ color: 'var(--text)', borderColor: 'var(--border)', background: 'var(--surface)' }}>
          Live
          <ChevronDown size={12} />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 px-5 max-[980px]:grid-cols-2 max-[620px]:grid-cols-1">
        <MetricCard label="Total calls" value={formatNumber(analytics.totalCalls)} sub="from analytics endpoint" icon={Zap} />
        <MetricCard label="Total cost" value={money(analytics.totalCost)} sub="tracked backend cost" icon={CircleDollarSign} tone="blue" />
        <MetricCard label="Top tool" value={analytics.topTool} sub={`${formatNumber(analytics.topToolCalls)} calls`} icon={TrendingUp} tone="green" />
        <MetricCard label="Avg cost / call" value={`$${analytics.avgCostPerCall}`} sub="blended backend rate" icon={ShieldCheck} tone="amber" />
      </div>

      <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(250px,0.75fr)] gap-3 px-5 pt-3 max-[980px]:grid-cols-1">
        <section className="dashboard-card min-h-[250px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>Usage Overview</h2>
            <MoreVertical size={15} style={{ color: 'var(--text-dim)' }} />
          </div>

          <div className="grid grid-cols-[190px_minmax(0,1fr)] items-center gap-4 max-[620px]:grid-cols-1">
            <div className="relative h-[178px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={54}
                    outerRadius={77}
                    paddingAngle={dashboard.usageMix.length > 0 ? 3 : 0}
                    stroke="var(--surface)"
                    strokeWidth={3}
                  >
                    {pieData.map(item => <Cell key={item.name} fill={item.color} />)}
                  </Pie>
                  {dashboard.usageMix.length > 0 && <Tooltip content={<CustomTooltip />} />}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="text-2xl font-bold leading-none" style={{ color: 'var(--text)' }}>{formatNumber(totalUsage)}</p>
                  <p className="mt-1 text-[10px]" style={{ color: 'var(--text-muted)' }}>top tool volume</p>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center gap-3 rounded-md p-3" style={{ background: 'var(--surface-2)' }}>
                <span className="grid h-9 w-9 place-items-center rounded-md" style={{ background: 'var(--green-dim)', color: 'var(--accent)' }}>
                  <KeyRound size={17} />
                </span>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--text-muted)' }}>Top tool</p>
                  <p className="font-bold" style={{ color: 'var(--text)' }}>{bestTool?.name ?? '0'}</p>
                </div>
                <p className="ml-auto text-sm font-bold" style={{ color: 'var(--accent)' }}>{formatNumber(bestTool?.value ?? 0)}</p>
              </div>

              <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                {(dashboard.usageMix.length > 0 ? dashboard.usageMix : [{ name: '0', value: 0, color: 'var(--border-2)' }]).map(item => (
                  <div key={item.name} className="min-w-0">
                    <div className="mb-1 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color }} />
                      <span className="truncate text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{item.name}</span>
                    </div>
                    <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>{formatNumber(item.value)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <MiniCard icon={Users} label="Active clients" value={String(dashboard.activeClients)} sub={`${clients.length} total clients`} color="var(--accent)" />
            <MiniCard icon={AlertTriangle} label="Security events" value={String(security?.total ?? 0)} sub="latest backend total" color="var(--amber)" />
          </div>

          <section className="dashboard-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>Cost Trend</h2>
              <MoreVertical size={14} style={{ color: 'var(--text-dim)' }} />
            </div>
            <p className="mt-1 text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>{formatCurrency(analytics.totalCost)} total backend cost</p>
            <div className="mt-2 h-[118px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries}>
                  <defs>
                    <linearGradient id="overviewCost" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#19e887" stopOpacity={0.42} />
                      <stop offset="100%" stopColor="#19e887" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {analytics.timeSeries.length > 0 && <Tooltip content={<CustomTooltip />} />}
                  <Area type="monotone" dataKey="cost" stroke="#19e887" strokeWidth={2} fill="url(#overviewCost)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        <section className="dashboard-card overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>Client list</h2>
            <MoreVertical size={15} style={{ color: 'var(--text-dim)' }} />
          </div>

          <table className="w-full text-left">
            <thead>
              <tr className="text-[9px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--text-dim)' }}>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Calls</th>
                <th className="px-4 py-3 font-medium">Total Cost</th>
                <th className="px-4 py-3 font-medium">Runway</th>
              </tr>
            </thead>
            <tbody>
              {clientRows.length === 0 ? (
                <tr className="border-t" style={{ borderColor: 'var(--border)' }}>
                  <td className="px-4 py-4 font-mono text-xs" style={{ color: 'var(--text)' }}>0</td>
                  <td className="px-4 py-4 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>0</td>
                  <td className="px-4 py-4 font-mono text-xs" style={{ color: 'var(--text)' }}>{formatCurrency(0)}</td>
                  <td className="px-4 py-4 font-mono text-xs" style={{ color: 'var(--text-dim)' }}>0</td>
                </tr>
              ) : clientRows.map((client, index) => {
                  const days = daysUntilExhaustion(client.balance, client.dailyBurn)
                  return (
                    <tr
                      key={client.id}
                      className="group cursor-pointer border-t transition-colors"
                      style={{ borderColor: 'var(--border)', background: index % 2 ? 'rgba(255,255,255,0.015)' : 'transparent' }}
                      onClick={() => navigate({ to: '/billing/client/$id', params: { id: client.id } })}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[9px] font-mono font-bold text-black" style={{ background: chartColors[index % chartColors.length] }}>
                            {initials(client.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold" style={{ color: 'var(--text)' }}>{client.name}</p>
                            <p className="truncate text-[9px] font-mono" style={{ color: 'var(--text-dim)' }}>{timeAgo(new Date(client.lastActivity))}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{formatNumber(client.totalCalls)}</td>
                      <td className="px-4 py-3 text-xs font-mono" style={{ color: 'var(--text)' }}>{formatCurrency(client.totalCost)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={statusVariant(client.status)}>{client.status === 'low_balance' ? 'LOW BAL' : client.status.toUpperCase()}</Badge>
                          <span className={cn('text-[10px] font-mono', days < 4 && 'font-bold')} style={{ color: days < 4 ? 'var(--amber)' : 'var(--text-dim)' }}>
                            {client.status === 'revoked' ? 'off' : days === Infinity ? '∞' : `${days}d`}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              }
            </tbody>
          </table>
        </section>

        <section className="dashboard-card-soft min-h-[235px] overflow-hidden p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold" style={{ color: 'var(--text)' }}>Backend Status</h2>
            <MoreVertical size={15} style={{ color: 'var(--text-dim)' }} />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <MiniCard icon={ShieldCheck} label="Compliance" value={readiness} sub={`${compliance?.daysUntilDeadline ?? 0} days left`} color="var(--accent)" />
            <MiniCard icon={CircleDollarSign} label="Client balance" value={money(dashboard.totalBalance)} sub={`${dashboard.lowBalance} low balance`} color="var(--blue)" />
          </div>

          <div className="mt-4 rounded-md border p-3" style={{ borderColor: 'rgba(167,255,53,0.16)', background: 'rgba(0,0,0,0.18)' }}>
            <p className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: 'var(--text-dim)' }}>Latest security event</p>
            {security?.events[0] ? (
              <>
                <p className="mt-2 text-sm font-bold" style={{ color: 'var(--text)' }}>{security.events[0].tool} · {security.events[0].clientName}</p>
                <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--text-muted)' }}>{security.events[0].reason}</p>
              </>
            ) : (
              <p className="mt-2 text-sm font-bold" style={{ color: 'var(--text)' }}>0</p>
            )}
          </div>
        </section>
      </div>

      <p className="px-5 pt-3 text-[10px] font-mono" style={{ color: syncing ? 'var(--accent)' : 'var(--text-dim)' }}>
        {syncing ? 'Syncing backend data...' : showingZeros ? 'Showing 0 values' : 'Backend data synced'}
      </p>
    </div>
  )
}
