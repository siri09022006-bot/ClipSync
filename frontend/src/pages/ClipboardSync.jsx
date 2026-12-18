import { useState } from 'react'
import {
  Send, Clipboard, Copy, Check, Users, Inbox, History, ArrowDownToLine,
  Terminal, Radio, ShieldAlert, Info
} from 'lucide-react'
import { formatBytes, formatTime } from '../components/Badges'

export default function ClipboardSync({ data, onSend, sending }) {
  const { clients, messages, stats } = data
  const [text, setText] = useState('')
  const [target, setTarget] = useState('ALL')
  const [copied, setCopied] = useState(null)
  const [localLog, setLocalLog] = useState([])

  const send = async () => {
    if (!text.trim()) return
    const ok = await onSend(text, target)
    if (ok) {
      setLocalLog(prev => [{ id: Date.now(), text, target, at: new Date().toISOString() }, ...prev].slice(0, 20))
      setText('')
    }
  }

  const copy = async (item, key) => {
    try {
      await navigator.clipboard.writeText(item.text ?? item.content)
      setCopied(key)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      setCopied(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Send size={15} className="text-violet-400" />
              <span className="panel-title">Compose Transmission</span>
            </div>
            <span className="chip">TCP / JSON frames</span>
          </div>
          <div className="space-y-4 p-5">
            <div>
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Clipboard Content</label>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send() }}
                rows={7}
                placeholder="Type or paste text to synchronize across connected clients..."
                className="input resize-none font-mono text-xs leading-relaxed"
              />
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-600">
                <span>{new TextEncoder().encode(text).length} bytes · Ctrl+Enter to send</span>
                <button onClick={() => setText('')} className="transition hover:text-slate-300">Clear</button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Destination</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <TargetButton active={target === 'ALL'} onClick={() => setTarget('ALL')} label="Send to all" icon={Users} />
                {clients.map(c => (
                  <TargetButton key={c.clientId} active={target === c.clientId} onClick={() => setTarget(c.clientId)}
                    label={c.clientId.replace('CLIENT-', 'Node ')} icon={Radio} />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.05] pt-4">
              <button onClick={send} disabled={sending || !text.trim()} className="btn-primary">
                <Send size={15} /> {sending ? 'Sending...' : 'Send Clipboard'}
              </button>
              <button onClick={() => navigator.clipboard?.readText().then(setText).catch(() => {})} className="btn-ghost">
                <Clipboard size={15} /> Paste from OS
              </button>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-blue-500/15 bg-blue-500/[0.06] p-3 text-[11px] leading-relaxed text-blue-200/70">
              <Info size={14} className="mt-0.5 shrink-0 text-blue-400" />
              Dashboard sends are injected into the Java server through a dedicated local TCP connection.
              Desktop clipboard automation runs in the standalone Java clients.
            </div>
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Inbox size={15} className="text-blue-400" />
              <span className="panel-title">Received Clipboard</span>
            </div>
            <span className="chip">{messages.length} messages</span>
          </div>
          <div className="max-h-[520px] space-y-3 overflow-y-auto p-4">
            {messages.map((msg, index) => (
              <article key={msg.id} className="animate-slide-in rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-violet-500/25">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-violet-500/15 px-2 py-1 font-mono text-[10px] font-bold text-violet-300">{msg.senderId}</span>
                    <span className="text-[10px] text-slate-600">→</span>
                    <span className="rounded-md bg-blue-500/10 px-2 py-1 font-mono text-[10px] font-bold text-blue-300">{msg.targetId}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-600">{formatTime(msg.timestamp)}</span>
                </div>
                <p className="mt-3 max-h-28 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-300">{msg.content}</p>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.04] pt-3">
                  <span className="font-mono text-[10px] text-slate-600">{formatBytes(msg.sizeBytes)} · {msg.id.slice(0, 12)}</span>
                  <button onClick={() => copy(msg, `m-${index}`)} className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-300 transition hover:text-violet-200">
                    {copied === `m-${index}` ? <Check size={12} /> : <Copy size={12} />}
                    {copied === `m-${index}` ? 'Copied' : 'Copy text'}
                  </button>
                </div>
              </article>
            ))}
            {messages.length === 0 && <div className="py-16 text-center text-xs text-slate-600">No synchronized text yet.</div>}
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <History size={15} className="text-amber-400" />
              <span className="panel-title">This Session's Sends</span>
            </div>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {localLog.map(item => (
              <div key={item.id} className="flex items-center gap-3 px-5 py-3">
                <ArrowDownToLine size={13} className="shrink-0 text-emerald-400" />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-400">{item.text}</span>
                <span className="font-mono text-[10px] text-slate-600">{formatTime(item.at)}</span>
              </div>
            ))}
            {localLog.length === 0 && <div className="px-5 py-8 text-center text-xs text-slate-600">Nothing sent from this browser yet.</div>}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <Terminal size={15} className="text-emerald-400" />
              <span className="panel-title">Desktop Client Setup</span>
            </div>
          </div>
          <div className="space-y-3 p-5 font-mono text-[11px]">
            <Command label="Client A">mvn exec:java -Dexec.mainClass=com.clipsync.client.ClipboardClient -Dexec.args="--id A --host 127.0.0.1 --port 5000"</Command>
            <Command label="Client B">mvn exec:java -Dexec.mainClass=com.clipsync.client.ClipboardClient -Dexec.args="--id B --host 127.0.0.1 --port 5000"</Command>
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/15 bg-amber-500/[0.06] p-3 text-amber-200/70">
              <ShieldAlert size={14} className="mt-0.5 shrink-0 text-amber-400" />
              Add <span className="font-mono">--manual</span> if the OS clipboard is blocked.
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function TargetButton({ active, onClick, label, icon: Icon }) {
  return (
    <button onClick={onClick} className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-semibold transition ${
      active ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-white/[0.06] bg-white/[0.02] text-slate-500 hover:text-slate-200'
    }`}>
      <Icon size={13} /> {label}
    </button>
  )
}

function Command({ label, children }) {
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-wider text-slate-600">{label}</div>
      <div className="rounded-lg border border-white/[0.06] bg-[#05070F] p-3 leading-relaxed text-emerald-300/80">{children}</div>
    </div>
  )
}
