import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { Page } from './components/Page'
import { Sidebar } from './components/Sidebar'
import { ContactPage } from './pages/ContactPage'
import { Contacts } from './pages/Contacts'
import { Dashboard } from './pages/Dashboard/Dashboard'
import { DealPage } from './pages/DealPage'
import { Deals } from './pages/Deals'
import { OrganizationPage } from './pages/OrganizationPage'
import { Organizations } from './pages/Organizations'
import { Pipeline } from './pages/Pipeline/Pipeline'

export function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    void window.scrollTo(0, 0)
  }, [pathname])
  return (
    <div className="app">
      <Sidebar />
      <main>
        {/* The key starts each record's page afresh when a link goes to another one. */}
        <Routes key={pathname}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/organizations/:id" element={<OrganizationPage />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}

const NotFound = () => (
  <Page title="Page not found">
    <Link className="btn" to="/">
      Go to the dashboard
    </Link>
  </Page>
)
