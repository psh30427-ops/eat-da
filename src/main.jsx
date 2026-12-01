import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import PotDiscoveryPage from '@/features/pots/PotDiscoveryPage'
import { EatdaProvider, OrderDetailPage, OrderListPage } from '@/features/orders'
import { AppShell } from './app/AppShell'
import { NotificationDrawer, ToastStack } from '@/features/notifications'
import { ProfilePage } from '@/features/auth/components/ProfilePage'
import { AiToolsPage } from '@/features/recommendation/AiToolsPage'
import './app/globals.css'
import '@/features/pots/pot-discovery.css'
import '@/features/recommendation/ai-tools.css'

const SavingsReportPage = lazy(() =>
  import('@/features/report').then(module => ({ default: module.SavingsReportPage })),
)

function OrderRoute() {
  const { id } = useParams()
  return <OrderDetailPage orderId={id} />
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <EatdaProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<PotDiscoveryPage />} />
          <Route path="/ai" element={<AiToolsPage />} />
          <Route path="/orders" element={<OrderListPage />} />
          <Route path="/orders/:id" element={<OrderRoute />} />
          <Route path="/report" element={<Suspense fallback={<p role="status">리포트 불러오는 중…</p>}><SavingsReportPage /></Suspense>} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
      <NotificationDrawer />
      <ToastStack />
    </EatdaProvider>
  </BrowserRouter>,
)
