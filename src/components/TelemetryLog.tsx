import { useEffect, useRef } from 'react'
import { Terminal, Trash2 } from 'lucide-react'
import type { LogEntry } from '../types'
import { classNames } from '../lib/utils'

interface TelemetryLogProps {
  logs: LogEntry[]
  busy: boolean
  onClear: () => void
}

const LEVEL_TONE: Record<LogEntry['level'], string> = {
  info: 'text-slate-400',
  success: 'text-emerald',
  warn: 'text-amber',
  error: 'text-rose',
  system: 'text-sky',
}

const LEVEL_TAG: Record<LogEntry['level'], string> = {
  info: 'INFO',
  success: ' OK ',
  warn: 'WARN',
  error: 'FAIL',
  system: 'SYS ',
}

export default function TelemetryLog({ logs, busy, onClear }: TelemetryLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs])

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/80 px-3 py-2">
        <div className="flex items-center gap-2">
          <Terminal size={13} className="text-emerald" />
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">PIPELINE TELEMETRY LOG</h2>
          <span className="rounded border border-line bg-panel-2 px-1.5 py-0.5 mono text-[8px] text-slate-500">{logs.length}</span>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="flex items-center gap-1 rounded border border-line bg-panel-2 px-1.5 py-1 mono text-[8px] text-slate-500 transition-colors hover:border-rose/40 hover:text-rose"
        >
          <Trash2 size={10} /> CLEAR
        </button>
      </div>
      <div ref={scrollRef} className="terminal-surface max-h-[248px] min-h-[190px] overflow-auto px-2.5 py-2">
        {logs.length === 0 && <div className="mono text-[9.5px] text-slate-600">log buffer empty</div>}
        <div className="space-y-[3px]">
          {logs.map((log) => (
            <div key={log.id} className="flex items-start gap-1.5">
              <span className="shrink-0 mono text-[8.5px] tabular-nums text-slate-600">{log.at}</span>
              <span className={classNames('shrink-0 mono text-[8px] font-bold', LEVEL_TONE[log.level])}>[{LEVEL_TAG[log.level]}]</span>
              <span className="shrink-0 mono text-[8.5px] text-slate-500">{log.scope}</span>
              <span className={classNames('min-w-0 break-words mono text-[9px] leading-[15px]', LEVEL_TONE[log.level])}>{log.message}</span>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-1.5">
              <span className="mono text-[8.5px] text-slate-600">···</span>
              <span className="mono text-[8px] font-bold text-amber">[WAIT]</span>
              <span className="mono text-[9px] text-amber/80">pipeline executing</span>
              <span className="cursor-blink inline-block h-3 w-1.5 bg-amber/80" />
            </div>
          )}
          {!busy && logs.length > 0 && (
            <div className="flex items-center gap-1 pt-0.5">
              <span className="mono text-[9px] text-slate-600">acquisition@classic:~$</span>
              <span className="cursor-blink inline-block h-3 w-1.5 bg-emerald/70" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
