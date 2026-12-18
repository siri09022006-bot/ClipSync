import {
  Activity, LayoutDashboard, ClipboardPaste, Monitor, BarChart3,
  Network, Settings2, ChevronLeft, Radio
} from 'lucide-react'

const items = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'clipboard', label: 'Clipboard Sync', icon: ClipboardPaste },
  { id: 'devices', label: 'Connected Devices', icon: Network },
  { id: 'monitor', label: 'Network Monitor', icon: Monitor },
  { id: 'analytics', label: 'Network Analytics', icon: BarChart3 }
]

export default function Sidebar({ page, setPage, collapsed, setCollapsed, online }) {
  return (
    <aside className={`relative z-20 flex h-screen shrink-0 flex-col border-r border-white/[0.06] bg-[#070B15]/95 transition-all duration-300 ${collapsed ? 'w-[76px]' : 'w-[248px]'}`}>
      <div className="flex h-[76px] items-center gap-3 px-5">
        <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 shadow-glow">
          <Radio size={20} className="text-white" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#070B15] bg-accent-green" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <div className="text-[15px] font-extrabold tracking-tight text-white">ClipSync</div>
            <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-violet-400">Network Control</div>
          </div>
        )}
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3">
        {!collapsed && <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">Workspace</div>}
        {items.map(item => {
          const Icon = item.icon
          const active = page === item.id
          return (
            <button key={item.id} onClick={() => setPage(item.id)}
              className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                active ? 'bg-gradient-to-r from-violet-600/20 to-blue-600/10 text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}>
              {active && <span className="absolute left-0 top-2 h-7 w-[3px] rounded-r-full bg-violet-400" />}
              <Icon size={18} className={active ? 'text-violet-300' : 'text-slate-500 group-hover:text-slate-300'} />
              {!collapsed && <span className="truncate">{item.label}</span>}
              {!collapsed && item.id === 'monitor' && online && (
                <span className="ml-auto h-1.5 w-1.5 animate-pulse rounded-full bg-accent-green" />
              )}
            </button>
          )
        })}
      </nav>

      <div className="space-y-1 px-3 pb-3">
        <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-white/[0.04] hover:text-slate-200">
          <Settings2 size={18} />
          {!collapsed && 'Settings'}
        </button>
        <button onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-white/[0.04] hover:text-slate-200">
          <ChevronLeft size={18} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && 'Collapse'}
        </button>
      </div>

      {!collapsed && (
        <div className="m-3 rounded-xl border border-violet-500/15 bg-gradient-to-br from-violet-500/10 to-blue-500/5 p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-violet-300">
            <Activity size={14} /> Live TCP Stream
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Events originate from the Java server, not from a packet capture.
          </p>
        </div>
      )}
    </aside>
  )
}
