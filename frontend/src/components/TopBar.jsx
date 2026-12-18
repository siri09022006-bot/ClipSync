import { Bell, Search, Wifi, WifiOff, Server, Clock3 } from 'lucide-react'

const labels = {
  dashboard: ['Overview', 'Live snapshot of your ClipSync network'],
  clipboard: ['Clipboard Sync', 'Send and receive clipboard content over TCP'],
  devices: ['Connected Devices', 'Active sockets connected to the central server'],
  monitor: ['Network Monitor', 'Application-level TCP transmission events'],
  analytics: ['Network Analytics', 'Traffic trends and client activity']
}

export default function TopBar({ page, online, wsConnected, clients, events }) {
  const [title, subtitle] = labels[page] || labels.dashboard
  return (
    <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between gap-4 border-b border-white/[0.05] bg-[#05070F]/80 px-6 backdrop-blur-xl lg:px-8">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="hidden items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 xl:flex">
          <Server size={14} className="text-slate-500" />
          <span className="font-mono text-[11px] text-slate-400">localhost:5000</span>
        </div>
        <div className="hidden items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 lg:flex">
          <Clock3 size={14} className="text-slate-500" />
          <span className="font-mono text-[11px] text-slate-400">{events.length} events</span>
        </div>
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
          online ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-red-500/20 bg-red-500/10 text-red-300'
        }`}>
          {online ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span className="hidden sm:inline">{online ? 'SERVER ONLINE' : 'SERVER OFFLINE'}</span>
          <span className="sm:hidden">{online ? 'ON' : 'OFF'}</span>
        </div>
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
          wsConnected ? 'border-blue-500/20 bg-blue-500/10 text-blue-300' : 'border-white/[0.06] bg-white/[0.02] text-slate-500'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${wsConnected ? 'animate-pulse bg-blue-400' : 'bg-slate-600'}`} />
          <span className="hidden sm:inline">{wsConnected ? 'WS LIVE' : 'WS OFF'}</span>
        </div>
        <button className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.02] text-slate-400 transition hover:text-white">
          <Search size={16} />
        </button>
        <button className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.02] text-slate-400 transition hover:text-white">
          <Bell size={16} />
          {clients.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />}
        </button>
      </div>
    </header>
  )
}
