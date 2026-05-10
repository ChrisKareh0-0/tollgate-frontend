import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { StatCard } from '@/components/ui/StatCard'
import { Badge } from '@/components/ui/Badge'
import { api } from '@/lib/api'
import { timeAgo } from '@/lib/utils'
import { CheckCircle, Circle, AlertTriangle, Download } from 'lucide-react'

type ChecklistItem = {
  id: string
  label: string
  done: boolean
}

type AuditEvent = {
  id: string
  timestamp: string | Date
  clientName: string
  tool: string
  type: 'blocked' | 'auth_failure' | 'arg_scan' | string
}

type ComplianceData = {
  daysUntilDeadline?: number
  checklistDone?: number
  checklistTotal?: number
  checklist?: ChecklistItem[]
  auditLog?: AuditEvent[]
}

const zeroChecklist: ChecklistItem[] = [{ id: '0', label: '0', done: false }]
const zeroAuditLog: AuditEvent[] = []

function normalizeCompliance(data: ComplianceData | undefined) {
  return {
    daysUntilDeadline: data?.daysUntilDeadline ?? 0,
    checklistDone: data?.checklistDone ?? 0,
    checklistTotal: data?.checklistTotal ?? 0,
    checklist: data?.checklist?.length ? data.checklist : zeroChecklist,
    auditLog: data?.auditLog ?? zeroAuditLog,
  }
}

export function CompliancePage() {
  const query = useQuery<ComplianceData>({
    queryKey: ['compliance'],
    queryFn: async () => (await api.getCompliance()) as ComplianceData,
    retry: false,
    refetchInterval: 60_000,
  })

  const exportCSV = async () => {
    const res = await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:4000'}/security/events/export`, {
      headers: { 'x-admin-key': import.meta.env.VITE_ADMIN_KEY ?? 'tollgate-admin-secret' },
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'tollgate-compliance-report.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  const { daysUntilDeadline: daysLeft, checklistDone, checklistTotal, checklist, auditLog } = normalizeCompliance(query.data)

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title="Compliance" sub="EU AI Act readiness · audit trail · data retention"
        actions={
          <button onClick={exportCSV} className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-bold border transition-opacity hover:opacity-70"
            style={{ borderColor: 'var(--border-2)', color: 'var(--text-muted)', background: 'var(--surface)' }}>
            <Download size={12} /> Export Report
          </button>
        }
      />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="EU AI Act" value={`${daysLeft}d`} sub={`Aug 2, 2026 — ${daysLeft < 60 ? 'URGENT' : 'upcoming'}`}
          danger={daysLeft < 60} warn={daysLeft < 90 && daysLeft >= 60} />
        <StatCard label="Readiness" value={`${checklistDone}/${checklistTotal}`} sub="checklist items done"
          danger={checklistDone < 4} warn={checklistDone >= 4 && checklistDone < 7} accent={checklistDone >= 7} />
        <StatCard label="Audit Events" value={auditLog.length} sub="in retention window" />
        <StatCard label="Retention" value="90d" sub="policy target — not yet enforced" warn />
      </div>

      <div className="grid grid-cols-2 gap-5 px-8">
        <div className="rounded-lg border p-5 animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Shannon remediation checklist</h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{ background: 'var(--surface-2)', color: checklistDone >= 6 ? 'var(--green)' : 'var(--amber)' }}>
              {checklistDone}/{checklistTotal}
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {checklist.map(item => (
              <div key={item.id} className="flex items-start gap-2.5">
                {item.done
                  ? <CheckCircle size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--green)' }} />
                  : <Circle     size={15} className="mt-0.5 shrink-0" style={{ color: 'var(--text-dim)' }} />
                }
                <span className="text-sm" style={{ color: item.done ? 'var(--text)' : 'var(--text-muted)' }}>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-start gap-2.5 p-3 rounded border"
               style={{ background: 'var(--amber-dim)', borderColor: 'rgba(255,176,32,0.2)' }}>
            <AlertTriangle size={14} className="mt-0.5 shrink-0" style={{ color: 'var(--amber)' }} />
            <p className="text-xs" style={{ color: 'var(--amber)' }}>
              Audit log persistence (Redis) and data retention policy required before Aug 2, 2026.
            </p>
          </div>
        </div>

        <div className="rounded-lg border overflow-hidden animate-fade-in-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Audit log</h3>
            <span className="text-xs font-mono" style={{ color: 'var(--text-dim)' }}>{auditLog.length} events</span>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: 380 }}>
            <table className="w-full text-xs">
              <thead className="sticky top-0" style={{ background: 'var(--surface)' }}>
                <tr className="text-left border-b" style={{ borderColor: 'var(--border)' }}>
                  {['When', 'Client', 'Tool', 'Type'].map(h => (
                    <th key={h} className="px-4 py-2 font-mono tracking-widest uppercase text-[10px]" style={{ color: 'var(--text-dim)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {auditLog.length === 0 ? (
                  <tr className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-3 font-mono" style={{ color: 'var(--text-dim)' }}>0</td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>0</td>
                    <td className="px-4 py-3 font-mono font-semibold" style={{ color: 'var(--text)' }}>0</td>
                    <td className="px-4 py-3"><Badge variant="arg">0</Badge></td>
                  </tr>
                ) : auditLog.map((e, i) => (
                  <tr key={e.id} className="border-b last:border-0"
                      style={{ borderColor: 'var(--border)', background: i % 2 !== 0 ? 'var(--surface-2)' : 'transparent' }}>
                    <td className="px-4 py-2 font-mono" style={{ color: 'var(--text-dim)' }}>{timeAgo(new Date(e.timestamp))}</td>
                    <td className="px-4 py-2" style={{ color: 'var(--text-muted)' }}>{e.clientName}</td>
                    <td className="px-4 py-2 font-mono font-semibold" style={{ color: 'var(--text)' }}>{e.tool}</td>
                    <td className="px-4 py-2">
                      <Badge variant={e.type === 'blocked' ? 'blocked' : e.type === 'auth_failure' ? 'auth' : 'arg'}>
                        {e.type === 'blocked' ? 'BLOCKED' : e.type === 'auth_failure' ? 'AUTH' : 'ARG'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
