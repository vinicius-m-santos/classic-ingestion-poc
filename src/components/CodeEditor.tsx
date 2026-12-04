import { useMemo, useRef, useState } from 'react'
import { Check, Copy, FileCode2 } from 'lucide-react'
import { byteSize, classNames, copyText } from '../lib/utils'

interface CodeEditorProps {
  value: string
  onChange?: (value: string) => void
  title: string
  subtitle?: string
  badge?: string
  busy?: boolean
  minHeight?: number
  onNotify?: (message: string) => void
}

export default function CodeEditor({
  value,
  onChange,
  title,
  subtitle,
  badge,
  busy,
  minHeight = 300,
  onNotify,
}: CodeEditorProps) {
  const gutterRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [copied, setCopied] = useState(false)
  const lineCount = useMemo(() => value.split('\n').length, [value])

  const handleCopy = async () => {
    const ok = await copyText(value)
    setCopied(ok)
    onNotify?.(ok ? 'Raw payload copied to clipboard' : 'Clipboard permission denied')
    window.setTimeout(() => setCopied(false), 1400)
  }

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line/80 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose/70" />
            <span className="h-2 w-2 rounded-full bg-amber/70" />
            <span className="h-2 w-2 rounded-full bg-emerald/70" />
          </div>
          <FileCode2 size={13} className="ml-1 text-slate-500" />
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold text-slate-200">{title}</p>
            {subtitle && <p className="truncate mono text-[9px] text-slate-500">{subtitle}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {badge && (
            <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-0.5 mono text-[8.5px] font-semibold tracking-wider text-amber">
              {badge}
            </span>
          )}
          <span className="hidden rounded border border-line bg-panel-2 px-1.5 py-0.5 mono text-[8.5px] text-slate-500 sm:inline">
            {lineCount} L · {byteSize(value)}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md border border-line bg-panel-2 p-1.5 text-slate-400 transition-colors hover:border-amber/40 hover:text-amber"
            title="Copy raw payload"
          >
            {copied ? <Check size={13} className="text-emerald" /> : <Copy size={13} />}
          </button>
        </div>
      </div>

      <div className="relative">
        {busy && <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden"><div className="h-8 w-full shimmer" /></div>}
        <div className="flex terminal-surface" style={{ height: minHeight }}>
          <div
            ref={gutterRef}
            className="code-editor no-scrollbar shrink-0 select-none overflow-y-auto border-r border-line/70 bg-ink/50 px-2 py-2.5 text-right text-slate-600"
            style={{ minWidth: 38 }}
            aria-hidden
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i} className={classNames(i === 0 && 'text-slate-500')}>
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            value={value}
            spellCheck={false}
            onChange={(event) => onChange?.(event.target.value)}
            onScroll={syncScroll}
            readOnly={!onChange}
            className="code-editor h-full w-full resize-none overflow-auto bg-transparent px-3 py-2.5 text-slate-300 outline-none placeholder:text-slate-600"
            placeholder="Paste raw dealer HTML, an auction lot blob, or any 17-character VIN…"
          />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line/70 bg-panel-2/60 px-3 py-1.5">
        <span className="mono text-[8.5px] uppercase tracking-[0.16em] text-slate-600">
          {onChange ? 'EDITABLE PAYLOAD' : 'READ ONLY'}
        </span>
        <span className="mono text-[8.5px] text-slate-600">UTF-8 · DOM v2 aware</span>
      </div>
    </div>
  )
}
