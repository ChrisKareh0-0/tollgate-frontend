import { createRouter, createRoute, createRootRoute, Outlet } from '@tanstack/react-router'
import { Layout } from '@/components/Layout'
import { ClientsPage } from '@/pages/ClientsPage'
import { ClientDetailPage } from '@/pages/ClientDetailPage'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { LatencyPage } from '@/pages/LatencyPage'
import { ThreatFeedPage } from '@/pages/ThreatFeedPage'
import { ToolRegistryPage } from '@/pages/ToolRegistryPage'
import { CompliancePage } from '@/pages/CompliancePage'

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
})

const clientsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: ClientsPage,
})

const clientDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/billing/client/$id',
  component: ClientDetailPage,
})

const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/billing/analytics',
  component: AnalyticsPage,
})

const latencyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/billing/latency',
  component: LatencyPage,
})

const threatFeedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/security/events',
  component: ThreatFeedPage,
})

const toolRegistryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/security/tools',
  component: ToolRegistryPage,
})

const complianceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/security/compliance',
  component: CompliancePage,
})

const routeTree = rootRoute.addChildren([
  clientsRoute,
  clientDetailRoute,
  analyticsRoute,
  latencyRoute,
  threatFeedRoute,
  toolRegistryRoute,
  complianceRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
