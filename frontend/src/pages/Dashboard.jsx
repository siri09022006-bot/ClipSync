import {
  Server, Users, Send, Inbox, Database, Activity, ArrowRight, CircleDot,
  ShieldCheck, Zap, Clock3
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { EventBadge, StatusDot, formatBytes, formatTime } from '../components/Badges'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

export default function Dashboard({ data, onNavigate }) {
  const { health, clients, stats, allEvents, messages, analytics } = data
  const online = health?.status === 'ONLINE'
  const chart = (analytics?.trafficOverTime || []).slice(-12).map(p => ({
    time: p.time?.slice(11, 16) || p.time,
    messages: p.messages,
    bytes: p.bytes
  }))

  return (
    <div className="space-y-6">
      <div className="panel glow-purple relative overflow-hidden p-6">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${online ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : 'border-red-500/25 bg-red-500/10 text-red-300'}`}>
                <StatusDot online={online} /> {online ? 'System operational' : 'Server unreachable'}
              </span>
              <span className="chip">TCP :5000</span>
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Clipboard traffic, <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">in real time.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              A centralized Java TCP server distributing clipboard updates across connected machines.
              Live events come directly from the server process.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MiniStat icon={Server} label="Server" value={online ? 'ONLINE' : 'OFFLINE'} tone={online ? 'text-emerald-300' : 'text-red-300'} />
            <MiniStat icon={Users} label="Clients" value={clients.length} tone="text-violet-300" />
            <MiniStat icon={Zap} label="WS Stream" value={data.wsConnected ? 'LIVE' : 'IDLE'} tone="text-blue-300" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Connected Clients" value={clients.length} sub="active TCP sockets" icon={Users} tone="purple" />
        <StatCard label="Messages Sent" value={stats?.messagesSent ?? 0} sub="clipboard transmissions" icon={Send} tone="blue" />
        <StatCard label="Messages Received" value={stats?.messagesReceived ?? 0} sub="server ingress events" icon={Inbox} tone="cyan" />
        <StatCard label="Bytes Transferred" value={formatBytes(stats?.bytesTransferred || 0)} sub="application payload" icon={Database} tone="green" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Activity size={15} className="text-violet-400" />
              <span className="panel-title">Recent Synchronization Activity</span>
            </div>
            <button onClick={() => onNavigate('clipboard')} className="flex items-center gap-1 text-[11px] font-semibold text-violet-300 transition hover:text-violet-200">
              Open console <ArrowRight size={13} />
            </button>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {messages.slice(0, 6).map(msg => (
              <div key={msg.id} className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-white/[0.02]">
                <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-violet-500/20 bg-violet-500/10">
                  <CircleDot size={14} className="text-violet-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-200">{msg.senderId}</span>
                    <span className="text-[10px] text-slate-600">→</span>
                    <span className="text-xs font-medium text-slate-400">{msg.targetId}</span>
                    <EventBadge type="DATA_RECEIVED" />
                  </div>
                  <p className="mt-1 truncate font-mono text-[11px] text-slate-500">{msg.content}</p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-[11px] text-slate-400">{formatTime(msg.timestamp)}</div>
                  <div className="mt-1 text-[10px] text-slate-600">{formatBytes(msg.sizeBytes)}</div>
                </div>
              </div>
            ))}
            {messages.length === 0 && <Empty text="No clipboard messages yet — connect two clients and send text." />}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-blue-400" />
              <span className="panel-title">Connection Status</span>
            </div>
            <span className="chip">{clients.length} active</span>
          </div>
          <div className="space-y-2 p-4">
            {clients.map(client => (
              <div key={client.clientId} className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-600/25 to-blue-600/15 font-mono text-[10px] font-bold text-violet-200">
                  {client.clientId.slice(-3)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-200">{client.clientId}</div>
                  <div className="truncate font-mono text-[10px] text-slate-500">{client.ipAddress}:{client.port}</div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
                    <StatusDot online={client.connected} /> CONNECTED
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-600">{formatTime(client.connectedAt)}</div>
                </div>
              </div>
            ))}
            {clients.length === 0 && <Empty text="No clients connected. Launch Client A and Client B." />}
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Zap size={15} className="text-cyan-400" />
              <span className="panel-title">Transmission Volume</span>
            </div>
            <span className="chip">per minute</span>
          </div>
          <div className="h-56 px-3 py-4">
            {chart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart}>
                  <defs>
                    <linearGradient id="dashGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1B2740" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip contentStyle={{ background: '#0B1120', border: '1px solid #26324d', borderRadius: 12, fontSize: 11 }} />
                  <Area type="monotone" dataKey="messages" stroke="#A78BFA" strokeWidth={2} fill="url(#dashGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <Empty text="Traffic chart will populate after the first message." />}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Clock3 size={15} className="text-amber-400" />
              <span className="panel-title">Live Event Feed</span>
            </div>
            <span className="chip">{allEvents.length} recorded</span>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {allEvents.slice(0, 6).map(event => (
              <div key={event.id} className="flex items-center gap-3 px-5 py-3">
                <span className="font-mono text-[10px] text-slate-600">{formatTime(event.timestamp)}</span>
                <EventBadge type={event.eventType} />
                <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400">{event.description}</span>
              </div>
            ))}
            {allEvents.length === 0 && <Empty text="Waiting for server events..." />}
          </div>
        </section>
      </div>
    </div>
  )
}

function MiniStat({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">
        <Icon size={13} /> {label}
      </div>
      <div className={`mt-2 font-mono text-sm font-bold ${tone}`}>{value}</div>
    </div>
  )
}

function Empty({ text }) {
  return <div className="px-5 py-12 text-center text-xs text-slate-600">{text}</div>
}
