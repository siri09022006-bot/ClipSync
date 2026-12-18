import { Network, Clock3, Send, Inbox, Power, ShieldCheck, Activity } from 'lucide-react'
import { formatBytes, formatTime, StatusDot } from '../components/Badges'
import { api } from '../api'

export default function Devices({ data, refresh }) {
  const { clients, stats } = data
  const remove = async id => {
    try { await api.disconnectClient(id); refresh() } catch {}
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Network} label="Connected Devices" value={clients.length} tone="text-violet-300" />
        <Metric icon={Activity} label="Total Connections" value={stats?.totalConnections ?? 0} tone="text-blue-300" />
        <Metric icon={Power} label="Disconnections" value={stats?.totalDisconnections ?? 0} tone="text-red-300" />
        <Metric icon={ShieldCheck} label="Unique Endpoints" value={new Set(clients.map(c => c.ipAddress)).size} tone="text-emerald-300" />
      </div>

      <section className="panel overflow-hidden">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <Network size={15} className="text-violet-400" />
            <span className="panel-title">Connected Device Registry</span>
          </div>
          <span className="chip">live socket state</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse">
            <thead className="border-b border-white/[0.05] bg-white/[0.015]">
              <tr>
                <th className="table-head">Client ID</th>
                <th className="table-head">IP Address</th>
                <th className="table-head">Status</th>
                <th className="table-head">Connection Time</th>
                <th className="table-head">Last Activity</th>
                <th className="table-head">Sent</th>
                <th className="table-head">Received</th>
                <th className="table-head">Traffic</th>
                <th className="table-head" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {clients.map(c => (
                <tr key={c.clientId} className="transition hover:bg-white/[0.02]">
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-violet-600/25 to-blue-600/15 font-mono text-[9px] font-bold text-violet-200">
                        {c.clientId.slice(-3)}
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-200">{c.clientId}</span>
                    </div>
                  </td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{c.ipAddress}:{c.port}</td>
                  <td className="table-cell">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
                      <StatusDot online={c.connected} /> {c.connected ? 'CONNECTED' : 'OFFLINE'}
                    </span>
                  </td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{formatTime(c.connectedAt)}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{formatTime(c.lastActivity)}</td>
                  <td className="table-cell font-mono text-[11px] text-violet-300">{c.messagesSent}</td>
                  <td className="table-cell font-mono text-[11px] text-blue-300">{c.messagesReceived}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{formatBytes(c.bytesSent + c.bytesReceived)}</td>
                  <td className="table-cell">
                    <button onClick={() => remove(c.clientId)} title="Disconnect client"
                      className="rounded-lg border border-white/[0.06] p-1.5 text-slate-500 transition hover:border-red-500/30 hover:text-red-300">
                      <Power size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {clients.length === 0 && <div className="py-16 text-center text-xs text-slate-600">No devices currently connected to port 5000.</div>}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <InfoCard icon={Clock3} title="Connection Lifetime" value="Tracked per socket" body="Connection time is captured when the TCP accept completes and reset on disconnect." />
        <InfoCard icon={Send} title="Outbound Counters" value="Per-client sent" body="Counts messages written by the server to each socket, including acknowledgements." />
        <InfoCard icon={Inbox} title="Inbound Counters" value="Per-client received" body="Counts clipboard frames read from each socket by the Java server." />
      </div>
    </div>
  )
}

function Metric({ icon: Icon, label, value, tone }) {
  return (
    <div className="panel flex items-center gap-4 p-5">
      <div className="grid h-11 w-11 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.03]">
        <Icon size={18} className={tone} />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className={`mt-1 font-mono text-2xl font-semibold ${tone}`}>{value}</div>
      </div>
    </div>
  )
}

function InfoCard({ icon: Icon, title, value, body }) {
  return (
    <div className="panel p-5">
      <Icon size={16} className="text-violet-400" />
      <h3 className="mt-3 text-sm font-semibold text-slate-200">{title}</h3>
      <div className="mt-1 font-mono text-[11px] text-violet-300">{value}</div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{body}</p>
    </div>
  )
}
