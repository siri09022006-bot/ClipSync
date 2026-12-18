import { useMemo, useState } from 'react'
import {
  Monitor, Search, Filter, ArrowDownLeft, ArrowUpRight, Server,
  FileText, X, Radio, Info, Activity, Download, ArrowLeftRight
} from 'lucide-react'
import { EventBadge, formatBytes, formatTime } from '../components/Badges'

const directions = ['ALL', 'INBOUND', 'OUTBOUND', 'BROADCAST', 'SYSTEM']
const types = ['ALL', 'CONNECTION_ESTABLISHED', 'CONNECTION_TERMINATED', 'DATA_RECEIVED', 'DATA_SENT', 'DATA_FORWARDED', 'SERVER_STARTED', 'NO_RECIPIENTS']

export default function NetworkMonitor({ data, wsConnected }) {
  const { allEvents, stats } = data
  const [query, setQuery] = useState('')
  const [direction, setDirection] = useState('ALL')
  const [type, setType] = useState('ALL')
  const [selected, setSelected] = useState(null)

  const filtered = useMemo(() => allEvents.filter(e => {
    const q = query.toLowerCase()
    const matchesQuery = !q || [e.eventType, e.description, e.sourceIp, e.destinationIp, e.clientId]
      .some(v => String(v ?? '').toLowerCase().includes(q))
    return matchesQuery && (direction === 'ALL' || e.direction === direction) && (type === 'ALL' || e.eventType === type)
  }), [allEvents, query, direction, type])

  const exportCsv = () => {
    const header = 'timestamp,sourceIp,destinationIp,sourcePort,destinationPort,protocol,messageSize,direction,eventType,description\n'
    const rows = filtered.map(e => [e.timestamp, e.sourceIp, e.destinationIp, e.sourcePort, e.destinationPort, e.protocol, e.messageSize, e.direction, e.eventType, `"${e.description}"`].join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([header + rows], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'clipsync-events.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="panel flex flex-wrap items-center gap-4 border-amber-500/15 bg-gradient-to-r from-amber-500/[0.06] to-transparent p-4">
        <Info size={18} className="shrink-0 text-amber-400" />
        <p className="min-w-[280px] flex-1 text-[11px] leading-relaxed text-amber-100/70">
          <span className="font-semibold text-amber-200">Application-level events only.</span> These records are emitted by the Java server
          at the application layer. They are <span className="font-semibold">not</span> raw IP packets and are not a Wireshark capture.
          Use Wireshark with <span className="font-mono text-amber-200">tcp.port == 5000</span> to inspect actual frames.
        </p>
        <span className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[10px] font-bold ${wsConnected ? 'border-blue-500/25 bg-blue-500/10 text-blue-300' : 'border-white/10 bg-white/5 text-slate-500'}`}>
          <Radio size={12} /> {wsConnected ? 'LIVE WS STREAM' : 'POLLING ONLY'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Counter icon={Activity} label="Total Events" value={allEvents.length} tone="text-violet-300" />
        <Counter icon={ArrowDownLeft} label="Server Inbound" value={stats?.inboundEvents ?? 0} tone="text-blue-300" />
        <Counter icon={ArrowUpRight} label="Server Outbound" value={stats?.outboundEvents ?? 0} tone="text-cyan-300" />
        <Counter icon={ArrowLeftRight} label="Accepted Connections" value={stats?.totalConnections ?? 0} tone="text-emerald-300" />
      </div>

      <section className="panel overflow-hidden">
        <div className="panel-header flex-wrap">
          <div className="flex items-center gap-2">
            <Monitor size={15} className="text-violet-400" />
            <span className="panel-title">Live Transmission Log</span>
            <span className="chip">{filtered.length} shown</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter events..."
                className="w-44 rounded-lg border border-white/[0.06] bg-[#070B16] py-2 pl-8 pr-3 text-[11px] text-slate-200 outline-none focus:border-violet-500/40" />
            </div>
            <Select icon={Filter} value={direction} onChange={setDirection} options={directions} />
            <Select icon={FileText} value={type} onChange={setType} options={types} />
            <button onClick={exportCsv} className="btn-ghost !px-3 !py-2 text-[11px]"><Download size={13} /> CSV</button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse">
            <thead className="border-b border-white/[0.05] bg-white/[0.015]">
              <tr>
                <th className="table-head">Timestamp</th>
                <th className="table-head">Source IP</th>
                <th className="table-head">Destination IP</th>
                <th className="table-head">Src Port</th>
                <th className="table-head">Dst Port</th>
                <th className="table-head">Protocol</th>
                <th className="table-head">Size</th>
                <th className="table-head">Direction</th>
                <th className="table-head">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.035]">
              {filtered.map(event => (
                <tr key={event.id} onClick={() => setSelected(event)}
                  className={`cursor-pointer transition hover:bg-violet-500/[0.05] ${selected?.id === event.id ? 'bg-violet-500/[0.07]' : ''}`}>
                  <td className="table-cell font-mono text-[10px] text-slate-500">{formatTime(event.timestamp)}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-300">{event.sourceIp}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-300">{event.destinationIp}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{event.sourcePort}</td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{event.destinationPort}</td>
                  <td className="table-cell"><span className="rounded bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300">{event.protocol}</span></td>
                  <td className="table-cell font-mono text-[11px] text-slate-400">{formatBytes(event.messageSize)}</td>
                  <td className="table-cell"><DirectionBadge direction={event.direction} /></td>
                  <td className="table-cell">
                    <div className="flex max-w-md items-center gap-2">
                      <EventBadge type={event.eventType} />
                      <span className="truncate text-[11px] text-slate-400">{event.description}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="py-16 text-center text-xs text-slate-600">No events match the active filters.</div>}
        </div>
      </section>

      {selected && (
        <section className="panel animate-slide-in overflow-hidden border-violet-500/20">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-violet-400" />
              <span className="panel-title">Event Details</span>
              <EventBadge type={selected.eventType} />
            </div>
            <button onClick={() => setSelected(null)} className="text-slate-500 transition hover:text-white"><X size={16} /></button>
          </div>
          <div className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Event ID" value={selected.id} mono />
            <Detail label="Timestamp" value={new Date(selected.timestamp).toLocaleString()} mono />
            <Detail label="Client" value={selected.clientId} mono />
            <Detail label="Protocol" value={selected.protocol} mono />
            <Detail label="Source" value={`${selected.sourceIp}:${selected.sourcePort}`} mono />
            <Detail label="Destination" value={`${selected.destinationIp}:${selected.destinationPort}`} mono />
            <Detail label="Payload Size" value={formatBytes(selected.messageSize)} mono />
            <Detail label="Direction" value={selected.direction} mono />
            <div className="sm:col-span-2 lg:col-span-4 rounded-xl border border-white/[0.06] bg-[#070B16] p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Description</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{selected.description}</p>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-600">
                This entry was generated in Java from socket read/write operations. It describes an application message,
                not an individual network frame, TCP segment or acknowledgement.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

function Counter({ icon: Icon, label, value, tone }) {
  return (
    <div className="panel flex items-center gap-4 p-5">
      <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/[0.06] bg-white/[0.03]"><Icon size={17} className={tone} /></div>
      <div><div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div><div className={`mt-1 font-mono text-2xl font-semibold ${tone}`}>{value}</div></div>
    </div>
  )
}

function DirectionBadge({ direction }) {
  const map = {
    INBOUND: 'text-blue-300 border-blue-500/20 bg-blue-500/10',
    OUTBOUND: 'text-violet-300 border-violet-500/20 bg-violet-500/10',
    BROADCAST: 'text-cyan-300 border-cyan-500/20 bg-cyan-500/10',
    SYSTEM: 'text-amber-300 border-amber-500/20 bg-amber-500/10'
  }
  return <span className={`rounded-md border px-2 py-1 font-mono text-[9px] font-bold ${map[direction] || 'border-white/10 bg-white/5 text-slate-400'}`}>{direction}</span>
}

function Select({ icon: Icon, value, onChange, options }) {
  return (
    <div className="relative">
      <Icon size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
      <select value={value} onChange={e => onChange(e.target.value)}
        className="max-w-[190px] appearance-none rounded-lg border border-white/[0.06] bg-[#070B16] py-2 pl-7 pr-6 text-[11px] text-slate-300 outline-none focus:border-violet-500/40">
        {options.map(o => <option key={o} value={o}>{o.replaceAll('_', ' ')}</option>)}
      </select>
    </div>
  )
}

function Detail({ label, value, mono }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">{label}</div>
      <div className={`mt-1.5 break-all text-xs text-slate-300 ${mono ? 'font-mono' : ''}`}>{value}</div>
    </div>
  )
}
