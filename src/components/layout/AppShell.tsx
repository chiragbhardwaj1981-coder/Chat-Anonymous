import { Outlet } from 'react-router-dom'
import { Header } from '../navigation/Header'
import { MobileNav } from '../navigation/MobileNav'
import { DesktopSidebar } from '../navigation/DesktopSidebar'

export function AppShell() {
  return (
    <div className="min-h-svh overflow-x-clip bg-slate-950 text-slate-100">
      <Header />
      <DesktopSidebar />
      <main className="min-w-0 pb-24 lg:ml-64 lg:pb-0">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  )
}
