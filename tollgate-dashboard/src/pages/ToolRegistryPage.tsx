import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/Layout'
import { Badge } from '@/components/ui/Badge'
import { StatCard } from '@/components/ui/StatCard'
import { api } from '@/lib/api'
import { formatNumber } from '@/lib/utils'
import { Shield, ShieldOff, Loader2 } from 'lucide-react'

export function ToolRegistryPage() {
  const [filter, setFilter] = useState<'all' | 'DESTRUCTIVE' | 'WRITE' | 'READ'>('all')

  const { data: tools = [], isLoading } = useQuery({
    queryKey: ['security-tools', filter],
    queryFn: () => api.getSecurityTools(filter !== 'all' ? filter : undefined),
  })

  const { data: allTools = [] } = useQuery({ queryKey: ['security-tools', 'all'], queryFn: () => api.getSecurityTools() })

  const destructiveCount = allTools.filter((t: any) => t.classification === 'DESTRUCTIVE').length
  const blockedCount     = allTools.filter((t: any) => t.blocked).length
  const writeCount       = allTools.filter((t: any) => t.classification === 'WRITE').length

  return (
    <div className="animate-fade-in pb-12">
      <PageHeader title="Tool Registry" sub="All registered MCP tools with safety classifications" />

      <div className="grid grid-cols-4 gap-3 px-8 mb-6 animate-fade-in-2">
        <StatCard label="Total Tools"  value={allTools.length}  sub="across all backends" />
        <StatCard label="Destructive"  value={destructiveCount} sub="require allowlist" danger />
        <StatCard label="Blocked"      value={blockedCount}     sub="currently blocked" warn />
        <StatCard label="Write"        value={writeCount}       sub="modify state" />
      </div>

      <div className="px-8 animate-fade-in-3">
        <div className="flex gap-1 mb-4">
          {(['all', 'READ', 'WRITE', 'DESTRUCTIVE'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded text-xs font-mono border transition-all"
              style={filter === f
                ? { background: 'var(--accent)', color: '#000', borderColor: 'var(--accent)' }
                : { background: 'transparent', color: 'var(--text-muted)', borderColor: 'var(--border)' }
              }>{f}</button>
          ))}
        </div>

        {isLoading
          ? <div className="flex items-center justify-center py-12 gap-2" style={{ color: 'var(--text-muted)' }}>
              <Loader2 size={14} className="animate-spin" /> Loading tools…
            </div>
          : (
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                  {['Tool', 'Backend', 'Classification', 'Status', 'Total Calls'].map(h => (
                    <th key={h} className="px-5 py-3 text-[10px] font-mono tracking-widest uppercase" style={{ color: 'var(--text-dim)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tools.map((t: any, i: number) => (
                  <tr key={t.tool} className="border-b last:border-0"
                      style={{ borderColor: 'var(--border)', background: i % 2 !== 0 ? 'var(--surface-2)' : 'var(--surface)' }}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {t.blocked
                          ? <ShieldOff size={13} style={{ color: 'var(--red)' }} />
                          : <Shield size={13} style={{ color: 'var(--green)' }} />
                        }
                        <span className="font-mono font-semibold text-xs" style={{ color: 'var(--text)' }}>{t.tool}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{t.backend}</td>
                    <td className="px-5 py-3">
                      <Badge variant={t.classification.toLowerCase() as 'read' | 'write' | 'destructive'}>{t.classification}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      {t.blocked ? <Badge variant="revoked">BLOCKED</Badge> : <Badge variant="active">ALLOWED</Badge>}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{formatNumber(t.callCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
