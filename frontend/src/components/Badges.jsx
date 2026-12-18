const eventTone = {
  CONNECTION_ESTABLISHED: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
  CONNECTION_TERMINATED: 'text-red-300 bg-red-500/10 border-red-500/20',
  DATA_RECEIVED: 'text-blue-300 bg-blue-500/10 border-blue-500/20',
  DATA_SENT: 'text-violet-300 bg-violet-500/10 border-violet-500/20',
  DATA_FORWARDED: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/20',
  SERVER_STARTED: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
  NO_RECIPIENTS: 'text-slate-300 bg-white/5 border-white/10'
}

export function EventBadge({ type }) {
  return (
    <span className={`inline-flex rounded-md border px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-wide ${eventTone[type] || 'text-slate-400 bg-white/5 border-white/10'}`}>
      {type?.replaceAll('_', ' ')}
    </span>
  )
}

export function StatusDot({ online }) {
  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      {online && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-red-400'}`} />
    </span>
  )
}

export function formatTime(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleTimeString('en-GB', { hour12: false })
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
