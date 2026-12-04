import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  GitPullRequest,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import type { PipelineRun } from '../types'
import { classNames, copyText, downloadText } from '../lib/utils'

interface HealingPanelProps {
  run: PipelineRun | null
  drifted: boolean
  busy: boolean
  onSimulate: () => void
  onRestore: () => void
  onQueuePr: () => void
  onNotify: (message: string) => void
}

function ConfidenceGauge({ value }: { value: number }) {
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const pct = Math.max(0, Math.min(1, value))
  return (
    <div className="relative h-[68px] w-[68px] shrink-0">
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="4" className="ring-track" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          stroke="#10b981"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 700ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="mono text-[13px] font-bold text-emerald">{(value * 100).toFixed(1)}%</span>
        <span className="mono text-[7px] uppercase tracking-wider text-slate-500">conf</span>
      </div>
    </div>
  )
}

export default function HealingPanel({ run, drifted, busy, onSimulate, onRestore, onQueuePr, onNotify }: HealingPanelProps) {
  const [copied, setCopied] = useState(false)
  const recovered = run?.traces.filter((t) => t.status === 'recovered').length ?? 0
  const total = run?.traces.length ?? 0
  const healthy = total - (run?.failures.length ?? 0)

  const healedFields = useMemo(
    () => (run?.traces ?? []).filter((t) => t.status === 'recovered'),
    [run],
  )

  const copyPatch = async () => {
    if (!run) return
    const ok = await copyText(run.patchText)
    setCopied(ok)
    onNotify(ok ? 'Adapter patch copied — ready to paste into your PR' : 'Clipboard permission denied')
    window.setTimeout(() => setCopied(false), 1500)
  }

  const downloadPatch = () => {
    if (!run) return
    downloadText(`classic-selfheal-${run.id}.patch`, run.patchText, 'text/x-patch')
    onNotify('Self-heal patch downloaded (.patch)')
  }

  return (
    <div className={classNames('panel overflow-hidden', drifted ? 'glow-rose' : '')}>
      <div className="flex items-center justify-between gap-2 border-b border-line/80 px-3 py-2">
        <div className="flex items-center gap-2">
          {drifted ? <ShieldAlert size={14} className="text-rose" /> : <ShieldCheck size={14} className="text-emerald" />}
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">SELF-HEALING DRIFT ENGINE</h2>
        </div>
        <span
          className={classNames(
            'rounded border px-1.5 py-0.5 mono text-[8.5px] font-semibold tracking-wider',
            busy
              ? 'border-amber/40 bg-amber/10 text-amber'
              : drifted
                ? 'border-rose/40 bg-rose/10 text-rose'
                : 'border-emerald/40 bg-emerald/10 text-emerald',
          )}
        >
          {busy ? 'HEALING…' : drifted ? 'DRIFT RECOVERED' : 'ARMED'}
        </span>
      </div>

      <div className="p-3">
        {!drifted && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-emerald/25 bg-emerald/[0.05] p-2.5">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald" />
                <p className="text-[11.5px] font-semibold text-emerald">Primary selector contract healthy</p>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
                {run
                  ? `${healthy}/${total} canonical fields resolved by deterministic selectors in ${(run.stages[0]?.latencyMs ?? 0).toFixed(2)}ms.`
                  : 'Run the pipeline to assert the selector contract against the loaded feed.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {(run?.traces ?? []).slice(0, 6).map((trace) => (
                <div key={String(trace.key)} className="flex items-center justify-between rounded-md border border-line-soft bg-panel-2/60 px-2 py-1">
                  <span className="mono text-[9px] text-slate-500">{trace.primarySelector}</span>
                  <span className="flex items-center gap-1 mono text-[8.5px] text-emerald">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> OK
                  </span>
                </div>
              ))}
              {!run && (
                <div className="col-span-full rounded-md border border-dashed border-line px-2 py-3 text-center mono text-[9px] text-slate-600">
                  selector health pending
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onSimulate}
              disabled={busy}
              className="group flex w-full items-center justify-center gap-2 rounded-xl border border-amber/50 bg-gradient-to-b from-amber/20 to-amber/5 px-4 py-3 text-[13px] font-semibold text-amber transition-all hover:border-amber hover:from-amber/30 hover:to-amber/10 hover:shadow-[0_0_38px_-12px_rgba(245,158,11,0.65)] disabled:cursor-wait disabled:opacity-60"
            >
              <Zap size={16} className="transition-transform group-hover:scale-110" />
              Simulate Dealer Website Redesign (Break CSS Selectors)
              <ArrowRight size={14} className="opacity-60 transition-transform group-hover:translate-x-0.5" />
            </button>
            <p className="text-center mono text-[8.5px] text-slate-600">
              Mutates the loaded DOM in place · auto-runs extraction · 0 dropped listings expected
            </p>
          </div>
        )}

        {drifted && (
          <div className="animate-slide-up space-y-2.5">
            <div className="rounded-lg border border-rose/40 bg-rose/[0.06] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-rose" />
                  <span className="mono text-[10px] font-bold tracking-wide text-rose">SelectorDriftException</span>
                </div>
                <span className="rounded border border-rose/40 bg-rose/10 px-1.5 py-0.5 mono text-[8px] font-bold text-rose">
                  PRIMARY CONTRACT BROKEN
                </span>
              </div>
              <p className="mt-1 text-[10.5px] text-slate-400">
                {run?.failures.length ?? 0} selector groups returned 0 nodes after the CMS redesign.
              </p>
              <div className="mt-1.5 space-y-1">
                {(run?.failures ?? []).slice(0, 4).map((failure, i) => (
                  <div key={`${failure.selector}-${i}`} className="flex items-center justify-between gap-2 rounded border border-rose/15 bg-ink/40 px-2 py-0.5">
                    <span className="truncate mono text-[8.5px] text-rose/90">{failure.selector}</span>
                    <span className="shrink-0 mono text-[8px] text-rose/70">{failure.field} · {failure.matched} nodes</span>
                  </div>
                ))}
                {(run?.failures.length ?? 0) > 4 && (
                  <p className="mono text-[8px] text-rose/60">+{(run?.failures.length ?? 0) - 4} more selector misses</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 py-0.5 text-amber">
              <Sparkles size={12} />
              <span className="mono text-[8.5px] uppercase tracking-[0.2em]">self-healing engine engaged</span>
              <Sparkles size={12} />
            </div>

            <div className="rounded-lg border border-emerald/35 bg-emerald/[0.05] p-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald" />
                    <span className="mono text-[10px] font-bold tracking-wide text-emerald">SELF-HEAL SUCCESSFUL</span>
                  </div>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
                    Structural DOM heuristics + regex anchoring recovered{' '}
                    <span className="font-semibold text-emerald">{recovered}/{total}</span> fields with{' '}
                    <span className="font-semibold text-emerald">0 dropped listings</span>.
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ink/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald/70 to-emerald transition-all duration-700"
                      style={{ width: `${total > 0 ? (recovered / total) * 100 : 0}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {healedFields.slice(0, 8).map((field) => (
                      <span key={String(field.key)} className="rounded border border-emerald/25 bg-emerald/10 px-1 py-px mono text-[7.5px] text-emerald">
                        {field.label}
                      </span>
                    ))}
                    {healedFields.length > 8 && (
                      <span className="rounded border border-emerald/25 bg-emerald/10 px-1 py-px mono text-[7.5px] text-emerald">
                        +{healedFields.length - 8}
                      </span>
                    )}
                  </div>
                </div>
                <ConfidenceGauge value={run?.healConfidence ?? 0} />
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel-2 px-2.5 py-1.5">
                <div className="flex items-center gap-1.5">
                  <GitPullRequest size={12} className="text-amber" />
                  <span className="mono text-[9px] font-semibold tracking-wide text-slate-300">PROPOSED TS ADAPTER PATCH</span>
                  <span className="rounded border border-emerald/30 bg-emerald/10 px-1 py-px mono text-[7.5px] text-emerald">
                    {(run?.healConfidence ?? 0) >= 0.95 ? 'AUTO-PR READY' : 'REVIEW'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={copyPatch}
                    className="rounded border border-line bg-panel p-1 text-slate-400 hover:border-amber/40 hover:text-amber"
                    title="Copy patch"
                  >
                    {copied ? <Check size={11} className="text-emerald" /> : <Copy size={11} />}
                  </button>
                  <button
                    type="button"
                    onClick={downloadPatch}
                    className="rounded border border-line bg-panel p-1 text-slate-400 hover:border-amber/40 hover:text-amber"
                    title="Download .patch"
                  >
                    <Download size={11} />
                  </button>
                  <button
                    type="button"
                    onClick={onQueuePr}
                    className="flex items-center gap-1 rounded border border-amber/40 bg-amber/10 px-1.5 py-1 mono text-[8px] font-semibold text-amber hover:bg-amber/20"
                  >
                    <GitPullRequest size={10} /> QUEUE PR
                  </button>
                </div>
              </div>
              <div className="max-h-[190px] overflow-auto terminal-surface p-2">
                <pre className="mono text-[9px] leading-[15px]">
                  {(run?.patch ?? []).map((line, index) => (
                    <div
                      key={index}
                      className={classNames(
                        'whitespace-pre',
                        line.kind === 'remove'
                          ? 'bg-rose/10 text-rose/90'
                          : line.kind === 'add'
                            ? 'bg-emerald/10 text-emerald/90'
                            : line.kind === 'hunk'
                              ? 'text-sky/80'
                              : 'text-slate-500',
                      )}
                    >
                      {line.text}
                    </div>
                  ))}
                  {(run?.patch.length ?? 0) === 0 && <div className="text-slate-600">No patch required — selector contract intact.</div>}
                </pre>
              </div>
            </div>

            <button
              type="button"
              onClick={onRestore}
              className="w-full rounded-lg border border-line bg-panel-2 px-3 py-2 mono text-[9.5px] font-semibold tracking-wide text-slate-400 transition-colors hover:border-emerald/40 hover:text-emerald"
            >
              RESTORE ORIGINAL DEALER LAYOUT &amp; RE-RUN
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
