import {
  BarChart3, TrendingUp, TrendingDown, Users, Database, PieChart,
  Activity, Clock3, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell, Pie
} from 'recharts'
import { formatBytes } from '../components/Badges'

const tooltipStyle = { background: '#0B1120', border: '1px solid #26324d', borderRadius: 12, fontSize: 11 }

export default function Analytics({ data }) {
  const { analytics, allEvents, clients, stats, messages } = data
  const traffic = (analytics?.trafficOverTime || []).map(p => ({
    time: p.time?.slice(11, 16) || p.time,
    messages: p.messages,
    bytes: p.bytes
  }))
  const activity = analytics?.clientActivity || []
  const eventCounts = Object.entries(analytics?.eventTypeCounts || {}).map(([name, value]) => ({ name: name.replaceAll('_', ' '), value }))
  const pieColors = ['#8B5CF6', '#3B82F6', '#22D3EE', '#34D399', '#FBBF24', '#F87171']
  const totalBytes = stats?.bytesTransferred || 0
  const avg = messages.length ? Math.round(totalBytes / messages.length) : 0

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={TrendingUp} label="Messages Transmitted" value={stats?.messagesSent ?? 0} sub="since server start" tone="text-violet-300" />
        <Kpi icon={Database} label="Bytes Transferred" value={formatBytes(totalBytes)} sub={`avg ${formatBytes(avg)} / msg`} tone="text-blue-300" />
        <Kpi icon={ArrowDownRight} label="Server Ingress" value={stats?.messagesReceived ?? 0} sub="clipboard frames read" tone="text-cyan-300" />
        <Kpi icon={ArrowUpRight} label="Server Egress" value={stats?.outboundEvents ?? 0} sub="forwarded events" tone="text-emerald-300" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2"><BarChart3 size={15} className="text-violet-400" /><span className="panel-title">Messages Transmitted Over Time</span></div>
            <span className="chip">per minute</span>
          </div>
          <div className="h-72 p-4">
            {traffic.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={traffic}>
                  <defs>
                    <linearGradient id="msgGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.55} /><stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1B2740" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="messages" stroke="#A78BFA" strokeWidth={2.5} fill="url(#msgGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <Placeholder label="No transmission data recorded yet" />}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2"><Database size={15} className="text-blue-400" /><span className="panel-title">Bytes Transferred</span></div>
          </div>
          <div className="h-72 p-4">
            {traffic.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={traffic}>
                  <CartesianGrid stroke="#1B2740" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="bytes" stroke="#22D3EE" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <Placeholder label="No byte counters yet" />}
          </div>
        </section>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr_0.9fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2"><Users size={15} className="text-cyan-400" /><span className="panel-title">Client Activity</span></div>
          </div>
          <div className="h-60 p-4">
            {activity.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activity}>
                  <CartesianGrid stroke="#1B2740" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="clientId" tick={{ fill: '#64748B', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="sent" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Placeholder label="Connect clients to see activity" />}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2"><PieChart size={15} className="text-emerald-400" /><span className="panel-title">Event Distribution</span></div>
          </div>
          <div className="flex h-60 items-center p-4">
            {eventCounts.length ? (
              <>
                <div className="h-full w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={eventCounts} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3}>
                        {eventCounts.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-1/2 space-y-2">
                  {eventCounts.map((e, i) => (
                    <div key={e.name} className="flex items-center gap-2 text-[10px]">
                      <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: pieColors[i % pieColors.length] }} />
                      <span className="min-w-0 flex-1 truncate text-slate-400">{e.name}</span>
                      <span className="font-mono text-slate-300">{e.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <Placeholder label="No events recorded" />}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2"><Activity size={15} className="text-amber-400" /><span className="panel-title">Traffic Statistics</span></div>
          </div>
          <div className="space-y-1 p-4">
            <StatRow label="Total connections" value={stats?.totalConnections ?? 0} />
            <StatRow label="Disconnections" value={stats?.totalDisconnections ?? 0} />
            <StatRow label="Active sockets" value={clients.length} />
            <StatRow label="Recorded events" value={allEvents.length} />
            <StatRow label="Payload transferred" value={formatBytes(totalBytes)} />
            <StatRow label="Avg payload / message" value={formatBytes(avg)} />
            <StatRow label="Unique clients" value={new Set(allEvents.map(e => e.clientId)).size} />
          </div>
        </section>
      </div>

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div className="flex items-center gap-2"><Clock3 size={15} className="text-violet-400" /><span className="panel-title">Connection History</span></div>
          <span className="chip">server session</span>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {allEvents.filter(e => e.eventType.includes('CONNECTION')).slice(0, 8).map(e => (
            <div key={e.id} className="flex items-center gap-3 px-5 py-3">
              <span className={`grid h-7 w-7 place-items-center rounded-lg ${e.eventType.includes('ESTABLISHED') ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`}>
                {e.eventType.includes('ESTABLISHED') ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              </span>
              <span className="font-mono text-[10px] text-slate-600">{new Date(e.timestamp).toLocaleString()}</span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400">{e.description}</span>
              <span className="font-mono text-[10px] text-slate-600">{e.clientId}</span>
            </div>
          ))}
          {allEvents.filter(e => e.eventType.includes('CONNECTION')).length === 0 && <Placeholder label="No connection events yet" />}
        </div>
      </section>
    </div>
  )
}

function Kpi({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
        <Icon size={16} className={tone} />
      </div>
      <div className={`mt-3 font-mono text-2xl font-semibold ${tone}`}>{value}</div>
      <div className="mt-1 text-[10px] text-slate-600">{sub}</div>
    </div>
  )
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-lg px-2 py-2.5 transition hover:bg-white/[0.02]">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className="font-mono text-[11px] font-semibold text-slate-200">{value}</span>
    </div>
  )
}

function Placeholder({ label }) {
  return <div className="grid h-full place-items-center text-xs text-slate-600">{label}</div>
}
