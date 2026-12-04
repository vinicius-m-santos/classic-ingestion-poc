import {
  AlertTriangle,
  BadgeCheck,
  Cog,
  ExternalLink,
  Factory,
  Fingerprint,
  Fuel,
  Gauge,
  Globe2,
  History,
  MapPin,
  Wrench,
} from 'lucide-react'
import type { PipelineRun } from '../types'
import { classNames } from '../lib/utils'

interface FactoryPanelProps {
  run: PipelineRun | null
  busy: boolean
}

function Field({ icon: Icon, label, value }: { icon: typeof Factory; label: string; value: string }) {
  return (
    <div className="rounded-md border border-line-soft bg-panel-2/60 px-2 py-1.5">
      <div className="flex items-center gap-1 text-slate-500">
        <Icon size={9.5} />
        <span className="mono text-[8px] uppercase tracking-wider">{label}</span>
      </div>
      <p className={classNames('mt-0.5 truncate mono text-[10px]', value ? 'text-slate-200' : 'text-slate-600')}>
        {value || 'not published'}
      </p>
    </div>
  )
}

export default function FactoryPanel({ run, busy }: FactoryPanelProps) {
  const isVin = run?.identifierType === 'vin'
  const factory = run?.factory
  const chassis = run?.chassis

  return (
    <div className="panel p-3">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Factory size={14} className="text-amber" />
          <h2 className="mono text-[10.5px] font-semibold tracking-[0.18em] text-slate-300">FACTORY ENRICHMENT</h2>
        </div>
        {run && (
          <span
            className={classNames(
              'rounded border px-1.5 py-0.5 mono text-[8.5px] font-semibold tracking-wider',
              isVin ? 'border-emerald/40 bg-emerald/10 text-emerald' : 'border-sky/40 bg-sky/10 text-sky',
            )}
          >
            {isVin ? 'NHTSA vPIC' : 'PRE-1981 DECODER'}
          </span>
        )}
      </div>

      {!run && (
        <div className="rounded-lg border border-dashed border-line bg-panel-2/40 px-3 py-6 text-center mono text-[9.5px] text-slate-600">
          Run the pipeline to call the US DOT decode services.
        </div>
      )}

      {run && isVin && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-line-soft bg-panel-2/60 px-2.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Fingerprint size={11} className="text-emerald" />
                <span className="truncate mono text-[10px] font-semibold text-slate-200">{run.extraction.identifier}</span>
              </div>
              <p className="mt-0.5 mono text-[8px] text-slate-500">ISO-3779 · 17 characters · live {run.nhtsa ? `${run.nhtsa.latencyMs.toFixed(0)}ms` : '—'}</p>
            </div>
            <div className="text-right">
              <span
                className={classNames(
                  'rounded border px-1.5 py-0.5 mono text-[8px] font-bold',
                  run.nhtsa?.ok ? 'border-emerald/40 bg-emerald/10 text-emerald' : 'border-rose/40 bg-rose/10 text-rose',
                )}
              >
                {run.nhtsa?.ok ? `HTTP ${run.nhtsa.status}` : 'FETCH FAILED'}
              </span>
              <a
                href={run.nhtsa?.endpoint ?? 'https://vpic.nhtsa.dot.gov/api/'}
                target="_blank"
                rel="noreferrer"
                className="mt-1 flex items-center justify-end gap-1 mono text-[8px] text-sky/80 hover:text-sky"
              >
                open live API <ExternalLink size={8} />
              </a>
            </div>
          </div>

          {run.nhtsa && !run.nhtsa.ok && (
            <div className="flex items-start gap-1.5 rounded-md border border-rose/30 bg-rose/[0.06] px-2 py-1.5">
              <AlertTriangle size={11} className="mt-0.5 shrink-0 text-rose" />
              <p className="mono text-[8.5px] leading-snug text-rose/90">{run.nhtsa.error ?? 'Unknown NHTSA failure'}</p>
            </div>
          )}

          {factory && (
            <div className="grid grid-cols-2 gap-1.5">
              <Field icon={Factory} label="Manufacturer" value={factory.manufacturer} />
              <Field icon={BadgeCheck} label="Make / Model" value={`${factory.make} ${factory.model}`.trim()} />
              <Field icon={MapPin} label="Plant" value={[factory.plantCity, factory.plantCountry].filter(Boolean).join(', ')} />
              <Field icon={Cog} label="Body class" value={factory.bodyClass} />
              <Field icon={Gauge} label="Cylinders / Disp." value={[factory.engineCylinders ? `${factory.engineCylinders} cyl` : '', factory.displacementL ? `${factory.displacementL}L` : ''].filter(Boolean).join(' · ')} />
              <Field icon={Fuel} label="Fuel primary" value={factory.fuelTypePrimary} />
              <Field icon={Wrench} label="Drive type" value={factory.driveType} />
              <Field icon={Globe2} label="Series / Trim" value={[factory.series, factory.trim].filter(Boolean).join(' · ')} />
            </div>
          )}

          {factory && (
            <p className="mono text-[8px] leading-snug text-slate-600">
              decoded via <span className="text-slate-400">DecodeVinValuesExtended</span> · ErrorCode {factory.errorCode || '0'} ·{' '}
              {factory.errorText || 'no decoder notes'}
            </p>
          )}
        </div>
      )}

      {run && !isVin && chassis && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-sky/25 bg-sky/[0.05] px-2.5 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <History size={11} className="text-sky" />
                <span className="truncate mono text-[10px] font-semibold text-slate-200">{chassis.identifier}</span>
              </div>
              <p className="mt-0.5 mono text-[8px] text-slate-500">
                {chassis.length} characters · pre-1981 marque chassis
              </p>
            </div>
            <span className="rounded border border-sky/40 bg-sky/10 px-1.5 py-0.5 mono text-[8px] font-bold text-sky">
              ISO-3779 N/A
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {chassis.decodedFields.map((field) => (
              <Field
                key={field.label}
                icon={field.label === 'Marque' ? Factory : field.label === 'Production year' ? History : Wrench}
                label={field.label}
                value={field.value}
              />
            ))}
          </div>

          <div className="rounded-md border border-line-soft bg-panel-2/50 p-2">
            <p className="mono text-[8px] font-semibold uppercase tracking-wider text-slate-500">Why NHTSA is bypassed</p>
            <ul className="mt-1 space-y-1">
              {chassis.rationale.map((line, index) => (
                <li key={index} className="flex gap-1.5 text-[9.5px] leading-snug text-slate-400">
                  <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-sky/70" />
                  {line}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-sky/20 bg-sky/[0.04] px-2 py-1.5">
            <MapPin size={10} className="shrink-0 text-sky" />
            <p className="mono text-[8.5px] leading-snug text-slate-400">{chassis.stampLocation}</p>
          </div>
        </div>
      )}

      {busy && !run && (
        <div className="mt-2 h-20 rounded-lg border border-line bg-panel-2/40 shimmer" />
      )}
    </div>
  )
}
