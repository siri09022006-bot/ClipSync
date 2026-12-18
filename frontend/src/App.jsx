import { useState } from 'react'
import { Menu, Github, CircleHelp } from 'lucide-react'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import Dashboard from './pages/Dashboard'
import ClipboardSync from './pages/ClipboardSync'
import Devices from './pages/Devices'
import NetworkMonitor from './pages/NetworkMonitor'
import Analytics from './pages/Analytics'
import { useClipSyncData } from './hooks/useClipSyncData'
import { sendText } from './api'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024)
  const [sending, setSending] = useState(false)
  const data = useClipSyncData()

  const handleSend = async (text, target) => {
    setSending(true)
    try {
      const result = await sendText(text, target)
      await data.refresh()
      return result.success
    } catch {
      return false
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#05070F]">
      <div className="hidden lg:flex">
        <Sidebar page={page} setPage={setPage} collapsed={collapsed} setCollapsed={setCollapsed} online={data.health?.status === 'ONLINE'} />
      </div>
      {!collapsed && (
        <div className="fixed inset-0 z-30 flex lg:hidden" onClick={() => setCollapsed(true)}>
          <div onClick={e => e.stopPropagation()}>
            <Sidebar page={page} setPage={p => { setPage(p); setCollapsed(true) }} collapsed={false} setCollapsed={setCollapsed} online={data.health?.status === 'ONLINE'} />
          </div>
          <div className="flex-1 bg-black/60" />
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 glow-purple opacity-40" />
        <div className="relative z-[1] flex h-[58px] items-center gap-3 border-b border-white/[0.05] px-4 lg:hidden">
          <button onClick={() => setCollapsed(!collapsed)} className="rounded-lg border border-white/10 p-2 text-slate-400"><Menu size={16} /></button>
          <span className="text-sm font-bold text-white">ClipSync</span>
        </div>
        <TopBar page={page} online={data.health?.status === 'ONLINE'} wsConnected={data.wsConnected}
          clients={data.clients} events={data.allEvents} />

        <main className="relative z-[1] flex-1 overflow-y-auto px-4 py-6 lg:px-8 lg:py-7">
          <div className="mx-auto max-w-[1500px]">
            {page === 'dashboard' && <Dashboard data={data} onNavigate={setPage} />}
            {page === 'clipboard' && <ClipboardSync data={data} onSend={handleSend} sending={sending} />}
            {page === 'devices' && <Devices data={data} refresh={data.refresh} />}
            {page === 'monitor' && <NetworkMonitor data={data} wsConnected={data.wsConnected} />}
            {page === 'analytics' && <Analytics data={data} />}
          </div>
        </main>

        <footer className="relative z-[1] flex h-11 items-center justify-between border-t border-white/[0.04] px-6 text-[10px] text-slate-600 lg:px-8">
          <span>ClipSync · Java TCP Sockets + Spring Boot monitoring</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><CircleHelp size={11} /> Application-level telemetry</span>
            <span className="hidden sm:flex items-center gap-1.5"><Github size={11} /> v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
