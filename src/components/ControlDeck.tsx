import { Activity, Car, Gauge, Play, RotateCcw, ShieldCheck, Trash2, Zap } from 'lucide-react'
import type { FeedSource, PipelineRun } from '../types'
import { classNames } from '../lib/utils'

interface ControlDeckProps {
  feed: FeedSource
  run: PipelineRun | null
  busy: boolean
  drifted: boolean
  dirty: boolean
  onRun: () => void
  onSimulate: () => void
  onRestore: () => void
}

export default function ControlDeck({ feed, run, busy, drifted, dirty, onRun, onSimulate, onRestore }: ControlDeckProps) {
  const healthy = run ? run.traces.length - run.failures.length : null
  const total = run?.traces.length ?? 0
  const healed = run ? run.traces.filter((t) => t.status === 'recovered').length : 0
  const confidence = run ? (run.healConfidence * 100).toFixed(1) : null
  const dropped = run?.payload.ingestion.droppedListings ?? 0

  return (
    <div className="panel mb-4 overflow-hidden">
      <div className="flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber/30 bg-amber/10 text-amber">
            <Car size={20} strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 mono text-[9px] font-bold text-amber">
                FEED {feed.code}
              </span>
              <span className="mono text-[10.5px] text-slate-400">{feed.provider}</span>
              <span className="rounded border border-line bg-panel-2 px-1.5 py-0.5 mono text-[8px] uppercase tracking-wider text-slate-500">
                {feed.channel}
              </span>
              <span
                className={classNames(
                  'rounded border px-1.5 py-0.5 mono text-[8px] uppercase tracking-wider',
                  feed.identifierKind === 'CHASSIS' ? 'border-sky/30 bg-sky/10 text-sky' : 'border-emerald/30 bg-emerald/10 text-emerald',
                )}
              >
                {feed.identifierKind}
              </span>
              {dirty && (
                <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 mono text-[8px] font-semibold text-amber">
                  UNSAVED EDITS
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-[15px] font-semibold text-slate-100">{feed.vehicle}</p>
            <p className="mono text-[9.5px] text-slate-500">
              {run ? `run ${run.id} · ${run.identifierType.toUpperCase()} · ${run.payload.source.capturedAt.slice(11, 19)}Z` : 'awaiting first run'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRun}
            disabled={busy}
            className="group flex items-center gap-2 rounded-xl border border-amber/60 bg-gradient-to-b from-amber to-amber/80 px-4 py-2.5 text-[12px] font-bold text-ink shadow-[0_8px_24px_-12px_rgba(245,158,11,0.9)] transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
          >
            <Play size={14} fill="currentColor" className="transition-transform group-hover:translate-x-0.5" />
            {busy ? 'RUNNING…' : 'RUN PIPELINE'}
          </button>

          <button
            type="button"
            onClick={onSimulate}
            disabled={busy}
            className={classNames(
              'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[12px] font-semibold transition-all disabled:cursor-wait disabled:opacity-60',
              drifted
                ? 'border-emerald/50 bg-emerald/10 text-emerald hover:bg-emerald/20'
                : 'border-rose/50 bg-rose/10 text-rose hover:bg-rose/20 hover:shadow-[0_0_30px_-12px_rgba(244,63,94,0.7)]',
            )}
          >
            <Zap size={14} />
            {drifted ? 'RE-RUN SELF-HEAL' : 'BREAK SELECTORS'}
          </button>

          <button
            type="button"
            onClick={onRestore}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2.5 text-[11.5px] font-semibold text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-200 disabled:opacity-50"
          >
            <RotateCcw size={13} />
            RESTORE
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-line/70 bg-line/40 md:grid-cols-4">
        <div className="flex items-center gap-2 bg-panel-2/80 px-3 py-2">
          <ShieldCheck size={13} className={healthy === total && total > 0 ? 'text-emerald' : 'text-amber'} />
          <div>
            <p className="mono text-[7.5px] uppercase tracking-[0.15em] text-slate-600">selector contract</p>
            <p className="mono text-[10.5px] font-semibold text-slate-200">
              {run ? `${healthy}/${total} matched` : 'not asserted'}
              {run && run.failures.length > 0 && <span className="ml-1 text-rose">· {run.failures.length} drift</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-panel-2/80 px-3 py-2">
          <Gauge size={13} className="text-emerald" />
          <div>
            <p className="mono text-[7.5px] uppercase tracking-[0.15em] text-slate-600">self-heal confidence</p>
            <p className="mono text-[10.5px] font-semibold text-emerald">{confidence ? `${confidence}%` : '—'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-panel-2/80 px-3 py-2">
          <Trash2 size={13} className={dropped === 0 ? 'text-emerald' : 'text-rose'} />
          <div>
            <p className="mono text-[7.5px] uppercase tracking-[0.15em] text-slate-600">dropped listings</p>
            <p className={classNames('mono text-[10.5px] font-semibold', dropped === 0 ? 'text-emerald' : 'text-rose')}>
              {run ? dropped : '—'} · {run ? `${healed} healed` : '—'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-panel-2/80 px-3 py-2">
          <Activity size={13} className="text-sky" />
          <div>
            <p className="mono text-[7.5px] uppercase tracking-[0.15em] text-slate-600">round-trip latency</p>
            <p className="mono text-[10.5px] font-semibold text-slate-200">
              {run ? `${run.totalLatencyMs.toFixed(0)}ms` : '—'}
              {run?.nhtsa && <span className="ml-1 text-slate-500">· API {run.nhtsa.latencyMs.toFixed(0)}ms</span>}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
