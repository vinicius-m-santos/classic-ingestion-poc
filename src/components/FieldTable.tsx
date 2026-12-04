import { ScanSearch } from 'lucide-react'
import type { FieldTrace } from '../types'
import { classNames } from '../lib/utils'

interface FieldTableProps {
  traces: FieldTrace[] | null
  healConfidence: number | null
}

const METHOD_TONE: Record<string, string> = {
  primary: 'border-emerald/30 bg-emerald/10 text-emerald',
  structural: 'border-sky/30 bg-sky/10 text-sky',
  'label-pair': 'border-sky/30 bg-sky/10 text-sky',
  regex: 'border-amber/30 bg-amber/10 text-amber',
  derived: 'border-slate-400/30 bg-slate-400/10 text-slate-300',
  none: 'border-line bg-panel-2 text-slate-600',
}

export default function FieldTable({ traces, healConfidence }: FieldTableProps) {
  const list = traces ?? []
  const recovered = list.filter((t) => t.status === 'recovered').length
  const missing = list.filter((t) => t.status === 'missing').length

  return (
    <div className="panel p-3">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <ScanSearch size={14} className="text-amber" />
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">CANONICAL FIELD MAP</h2>
        </div>
        <div className="flex items-center gap-1.5">
          {recovered > 0 && (
            <span className="rounded border border-amber/40 bg-amber/10 px-1.5 py-0.5 mono text-[8.5px] font-semibold text-amber">
              {recovered} HEALED
            </span>
          )}
          {missing > 0 && (
            <span className="rounded border border-rose/40 bg-rose/10 px-1.5 py-0.5 mono text-[8.5px] font-semibold text-rose">
              {missing} MISSING
            </span>
          )}
          {healConfidence !== null && recovered > 0 && (
            <span className="rounded border border-emerald/40 bg-emerald/10 px-1.5 py-0.5 mono text-[8.5px] font-semibold text-emerald">
              {(healConfidence * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {list.length === 0 && (
          <div className="col-span-full rounded-lg border border-dashed border-line bg-panel-2/50 px-3 py-6 text-center mono text-[10px] text-slate-600">
            Run the pipeline to materialize the field map.
          </div>
        )}
        {list.map((trace) => (
          <div
            key={String(trace.key)}
            className={classNames(
              'rounded-lg border px-2 py-1.5',
              trace.status === 'recovered' ? 'border-amber/25 bg-amber/[0.04]' : 'border-line-soft bg-panel-2/60',
            )}
            title={`primary: ${trace.primarySelector}\nhealed: ${trace.healedSelector}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] text-slate-500">{trace.label}</span>
              <span
                className={classNames(
                  'shrink-0 rounded border px-1 py-px mono text-[7.5px] font-semibold uppercase tracking-wider',
                  METHOD_TONE[trace.method] ?? METHOD_TONE.none,
                )}
              >
                {trace.method === 'none' ? '—' : trace.method}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="truncate mono text-[11px] font-medium text-slate-200">{trace.value}</span>
              {trace.status === 'recovered' && <span className="shrink-0 text-[8px] font-bold text-amber">HEALED</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/60 pt-2 mono text-[8.5px] text-slate-600">
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald" /> primary selector</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky" /> structural / label-pair</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber" /> regex heal</span>
        <span className="ml-auto">hover a field for selector trace</span>
      </div>
    </div>
  )
}
