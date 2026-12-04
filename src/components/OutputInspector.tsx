import { useMemo, useState } from 'react'
import { Braces, Check, Copy, Database, Download, GitBranch } from 'lucide-react'
import type { PipelineRun } from '../types'
import { byteSize, classNames, copyText, downloadText } from '../lib/utils'

interface OutputInspectorProps {
  run: PipelineRun | null
  onNotify: (message: string) => void
}

type Tab = 'json' | 'graphql'

function buildGraphQL(payload: unknown): string {
  return [
    'mutation UpsertIngestedVehicle($input: ClassicVehicleV2Input!) {',
    '  upsertVehicle(input: $input) {',
    '    id',
    '    vin',
    '    chassisNumber',
    '    listingStatus',
    '    lastIngestedAt',
    '    __typename',
    '  }',
    '}',
    '',
    '# variables',
    JSON.stringify({ input: payload }, null, 2),
  ].join('\n')
}

export default function OutputInspector({ run, onNotify }: OutputInspectorProps) {
  const [tab, setTab] = useState<Tab>('json')
  const [copied, setCopied] = useState(false)

  const json = useMemo(() => (run ? JSON.stringify(run.payload, null, 2) : ''), [run])
  const graphql = useMemo(() => (run ? buildGraphQL(run.payload) : ''), [run])
  const active = tab === 'json' ? json : graphql
  const bytes = active ? byteSize(active) : '0 B'

  const copy = async () => {
    if (!run) return
    const ok = await copyText(active)
    setCopied(ok)
    onNotify(ok ? `Canonical ${tab.toUpperCase()} copied to clipboard` : 'Clipboard permission denied')
    window.setTimeout(() => setCopied(false), 1400)
  }

  const download = () => {
    if (!run) return
    if (tab === 'json') {
      downloadText(`classic-vehicle-${run.id}.json`, json, 'application/json')
      onNotify('Canonical JSON downloaded')
    } else {
      downloadText(`classic-vehicle-${run.id}.graphql`, graphql, 'text/plain')
      onNotify('GraphQL upsert document downloaded')
    }
  }

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 px-3 py-2">
        <div className="flex items-center gap-2">
          <Database size={14} className="text-amber" />
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">CANONICAL OUTPUT</h2>
          {run && (
            <span className="hidden rounded border border-emerald/35 bg-emerald/10 px-1.5 py-0.5 mono text-[8px] font-semibold text-emerald sm:inline">
              READY FOR UPSERT
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={copy}
            disabled={!run}
            className="rounded border border-line bg-panel-2 p-1 text-slate-400 transition-colors hover:border-amber/40 hover:text-amber disabled:opacity-40"
            title="Copy output"
          >
            {copied ? <Check size={12} className="text-emerald" /> : <Copy size={12} />}
          </button>
          <button
            type="button"
            onClick={download}
            disabled={!run}
            className="rounded border border-line bg-panel-2 p-1 text-slate-400 transition-colors hover:border-amber/40 hover:text-amber disabled:opacity-40"
            title="Download output"
          >
            <Download size={12} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-line/60 bg-panel-2/40 px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('json')}
            className={classNames(
              'flex items-center gap-1 rounded px-2 py-1 mono text-[9px] font-semibold transition-colors',
              tab === 'json' ? 'bg-amber/15 text-amber' : 'text-slate-500 hover:text-slate-300',
            )}
          >
            <Braces size={10} /> JSON
          </button>
          <button
            type="button"
            onClick={() => setTab('graphql')}
            className={classNames(
              'flex items-center gap-1 rounded px-2 py-1 mono text-[9px] font-semibold transition-colors',
              tab === 'graphql' ? 'bg-amber/15 text-amber' : 'text-slate-500 hover:text-slate-300',
            )}
          >
            <GitBranch size={10} /> GRAPHQL UPSERT
          </button>
        </div>
        <span className="mono text-[8px] text-slate-600">{bytes} · classic.vehicle.v2</span>
      </div>

      <div className="terminal-surface max-h-[430px] min-h-[300px] overflow-auto p-2.5">
        {!run && (
          <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-center">
            <Database size={22} className="text-slate-700" />
            <p className="mono text-[9.5px] text-slate-600">Run the pipeline to synthesize the upsert payload.</p>
          </div>
        )}
        {run && (
          <pre className="whitespace-pre mono text-[9px] leading-[15px] text-slate-300">
            {tab === 'json' ? json : graphql}
          </pre>
        )}
      </div>

      {run && (
        <div className="grid grid-cols-2 gap-px border-t border-line/70 bg-line/40 sm:grid-cols-4">
          <div className="bg-panel-2/80 px-2.5 py-1.5">
            <p className="mono text-[7.5px] uppercase tracking-wider text-slate-600">mode</p>
            <p className={classNames('mono text-[9.5px] font-semibold', run.payload.ingestion.mode === 'self-healed' ? 'text-amber' : 'text-emerald')}>
              {run.payload.ingestion.mode}
            </p>
          </div>
          <div className="bg-panel-2/80 px-2.5 py-1.5">
            <p className="mono text-[7.5px] uppercase tracking-wider text-slate-600">healed</p>
            <p className="mono text-[9.5px] font-semibold text-slate-200">{run.payload.ingestion.healedFields} fields</p>
          </div>
          <div className="bg-panel-2/80 px-2.5 py-1.5">
            <p className="mono text-[7.5px] uppercase tracking-wider text-slate-600">dropped</p>
            <p className="mono text-[9.5px] font-semibold text-emerald">{run.payload.ingestion.droppedListings}</p>
          </div>
          <div className="bg-panel-2/80 px-2.5 py-1.5">
            <p className="mono text-[7.5px] uppercase tracking-wider text-slate-600">total</p>
            <p className="mono text-[9.5px] font-semibold text-slate-200">{run.payload.ingestion.totalLatencyMs.toFixed(0)}ms</p>
          </div>
        </div>
      )}
    </div>
  )
}
