import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { api } from '@/lib/api'
import { cn, timeAgo } from '@/lib/utils'
import {
  Activity,
  AlertTriangle,
  Bell,
  Cpu,
  FileText,
  Globe2,
  Home,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldOff,
  Sun,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'

type SecurityEvent = {
  id: string
  timestamp: string | Date
  clientName: string
  tool: string
  type: 'blocked' | 'auth_failure' | 'arg_scan' | string
  reason: string
}

type SecurityEventsResponse = {
  total: number
  events: SecurityEvent[]
}

type NavTo =
  | '/'
  | '/billing/analytics'
  | '/billing/latency'
  | '/security/events'
  | '/security/tools'
  | '/security/compliance'

type NavItem = {
  to: NavTo
  label: string
  icon: LucideIcon
}

type NavGroup = {
  section: string
  items: NavItem[]
}

const nav: NavGroup[] = [
  {
    section: 'Dashboard',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/billing/analytics', label: 'Analytics', icon: Activity },
    ],
  },
  {
    section: 'Operations',
    items: [
      { to: '/billing/latency', label: 'Latency', icon: Zap },
      { to: '/security/events', label: 'Threat Feed', icon: AlertTriangle },
      { to: '/security/tools', label: 'Tool Registry', icon: Cpu },
      { to: '/security/compliance', label: 'Compliance', icon: FileText },
    ],
  },
]

const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

function eventMeta(event: SecurityEvent) {
  if (event.type === 'blocked') return { label: 'Blocked call', icon: ShieldOff, color: 'var(--red)' }
  if (event.type === 'auth_failure') return { label: 'Auth failure', icon: ShieldAlert, color: 'var(--amber)' }
  return { label: 'Argument scan', icon: Shield, color: 'var(--blue)' }
}

export function Layout({ children }: { children: ReactNode }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [apiPanelOpen, setApiPanelOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark'
    return window.localStorage.getItem('tollgate-theme') === 'light' ? 'light' : 'dark'
  })
  const [refreshing, setRefreshing] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const router = useRouterState()
  const path = router.location.pathname
  const searchTerm = search.trim().toLowerCase()
  const flatNav = useMemo(() => nav.flatMap(group => group.items), [])
  const visibleNav = useMemo(() => {
    if (!searchTerm) return nav
    return nav
      .map(group => ({
        ...group,
        items: group.items.filter(item => item.label.toLowerCase().includes(searchTerm) || item.to.toLowerCase().includes(searchTerm)),
      }))
      .filter(group => group.items.length > 0)
  }, [searchTerm])
  const firstMatch = searchTerm
    ? flatNav.find(item => item.label.toLowerCase().includes(searchTerm) || item.to.toLowerCase().includes(searchTerm))
    : undefined
  const activeItem = nav
    .flatMap(group => group.items)
    .find(item => path === item.to || (item.to !== '/' && path.startsWith(item.to)))

  const { data: notificationData, isLoading: notificationsLoading, isError: notificationsError } = useQuery<SecurityEventsResponse>({
    queryKey: ['layout-security-notifications'],
    queryFn: async () => (await api.getSecurityEvents({ limit: 8 })) as SecurityEventsResponse,
    enabled: notificationsOpen,
    refetchInterval: notificationsOpen ? 15_000 : false,
    retry: false,
  })

  const events = notificationData?.events ?? []

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('tollgate-theme', theme)
  }, [theme])

  const runRefresh = async () => {
    setRefreshing(true)
    await queryClient.invalidateQueries()
    window.setTimeout(() => setRefreshing(false), 450)
  }

  const runSearch = () => {
    if (!firstMatch) return
    navigate({ to: firstMatch.to })
    setSearch('')
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') runSearch()
    if (event.key === 'Escape') setSearch('')
  }

  return (
    <div className={cn('app-shell', notificationsOpen && 'notifications-open')}>
      <aside className="left-rail flex min-h-0 flex-col border-r" style={{ borderColor: 'var(--border)', background: 'var(--shell)' }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-md text-xs font-black tracking-tight" style={{ background: 'var(--accent)', color: '#000' }}>
              TG
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-widest uppercase" style={{ color: 'var(--text)' }}>Tollgate</p>
              <p className="text-[10px] font-mono" style={{ color: 'var(--text-dim)' }}>Admin dashboard</p>
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2 rounded-md border px-2 py-1.5" style={{ borderColor: search ? 'var(--accent)' : 'var(--border)', background: 'var(--surface)' }}>
            <Search size={12} style={{ color: 'var(--text-dim)' }} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="min-w-0 flex-1 bg-transparent text-[11px] outline-none"
              style={{ color: 'var(--text)', fontFamily: 'var(--font-mono)' }}
              placeholder="Search routes..."
            />
            {search && (
              <button type="button" className="grid h-4 w-4 place-items-center rounded" title="Clear search" onClick={() => setSearch('')}>
                <X size={10} style={{ color: 'var(--text-dim)' }} />
              </button>
            )}
          </label>
          {search && (
            <button
              className="mt-2 flex w-full items-center justify-between rounded-md border px-2 py-1.5 text-left text-[10px] font-mono"
              style={{ borderColor: 'var(--border)', background: 'var(--surface-2)', color: 'var(--text-muted)' }}
              onClick={runSearch}
              disabled={!firstMatch}
            >
              <span>{firstMatch ? `Open ${firstMatch.label}` : '0 results'}</span>
              <span>Enter</span>
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {visibleNav.map(({ section, items }) => (
            <div key={section} className="mb-5">
              <p className="px-2 mb-2 text-[9px] font-mono tracking-[0.22em] uppercase" style={{ color: 'var(--text-dim)' }}>
                {section}
              </p>
              {items.map(({ to, label, icon: Icon }) => {
                const active = path === to || (to !== '/' && path.startsWith(to))
                return (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setSearch('')}
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[12px] mb-0.5 transition-all duration-150',
                      active ? 'font-bold shadow-[0_0_22px_rgba(167,255,53,0.15)]' : 'hover:opacity-80'
                    )}
                    style={active ? { background: 'var(--accent)', color: '#000' } : { color: 'var(--text-muted)' }}
                  >
                    <Icon size={14} />
                    {label}
                  </Link>
                )
              })}
            </div>
          ))}
          {search && visibleNav.length === 0 && (
            <div className="rounded-md border px-3 py-5 text-center" style={{ borderColor: 'var(--border)', color: 'var(--text-dim)' }}>
              <p className="text-xl font-bold" style={{ color: 'var(--text)' }}>0</p>
              <p className="mt-1 text-[10px] font-mono">matching routes</p>
            </div>
          )}
        </nav>

        <div className="px-5 py-4 border-t text-[10px] font-mono" style={{ borderColor: 'var(--border)', color: 'var(--text-dim)' }}>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: 'var(--green)' }} />
            LIVE
          </div>
          v0.2.2
        </div>
      </aside>

      <div className="app-panel flex min-w-0 flex-col" style={{ borderColor: 'var(--border)' }}>
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-5" style={{ borderColor: 'var(--border)' }}>
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-mono" style={{ color: 'var(--text-dim)' }}>
            <Home size={13} />
            <span>Dashboards</span>
            <span>/</span>
            <span className="font-semibold" style={{ color: 'var(--text)' }}>{activeItem?.label ?? 'Overview'}</span>
          </div>
          <div className="relative flex items-center gap-1">
            <button
              className="icon-button"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Moon size={13} /> : <Sun size={13} />}
            </button>
            <button
              className={cn('icon-button', refreshing && 'is-spinning')}
              title="Refresh backend data"
              aria-label="Refresh backend data"
              onClick={runRefresh}
            >
              <RefreshCw size={13} />
            </button>
            <button
              className={cn('icon-button', notificationsOpen && 'is-active')}
              title="Notifications"
              aria-pressed={notificationsOpen}
              onClick={() => setNotificationsOpen(open => !open)}
            >
              <Bell size={13} />
            </button>
            <button
              className={cn('icon-button', apiPanelOpen && 'is-active')}
              title="API context"
              aria-pressed={apiPanelOpen}
              onClick={() => setApiPanelOpen(open => !open)}
            >
              <Globe2 size={13} />
            </button>

            {apiPanelOpen && (
              <div
                className="absolute right-0 top-9 z-30 w-72 rounded-lg border p-3 shadow-2xl"
                style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold" style={{ color: 'var(--text)' }}>API Context</h2>
                  <button className="icon-button" title="Close API context" onClick={() => setApiPanelOpen(false)}>
                    <X size={12} />
                  </button>
                </div>
                <div className="space-y-2 text-[10px] font-mono">
                  <div className="rounded-md border p-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                    <p style={{ color: 'var(--text-dim)' }}>Endpoint</p>
                    <p className="mt-1 break-all" style={{ color: 'var(--text)' }}>{apiBase}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-md border p-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                      <p style={{ color: 'var(--text-dim)' }}>Theme</p>
                      <p className="mt-1 uppercase" style={{ color: 'var(--text)' }}>{theme}</p>
                    </div>
                    <div className="rounded-md border p-2" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                      <p style={{ color: 'var(--text-dim)' }}>Cache</p>
                      <p className="mt-1" style={{ color: refreshing ? 'var(--accent)' : 'var(--text)' }}>{refreshing ? 'refreshing' : 'ready'}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>

      {notificationsOpen && (
        <aside className="right-rail min-h-0 overflow-y-auto border-l px-5 py-5" style={{ background: 'var(--shell)', borderColor: 'var(--border)' }}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold" style={{ color: 'var(--text)' }}>Notifications</h2>
              <p className="mt-1 text-[10px] font-mono" style={{ color: 'var(--text-dim)' }}>
                {notificationData ? `${notificationData.total} security events` : 'Security events'}
              </p>
            </div>
            <button className="icon-button" title="Close notifications" onClick={() => setNotificationsOpen(false)}>
              <X size={13} />
            </button>
          </div>

          {notificationsLoading && (
            <p className="rounded-md border p-3 text-[11px] font-mono" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              Loading backend notifications...
            </p>
          )}

          {notificationsError && (
            <p className="rounded-md border p-3 text-[11px]" style={{ borderColor: 'var(--red-dim)', color: 'var(--red)', background: 'var(--red-dim)' }}>
              Backend notifications are unavailable.
            </p>
          )}

          {!notificationsLoading && !notificationsError && events.length === 0 && (
            <div className="rounded-md border p-4 text-center" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
              <p className="text-3xl font-bold leading-none" style={{ color: 'var(--text)' }}>0</p>
              <p className="mt-1 text-[10px] font-mono">security notifications</p>
            </div>
          )}

          <div className="space-y-3">
            {events.map(event => {
              const meta = eventMeta(event)
              const Icon = meta.icon

              return (
                <div key={event.id} className="flex gap-2 rounded-md border p-3" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                  <span
                    className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full"
                    style={{ background: `color-mix(in srgb, ${meta.color} 18%, transparent)`, color: meta.color }}
                  >
                    <Icon size={12} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: meta.color }}>{meta.label}</p>
                    <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--text)' }}>{event.tool} · {event.clientName}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>{event.reason}</p>
                    <p className="mt-2 text-[9px] font-mono" style={{ color: 'var(--text-dim)' }}>{timeAgo(new Date(event.timestamp))}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </aside>
      )}
    </div>
  )
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="flex items-start justify-between px-5 pt-5 pb-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text)', fontFamily: 'var(--font-display)' }}>
          {title}
        </h1>
        {sub && <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

export function LayoutDashboardIcon({ size }: { size?: number }) {
  return <LayoutDashboard size={size} />
}
