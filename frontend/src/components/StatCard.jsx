import { ArrowUpRight } from 'lucide-react'

export default function StatCard({ label, value, sub, icon: Icon, tone = 'purple', delta }) {
  const tones = {
    purple: 'from-violet-500/20 to-violet-500/0 text-violet-300 border-violet-500/20',
    blue: 'from-blue-500/20 to-blue-500/0 text-blue-300 border-blue-500/20',
    cyan: 'from-cyan-500/20 to-cyan-500/0 text-cyan-300 border-cyan-500/20',
    green: 'from-emerald-500/20 to-emerald-500/0 text-emerald-300 border-emerald-500/20',
    amber: 'from-amber-500/20 to-amber-500/0 text-amber-300 border-amber-500/20'
  }
  return (
    <div className="panel group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.12]">
      <div className={`absolute -right-10 -top-12 h-32 w-32 rounded-full bg-gradient-to-br blur-2xl opacity-60 transition group-hover:opacity-100 ${tones[tone]}`} />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</div>
          <div className="mt-3 font-mono text-3xl font-semibold tracking-tight text-white">{value}</div>
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-xl border bg-gradient-to-br ${tones[tone]}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="relative mt-4 flex items-center justify-between text-[11px]">
        <span className="text-slate-500">{sub}</span>
        {delta && <span className="inline-flex items-center gap-1 text-emerald-400"><ArrowUpRight size={12} />{delta}</span>}
      </div>
    </div>
  )
}
