import { AlertTriangle, CheckCircle2, Loader2, Workflow, XCircle } from 'lucide-react'
import type { Stage } from '../types'
import { classNames } from '../lib/utils'

interface StageRailProps {
  stages: Stage[] | null
  busy: boolean
  totalLatency: number | null
  mode: 'normal' | 'drift'
}

const TONE = {
  idle: { border: 'border-line', bg: 'bg-panel-2', text: 'text-slate-500', icon: 'text-slate-600' },
  running: { border: 'border-amber/40', bg: 'bg-amber/5', text: 'text-amber', icon: 'text-amber' },
  success: { border: 'border-emerald/35', bg: 'bg-emerald/5', text: 'text-emerald', icon: 'text-emerald' },
  warning: { border: 'border-amber/40', bg: 'bg-amber/5', text: 'text-amber', icon: 'text-amber' },
  error: { border: 'border-rose/45', bg: 'bg-rose/5', text: 'text-rose', icon: 'text-rose' },
}

function StageIcon({ status }: { status: Stage['status'] }) {
  const cls = TONE[status].icon
  if (status === 'running') return <Loader2 size={15} className={classNames(cls, 'animate-spin')} />
  if (status === 'success') return <CheckCircle2 size={15} className={cls} />
  if (status === 'warning') return <AlertTriangle size={15} className={cls} />
  if (status === 'error') return <XCircle size={15} className={cls} />
  return <span className="h-2 w-2 rounded-full border border-slate-600" />
}

export default function StageRail({ stages, busy, totalLatency, mode }: StageRailProps) {
  const items: Stage[] =
    stages ??
    [
      { id: 1, name: 'Deterministic Extraction', description: 'CSS selector contract', status: 'idle', latencyMs: null, detail: 'Awaiting run' },
      { id: 2, name: 'Factory Decode', description: 'NHTSA vPIC live API', status: 'idle', latencyMs: null, detail: 'Awaiting run' },
      { id: 3, name: 'Schema Validation & Self-Heal', description: 'Canonical v2 contract', status: 'idle', latencyMs: null, detail: 'Awaiting run' },
    ]

  return (
    <div className="panel p-3">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Workflow size={14} className="text-amber" />
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">PIPELINE TELEMETRY</h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={classNames(
              'rounded border px-1.5 py-0.5 mono text-[8.5px] font-semibold tracking-wider',
              mode === 'drift' ? 'border-rose/40 bg-rose/10 text-rose' : 'border-emerald/40 bg-emerald/10 text-emerald',
            )}
          >
            {mode === 'drift' ? 'DRIFT MODE' : 'NORMAL MODE'}
          </span>
          <span className="mono text-[9.5px] text-slate-500">{totalLatency === null ? '—' : `${totalLatency.toFixed(1)}ms`}</span>
        </div>
      </div>

      <div className="space-y-1.5">
        {items.map((stage, index) => {
          const tone = TONE[stage.status]
          return (
            <div key={stage.id} className="relative">
              {index < items.length - 1 && (
                <div
                  className={classNames(
                    'absolute left-[13px] top-[34px] h-[22px] w-px',
                    stage.status === 'success' ? 'bg-emerald/30' : 'bg-line',
                  )}
                />
              )}
              <div className={classNames('relative rounded-lg border px-2.5 py-2 transition-colors', tone.border, tone.bg)}>
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                    <StageIcon status={stage.status} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className={classNames('mono text-[8.5px] font-bold', tone.text)}>S{stage.id}</span>
                        <span className="truncate text-[11.5px] font-semibold text-slate-200">{stage.name}</span>
                      </div>
                      <span className={classNames('shrink-0 mono text-[9px] tabular-nums', tone.text)}>
                        {stage.latencyMs === null ? (busy && stage.status === 'running' ? '···' : '—') : `${stage.latencyMs.toFixed(stage.latencyMs < 10 ? 2 : 1)} ms`}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate mono text-[9px] text-slate-500">{stage.description}</p>
                    <p className={classNames('mt-1 text-[10px] leading-snug', stage.status === 'error' ? 'text-rose/90' : 'text-slate-400')}>
                      {stage.detail}
                    </p>
                  </div>
                </div>
                {stage.status === 'running' && (
                  <div className="absolute inset-x-0 bottom-0 h-px overflow-hidden">
                    <div className="h-px w-full shimmer" />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
