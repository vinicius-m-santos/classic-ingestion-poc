import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, Cpu, Radio, ShieldCheck, Timer } from 'lucide-react'
import type { PipelineRun } from '../types'
import { classNames, nowTime } from '../lib/utils'

interface TopBarProps {
  busy: boolean
  drifted: boolean
  run: PipelineRun | null
}

export default function TopBar({ busy, drifted, run }: TopBarProps) {
  const [clock, setClock] = useState(() => nowTime())

  useEffect(() => {
    const timer = window.setInterval(() => setClock(nowTime()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const status = busy
    ? { label: 'PIPELINE RUNNING', tone: 'text-amber', dot: 'bg-amber', ring: 'border-amber/40 bg-amber/10' }
    : drifted
      ? { label: 'DRIFT DETECTED · HEALED', tone: 'text-rose', dot: 'bg-rose', ring: 'border-rose/40 bg-rose/10' }
      : { label: 'ALL SYSTEMS NOMINAL', tone: 'text-emerald', dot: 'bg-emerald', ring: 'border-emerald/40 bg-emerald/10' }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber/30 bg-amber/10 text-amber">
            <Cpu size={20} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-amber/40 bg-amber/10 px-2 py-0.5 mono text-[10px] font-semibold tracking-[0.16em] text-amber">
                CLASSIC.COM // ACQUISITION PIPELINE POC
              </span>
              <span className="mono text-[10px] tracking-[0.14em] text-slate-500">v2.4.1</span>
            </div>
            <h1 className="mt-1 truncate text-[17px] font-semibold tracking-tight text-slate-100 sm:text-xl">
              Self-Healing Ingestion &amp; Enrichment Engine
            </h1>
            <p className="mono mt-0.5 text-[10.5px] tracking-wide text-slate-500">
              dealer + auction feeds → deterministic extraction → live NHTSA vPIC → canonical upsert
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-2 rounded-lg border border-line bg-panel/70 px-3 py-2 md:flex">
            <Radio size={13} className="text-emerald" />
            <span className="mono text-[10px] text-slate-400">
              vpic.nhtsa.dot.gov <span className="text-emerald">● LIVE</span>
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-line bg-panel/70 px-3 py-2">
            <Timer size={13} className="text-slate-500" />
            <span className="mono text-[10px] text-slate-400">
              {run ? `${run.totalLatencyMs.toFixed(0)}ms` : '—'}
            </span>
          </div>

          <div className={classNames('flex items-center gap-2 rounded-lg px-3 py-2', status.ring)}>
            <span className={classNames('status-pulse relative flex h-2 w-2 rounded-full', status.dot, status.tone)} />
            <Activity size={13} className={status.tone} />
            <span className={classNames('mono text-[10px] font-semibold tracking-[0.1em]', status.tone)}>{status.label}</span>
          </div>

          <div className="hidden items-center gap-2 rounded-lg border border-line bg-panel/70 px-3 py-2 sm:flex">
            {drifted ? <AlertTriangle size={13} className="text-rose" /> : <ShieldCheck size={13} className="text-emerald" />}
            <span className="mono text-[10px] text-slate-400">{drifted ? 'HEAL ACTIVE' : 'CONTRACT LOCKED'}</span>
          </div>

          <div className="rounded-lg border border-line bg-panel/70 px-3 py-2">
            <span className="mono text-[10px] tabular-nums text-slate-400">{clock} UTC</span>
          </div>
        </div>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-amber/30 to-transparent" />
    </header>
  )
}
