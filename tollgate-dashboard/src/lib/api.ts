const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'
const KEY  = import.meta.env.VITE_ADMIN_KEY ?? 'tollgate-admin-secret'

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': KEY,
      ...init?.headers,
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error ?? res.statusText)
  }
  return res.json() as Promise<T>
}

export const api = {
  // Clients
  getClients:           ()               => apiFetch<any[]>('/clients'),
  getClient:            (id: string)     => apiFetch<any>(`/clients/${id}`),
  getClientTools:       (id: string)     => apiFetch<any[]>(`/clients/${id}/tools`),
  getClientTimeSeries:  (id: string, days = 30) => apiFetch<any[]>(`/clients/${id}/time-series?days=${days}`),
  getClientBalHist:     (id: string)     => apiFetch<any[]>(`/clients/${id}/balance-history`),
  createClient:         (body: { name: string; initialBalance?: number }) =>
                          apiFetch<any>('/clients', { method: 'POST', body: JSON.stringify(body) }),
  topupClient:          (id: string, amount: number) =>
                          apiFetch<any>(`/clients/${id}/topup`, { method: 'POST', body: JSON.stringify({ amount }) }),
  revokeClient:         (id: string) =>
                          apiFetch<any>(`/clients/${id}/revoke`, { method: 'POST' }),
  restoreClient:        (id: string) =>
                          apiFetch<any>(`/clients/${id}/restore`, { method: 'POST' }),

  // Analytics
  getAnalytics:         () => apiFetch<any>('/analytics'),

  // Latency
  getLatency:           () => apiFetch<any>('/latency'),

  // Security
  getSecurityEvents:    (params?: { type?: string; clientId?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams()
    if (params?.type)     q.set('type', params.type)
    if (params?.clientId) q.set('clientId', params.clientId)
    if (params?.limit)    q.set('limit', String(params.limit))
    if (params?.offset)   q.set('offset', String(params.offset))
    return apiFetch<{ total: number; events: any[] }>(`/security/events?${q}`)
  },
  getSecurityTools:     (classification?: string) => {
    const q = classification ? `?classification=${classification}` : ''
    return apiFetch<any[]>(`/security/tools${q}`)
  },
  getCompliance:        () => apiFetch<any>('/security/compliance'),
}
