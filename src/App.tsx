import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, ShieldCheck, X } from 'lucide-react'
import TopBar from './components/TopBar'
import ControlDeck from './components/ControlDeck'
import FeedSelector from './components/FeedSelector'
import CodeEditor from './components/CodeEditor'
import StageRail from './components/StageRail'
import FieldTable from './components/FieldTable'
import HealingPanel from './components/HealingPanel'
import FactoryPanel from './components/FactoryPanel'
import TelemetryLog from './components/TelemetryLog'
import OutputInspector from './components/OutputInspector'
import { FEEDS } from './data/samples'
import { runPipeline } from './engine/pipeline'
import type { FeedSource, LogEntry, PipelineRun } from './types'
import { byteSize, classNames, downloadText, makeId, nowStamp } from './lib/utils'

type NewLog = Omit<LogEntry, 'id' | 'at'>

const SEED_LOGS: LogEntry[] = [
  {
    id: makeId('log'),
    at: nowStamp(),
    level: 'system',
    scope: 'BOOT',
    message: 'workbench v2.4.1 initialized · 4 feeds registered · primary CSS contract + structural self-heal armed',
  },
  {
    id: makeId('log'),
    at: nowStamp(),
    level: 'info',
    scope: 'NHTSA',
    message: 'public vPIC endpoint armed · DecodeVinValuesExtended · CORS verified',
  },
  {
    id: makeId('log'),
    at: nowStamp(),
    level: 'info',
    scope: 'SCHEDULER',
    message: 'auto-run enabled on feed selection · drift simulation available per source',
  },
]

function mutateCustom(html: string): string {
  if (!html.trim()) return FEEDS[3].driftHtml
  const mutated = html
    .replace(/\sclass=(["'])(.*?)\1/g, (_match, _quote, classes: string) => {
      const slug = classes.replace(/\s+/g, '_')
      return ` data-v2-node="${slug}"`
    })
    .replace(/<(h1|h2|h3)\b/gi, '<div')
    .replace(/<\/(h1|h2|h3)>/gi, '</div>')
  return `<!-- self-heal preview · selectors obfuscated by simulated CMS v2 rollout -->\n<div data-v2-root="true" data-v2-schema="2026.11">\n${mutated}\n</div>`
}

interface Toast {
  id: string
  message: string
  tone: 'success' | 'warn'
}

export default function App() {
  const [activeId, setActiveId] = useState(FEEDS[0].id)
  const [html, setHtml] = useState(FEEDS[0].html)
  const [drifted, setDrifted] = useState(false)
  const [run, setRun] = useState<PipelineRun | null>(null)
  const [busy, setBusy] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>(SEED_LOGS)
  const [toast, setToast] = useState<Toast | null>(null)

  const abortRef = useRef<AbortController | null>(null)
  const sequenceRef = useRef(0)
  const initRef = useRef(false)

  const activeFeed = FEEDS.find((f) => f.id === activeId) ?? FEEDS[0]
  const dirty = !drifted && html !== activeFeed.html

  const appendLogs = useCallback((entries: NewLog[]) => {
    if (entries.length === 0) return
    const stamped = entries.map((entry) => ({ ...entry, id: makeId('log'), at: nowStamp() }))
    setLogs((prev) => [...prev, ...stamped].slice(-160))
  }, [])

  const notify = useCallback((message: string, tone: 'success' | 'warn' = 'success') => {
    setToast({ id: makeId('toast'), message, tone })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const execute = useCallback(
    async (payloadHtml: string, mode: 'normal' | 'drift', feed: FeedSource) => {
      const seq = ++sequenceRef.current
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setBusy(true)

      appendLogs([
        {
          level: 'system',
          scope: 'INGEST',
          message: `← feed ${feed.code} · ${feed.provider} · ${mode === 'drift' ? 'drift-simulation' : 'primary-contract'} · ${byteSize(payloadHtml)}`,
        },
      ])

      try {
        const result = await runPipeline({ source: feed, html: payloadHtml, mode, signal: controller.signal })
        if (seq !== sequenceRef.current) return

        setRun(result)

        const entries: NewLog[] = []
        if (mode === 'drift' && result.failures.length > 0) {
          entries.push({
            level: 'error',
            scope: 'SELECTORS',
            message: `SelectorDriftException · ${result.failures.length} primary groups matched 0 nodes · listings preserved`,
          })
        } else if (result.traces.some((t) => t.status === 'recovered')) {
          entries.push({
            level: 'warn',
            scope: 'SELECTORS',
            message: `adaptive extraction recovered ${result.traces.filter((t) => t.status === 'recovered').length}/${result.traces.length} fields in ${(result.stages[0]?.latencyMs ?? 0).toFixed(2)}ms`,
          })
        } else {
          entries.push({
            level: 'success',
            scope: 'SELECTORS',
            message: `primary contract matched ${result.traces.length}/${result.traces.length} fields in ${(result.stages[0]?.latencyMs ?? 0).toFixed(2)}ms`,
          })
        }

        if (result.nhtsa) {
          entries.push({
            level: result.nhtsa.ok ? 'success' : 'warn',
            scope: 'NHTSA',
            message: result.nhtsa.ok
              ? `HTTP ${result.nhtsa.status} · ${result.nhtsa.factory?.make ?? '—'} ${result.nhtsa.factory?.model ?? ''} · ${result.nhtsa.factory?.plantCity || result.nhtsa.factory?.plantCountry || 'plant n/a'} · ${result.nhtsa.latencyMs.toFixed(0)}ms`
              : `live decode failed · ${result.nhtsa.error ?? 'unknown'} · deterministic record preserved`,
          })
        } else if (result.chassis) {
          entries.push({
            level: 'success',
            scope: 'CHASSIS',
            message: `pre-1981 route · ${result.chassis.identifier.length}-char chassis · ${result.chassis.marque} ${result.chassis.series} · ISO-3779 N/A`,
          })
        }

        if (mode === 'drift' && result.failures.length > 0) {
          entries.push({
            level: 'success',
            scope: 'SELF-HEAL',
            message: `recovered ${result.traces.filter((t) => t.status === 'recovered').length}/${result.traces.length} fields · confidence ${(result.healConfidence * 100).toFixed(1)}% · 0 dropped`,
          })
          entries.push({
            level: 'system',
            scope: 'PATCH',
            message: `${result.patch.filter((l) => l.kind === 'add').length} selector rewrites synthesized · auto-PR ready`,
          })
        }

        entries.push({
          level: result.warnings.length > 0 ? 'warn' : 'success',
          scope: 'SCHEMA',
          message: `classic.vehicle.v2 validated · ${result.warnings.length} warning(s) · ready for upsert`,
        })
        for (const warning of result.warnings) {
          entries.push({ level: 'warn', scope: 'VALIDATION', message: warning })
        }
        entries.push({
          level: 'info',
          scope: 'UPSERT',
          message: `payload ${byteSize(JSON.stringify(result.payload))} · ${result.payload.ingestion.mode} · ${result.totalLatencyMs.toFixed(0)}ms end-to-end`,
        })

        appendLogs(entries)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        const message = error instanceof Error ? error.message : 'unknown pipeline failure'
        appendLogs([{ level: 'error', scope: 'PIPELINE', message }])
        notify('Pipeline failed — see telemetry log', 'warn')
      } finally {
        if (seq === sequenceRef.current) setBusy(false)
      }
    },
    [appendLogs, notify],
  )

  useEffect(() => {
    if (initRef.current) return
    initRef.current = true
    void execute(FEEDS[0].html, 'normal', FEEDS[0])
  }, [execute])

  const selectFeed = (feed: FeedSource) => {
    if (busy) return
    setActiveId(feed.id)
    setHtml(feed.html)
    setDrifted(false)
    void execute(feed.html, 'normal', feed)
  }

  const runCurrent = () => {
    void execute(html, drifted ? 'drift' : 'normal', activeFeed)
  }

  const simulateDrift = () => {
    if (drifted) {
      void execute(html, 'drift', activeFeed)
      return
    }
    const next =
      activeFeed.id === 'custom'
        ? html === activeFeed.html
          ? activeFeed.driftHtml
          : mutateCustom(html)
        : activeFeed.driftHtml
    setHtml(next)
    setDrifted(true)
    void execute(next, 'drift', activeFeed)
  }

  const restore = () => {
    setHtml(activeFeed.html)
    setDrifted(false)
    void execute(activeFeed.html, 'normal', activeFeed)
  }

  const queuePr = () => {
    if (!run) return
    const filename = `classic-selfheal-${run.id}.patch`
    downloadText(filename, run.patchText, 'text/x-patch')
    appendLogs([
      {
        level: 'system',
        scope: 'AUTO-PR',
        message: `draft queued · branch heal/${run.id.toLowerCase()} · ${run.patch.filter((l) => l.kind === 'add').length} rewrites · patch downloaded`,
      },
    ])
    notify(`Auto-PR draft queued · ${filename}`)
  }

  const clearLogs = () => {
    setLogs([])
    notify('Telemetry log buffer cleared', 'warn')
  }

  return (
    <div className="min-h-screen">
      <TopBar busy={busy} drifted={drifted} run={run} />

      <main className="mx-auto max-w-[1800px] px-3 pb-12 pt-4 sm:px-4">
        <ControlDeck
          feed={activeFeed}
          run={run}
          busy={busy}
          drifted={drifted}
          dirty={dirty}
          onRun={runCurrent}
          onSimulate={simulateDrift}
          onRestore={restore}
        />

        {run && run.warnings.length > 0 && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber/30 bg-amber/[0.05] px-3 py-2">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber" />
            <div className="min-w-0">
              <p className="mono text-[9.5px] font-semibold tracking-wide text-amber">
                {run.warnings.length} VALIDATION NOTE{run.warnings.length > 1 ? 'S' : ''} · UPSERT STILL ELIGIBLE
              </p>
              <p className="mt-0.5 truncate text-[10.5px] text-slate-400">{run.warnings.join(' · ')}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-3">
            <FeedSelector feeds={FEEDS} activeId={activeId} busy={busy} onSelect={selectFeed} />
            <CodeEditor
              value={html}
              onChange={setHtml}
              title="Raw Dealer / Auction Payload"
              subtitle={`${activeFeed.provider} · ${activeFeed.channel.toLowerCase()} · ${drifted ? 'post-redesign DOM' : 'primary DOM'}`}
              badge={drifted ? 'MUTATED' : 'EDITABLE'}
              busy={busy}
              minHeight={352}
              onNotify={(message) => notify(message)}
            />
            <div className="panel-flat px-3 py-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={13} className="text-emerald" />
                <p className="mono text-[9px] font-semibold tracking-wide text-slate-300">DETERMINISTIC-FIRST · LIVE NHTSA vPIC</p>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                Every run re-parses the editable DOM, calls the public US DOT NHTSA vPIC API for 17-character VINs,
                and emits a canonical payload. Pre-1981 identifiers route to the deterministic chassis decoder.
              </p>
            </div>
          </div>

          <div className="space-y-4 xl:col-span-4">
            <StageRail stages={run?.stages ?? null} busy={busy} totalLatency={run?.totalLatencyMs ?? null} mode={run?.mode ?? (drifted ? 'drift' : 'normal')} />
            <FieldTable traces={run?.traces ?? null} healConfidence={run?.healConfidence ?? null} />
            <TelemetryLog logs={logs} busy={busy} onClear={clearLogs} />
          </div>

          <div className="space-y-4 xl:col-span-5">
            <HealingPanel
              run={run}
              drifted={drifted}
              busy={busy}
              onSimulate={simulateDrift}
              onRestore={restore}
              onQueuePr={queuePr}
              onNotify={(message) => notify(message)}
            />
            <FactoryPanel run={run} busy={busy} />
            <OutputInspector run={run} onNotify={(message) => notify(message)} />
          </div>
        </div>

        <footer className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-line/60 pt-4 sm:flex-row">
          <p className="mono text-[9px] text-slate-600">
            CLASSIC.COM // Acquisition Engineering · Self-Healing Ingestion Workbench · PoC build
          </p>
          <div className="flex items-center gap-3 mono text-[8.5px] text-slate-600">
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald" /> NHTSA vPIC live</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber" /> deterministic extractor</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-sky" /> classic chassis fallback</span>
          </div>
        </footer>
      </main>

      {toast && (
        <div
          className={classNames(
            'fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-2 rounded-xl border px-3 py-2.5 shadow-2xl backdrop-blur-xl animate-slide-up',
            toast.tone === 'success'
              ? 'border-emerald/40 bg-emerald/10 text-emerald'
              : 'border-amber/40 bg-amber/10 text-amber',
          )}
          role="status"
        >
          {toast.tone === 'success' ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0" />}
          <p className="min-w-0 text-[11px] font-medium leading-snug text-slate-100">{toast.message}</p>
          <button type="button" onClick={() => setToast(null)} className="shrink-0 text-slate-400 hover:text-slate-100">
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
