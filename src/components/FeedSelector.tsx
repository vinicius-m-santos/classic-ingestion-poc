import { ArrowRight, Car, Gavel, Terminal } from 'lucide-react'
import type { FeedSource } from '../types'
import { classNames } from '../lib/utils'

interface FeedSelectorProps {
  feeds: FeedSource[]
  activeId: string
  busy: boolean
  onSelect: (feed: FeedSource) => void
}

const ACCENT: Record<string, { border: string; text: string; bg: string; icon: typeof Car }> = {
  amber: { border: 'border-amber/50', text: 'text-amber', bg: 'bg-amber/10', icon: Car },
  emerald: { border: 'border-emerald/50', text: 'text-emerald', bg: 'bg-emerald/10', icon: Gavel },
  sky: { border: 'border-sky/50', text: 'text-sky', bg: 'bg-sky/10', icon: Gavel },
  zinc: { border: 'border-slate-400/40', text: 'text-slate-300', bg: 'bg-slate-400/10', icon: Terminal },
}

export default function FeedSelector({ feeds, activeId, busy, onSelect }: FeedSelectorProps) {
  return (
    <div className="panel p-3">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div>
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">FEED SOURCES</h2>
          <p className="mt-0.5 text-[10.5px] text-slate-500">4 preregistered raw payloads · zero API keys</p>
        </div>
        <span className="rounded border border-line bg-panel-2 px-2 py-0.5 mono text-[9.5px] text-slate-500">
          {feeds.length} ONLINE
        </span>
      </div>

      <div className="space-y-2">
        {feeds.map((feed) => {
          const active = feed.id === activeId
          const accent = ACCENT[feed.accent] ?? ACCENT.zinc
          const Icon = accent.icon
          return (
            <button
              key={feed.id}
              type="button"
              disabled={busy}
              onClick={() => onSelect(feed)}
              className={classNames(
                'group w-full rounded-xl border p-2.5 text-left transition-all duration-200',
                active
                  ? `${accent.border} ${accent.bg} shadow-[0_0_24px_-12px_rgba(245,158,11,0.45)]`
                  : 'border-line-soft bg-panel-2/60 hover:border-line hover:bg-panel-2',
                busy && 'cursor-wait opacity-70',
              )}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className={classNames(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                    active ? `${accent.border} ${accent.bg} ${accent.text}` : 'border-line bg-panel text-slate-500',
                  )}
                >
                  <Icon size={15} strokeWidth={1.8} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={classNames('mono text-[11px] font-bold', active ? accent.text : 'text-slate-400')}>
                        {feed.code}
                      </span>
                      <span className="text-[12px] font-semibold text-slate-200">{feed.label}</span>
                    </div>
                    {active ? (
                      <span className={classNames('mono text-[8.5px] font-bold tracking-wider', accent.text)}>LOADED</span>
                    ) : (
                      <ArrowRight size={12} className="text-slate-600 transition-transform group-hover:translate-x-0.5" />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">{feed.vehicle}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-line bg-ink/60 px-1.5 py-px mono text-[8.5px] uppercase tracking-wider text-slate-400">
                      {feed.channel}
                    </span>
                    <span
                      className={classNames(
                        'rounded border px-1.5 py-px mono text-[8.5px] uppercase tracking-wider',
                        feed.identifierKind === 'CHASSIS'
                          ? 'border-sky/30 bg-sky/10 text-sky'
                          : feed.identifierKind === 'VIN-17'
                            ? 'border-emerald/30 bg-emerald/10 text-emerald'
                            : 'border-slate-500/30 bg-slate-500/10 text-slate-400',
                      )}
                    >
                      {feed.identifierKind}
                    </span>
                    <span className="truncate mono text-[8.5px] text-slate-500">{feed.identifierPreview}</span>
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
