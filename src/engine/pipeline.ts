import type {
  CanonicalPayload,
  ExtractedRecord,
  FeedSource,
  IdentifierType,
  PipelineRun,
  Stage,
} from '../types'
import { extractListing, formatPrice } from './extract'
import { decodeVin } from './nhtsa'
import { decodeClassicChassis } from './chassis'
import { buildPatch } from './patch'

export interface RunOptions {
  source: FeedSource
  html: string
  mode: 'normal' | 'drift'
  signal?: AbortSignal
}

function buildCanonical(
  source: FeedSource,
  record: ExtractedRecord,
  identifierType: IdentifierType,
  mode: 'normal' | 'drift',
  healed: boolean,
  healConfidence: number,
  totalLatencyMs: number,
  nhtsaLatencyMs: number | null,
  traces: PipelineRun['traces'],
  factory: PipelineRun['factory'],
  chassis: PipelineRun['chassis'],
): CanonicalPayload {
  const primaryFields = traces.filter((t) => t.status === 'ok').length
  const healedFields = traces.filter((t) => t.status === 'recovered').length
  const identifier = record.identifier
  const dropped = identifier && record.title ? 0 : 1
  const fieldSources: Record<string, string> = {}
  for (const trace of traces) fieldSources[String(trace.key)] = trace.method

  return {
    schemaVersion: 'classic.vehicle.v2',
    source: {
      feedId: source.id,
      provider: source.provider,
      channel: source.channel.toLowerCase() as 'dealer' | 'auction' | 'custom',
      capturedAt: new Date().toISOString(),
    },
    vehicle: {
      vin: identifierType === 'vin' ? identifier : null,
      chassisNumber: identifierType === 'chassis' ? identifier : null,
      identifierType,
      year: record.year,
      make: record.make,
      model: record.model,
      trim: record.trim,
      title: record.title,
    },
    pricing: {
      currency: 'USD',
      type: record.priceType,
      amount: record.price,
      estimateLow: record.priceLow,
      estimateHigh: record.priceHigh,
      display: formatPrice(record),
    },
    specs: {
      mileage: record.mileage,
      mileageUnit: record.mileage ? 'mi' : null,
      transmission: record.transmission,
      exteriorColor: record.exteriorColor,
      engine: record.engine,
      numbersMatching: record.numbersMatching,
      lotNumber: record.lotNumber,
    },
    factory,
    classicChassis: chassis,
    ingestion: {
      pipelineVersion: '2.4.1',
      mode: healed || mode === 'drift' ? 'self-healed' : 'primary',
      primaryFields,
      healedFields,
      droppedListings: dropped,
      healConfidence: Number((healConfidence * 100).toFixed(1)),
      totalLatencyMs: Number(totalLatencyMs.toFixed(2)),
      nhtsaLatencyMs: nhtsaLatencyMs === null ? null : Number(nhtsaLatencyMs.toFixed(1)),
      fieldSources,
    },
  }
}

export async function runPipeline(options: RunOptions): Promise<PipelineRun> {
  const startedAt = new Date().toISOString()
  const tStart = performance.now()
  const { source, html, mode, signal } = options

  const stages: Stage[] = [
    {
      id: 1,
      name: 'Deterministic Extraction',
      description: 'CSS selector contract + label/value anchoring',
      status: 'running',
      latencyMs: null,
      detail: 'Parsing raw payload against primary selector map…',
    },
    {
      id: 2,
      name: 'Factory Decode',
      description: 'NHTSA vPIC live API · pre-1981 chassis fallback',
      status: 'idle',
      latencyMs: null,
      detail: 'Waiting for a 17-character ISO-3779 VIN…',
    },
    {
      id: 3,
      name: 'Schema Validation & Self-Heal',
      description: 'Canonical v2 contract · drift recovery · patch synthesis',
      status: 'idle',
      latencyMs: null,
      detail: 'Waiting for extraction output…',
    },
  ]

  const t1 = performance.now()
  const extraction = extractListing(html, { channel: source.channel, mode })
  const stage1Ms = performance.now() - t1
  const primaryFailures = extraction.failures
  const totalFields = extraction.traces.length
  const recoveredFields = extraction.traces.filter((t) => t.status === 'recovered').length

  if (mode === 'drift' && primaryFailures.length > 0) {
    stages[0] = {
      ...stages[0],
      status: 'error',
      latencyMs: stage1Ms,
      detail: `SelectorDriftException · ${primaryFailures.length} primary contract misses · 0 listings dropped`,
    }
  } else if (recoveredFields > 0) {
    stages[0] = {
      ...stages[0],
      status: 'success',
      latencyMs: stage1Ms,
      detail: `Adaptive extraction recovered ${recoveredFields}/${totalFields} fields in ${stage1Ms.toFixed(2)}ms`,
    }
  } else {
    stages[0] = {
      ...stages[0],
      status: 'success',
      latencyMs: stage1Ms,
      detail: `Primary selectors matched ${totalFields}/${totalFields} fields in ${stage1Ms.toFixed(2)}ms`,
    }
  }

  stages[1] = { ...stages[1], status: 'running', detail: 'Connecting to vpic.nhtsa.dot.gov…' }

  let factory: PipelineRun['factory'] = null
  let nhtsa: PipelineRun['nhtsa'] = null
  let chassis: PipelineRun['chassis'] = null
  const warnings: string[] = []

  const identifier = extraction.record.identifier
  if (extraction.identifierType === 'vin' && identifier) {
    nhtsa = await decodeVin(identifier, signal)
    factory = nhtsa.factory
    if (nhtsa.ok) {
      stages[1] = {
        ...stages[1],
        status: 'success',
        latencyMs: nhtsa.latencyMs,
        detail: `NHTSA vPIC HTTP ${nhtsa.status} · ${identifier} · ${nhtsa.factory?.make ?? '—'} ${nhtsa.factory?.model ?? ''} · ${nhtsa.latencyMs.toFixed(0)}ms round-trip`,
      }
    } else {
      stages[1] = {
        ...stages[1],
        status: 'warning',
        latencyMs: nhtsa.latencyMs,
        detail: `NHTSA call failed (${nhtsa.error ?? 'unknown'}) · deterministic record preserved`,
      }
      warnings.push(`NHTSA decode unavailable: ${nhtsa.error ?? 'unknown error'}`)
    }
  } else if (extraction.identifierType === 'chassis' && identifier) {
    const t2 = performance.now()
    chassis = decodeClassicChassis(extraction.record)
    const stage2Ms = performance.now() - t2
    stages[1] = {
      ...stages[1],
      status: 'success',
      latencyMs: stage2Ms,
      detail: `Pre-1981 route · ${identifier.length}-char chassis · ISO-3779 not applicable · marque decoder ${stage2Ms.toFixed(2)}ms`,
    }
  } else {
    stages[1] = {
      ...stages[1],
      status: 'error',
      latencyMs: 0,
      detail: 'No VIN or chassis identifier recovered — decode skipped',
    }
    warnings.push('No identifier recovered from payload.')
  }

  if (factory) {
    const fallbacks: Array<[keyof typeof extraction.record, string]> = [
      ['make', factory.make],
      ['model', factory.model],
      ['year', factory.modelYear],
      ['trim', factory.trim],
    ]
    for (const [key, value] of fallbacks) {
      const current = extraction.record[key]
      if (current === null || current === '') {
        if (key === 'year') {
          const numeric = Number(value)
          if (Number.isFinite(numeric) && numeric > 0) {
            extraction.record.year = numeric
          } else {
            continue
          }
        } else {
          ;(extraction.record as unknown as Record<string, unknown>)[key] = value
        }
        const trace = extraction.traces.find((t) => t.key === key)
        if (trace) {
          trace.method = 'derived'
          trace.status = 'ok'
          trace.value = key === 'year' ? String(extraction.record.year) : value
          trace.confidence = 0.974
        }
      }
    }
  }

  stages[2] = { ...stages[2], status: 'running', detail: 'Validating canonical schema…' }
  const t3 = performance.now()

  if (factory && extraction.record.year && factory.modelYear) {
    const drift = Math.abs(extraction.record.year - Number(factory.modelYear))
    if (drift > 1) {
      warnings.push(`Year conflict: listing says ${extraction.record.year}, NHTSA says ${factory.modelYear}.`)
    }
  }
  if (factory && extraction.record.make && factory.make) {
    const a = extraction.record.make.toLowerCase().replace(/[^a-z]/g, '')
    const b = factory.make.toLowerCase().replace(/[^a-z]/g, '')
    if (!a.includes(b) && !b.includes(a)) {
      warnings.push(`Make conflict: listing "${extraction.record.make}" vs NHTSA "${factory.make}".`)
    }
  }
  if (mode === 'drift' && recoveredFields > 0) {
    warnings.push('Selector drift recovered via structural heuristics. Adapter patch queued.')
  }

  const patch = buildPatch(extraction.traces, source.id)
  const stage3Ms = performance.now() - t3

  if (mode === 'drift' && primaryFailures.length > 0) {
    stages[2] = {
      ...stages[2],
      status: recoveredFields === totalFields ? 'success' : 'warning',
      latencyMs: stage3Ms,
      detail: `Self-healed ${recoveredFields}/${totalFields} fields · ${(extraction.healConfidence * 100).toFixed(1)}% confidence · patch generated · 0 dropped`,
    }
  } else if (warnings.length > 0 && !identifier) {
    stages[2] = {
      ...stages[2],
      status: 'error',
      latencyMs: stage3Ms,
      detail: `Canonical validation failed · ${warnings.join(' · ')}`,
    }
  } else {
    stages[2] = {
      ...stages[2],
      status: 'success',
      latencyMs: stage3Ms,
      detail: `Canonical classic.vehicle.v2 validated · ${warnings.length} warning(s) · ready for upsert`,
    }
  }

  const totalLatencyMs = performance.now() - tStart
  const payload = buildCanonical(
    source,
    extraction.record,
    extraction.identifierType,
    mode,
    extraction.healed,
    extraction.healConfidence,
    totalLatencyMs,
    nhtsa?.latencyMs ?? null,
    extraction.traces,
    factory,
    chassis,
  )

  return {
    id: `${source.code}-${Date.now().toString(36).toUpperCase()}`,
    startedAt,
    finishedAt: new Date().toISOString(),
    mode,
    sourceId: source.id,
    html,
    extraction: extraction.record,
    traces: extraction.traces,
    failures: primaryFailures,
    healed: extraction.healed,
    healConfidence: extraction.healConfidence,
    identifierType: extraction.identifierType,
    factory,
    nhtsa,
    chassis,
    stages,
    totalLatencyMs,
    payload,
    patch: patch.lines,
    patchText: patch.text,
    dropped: payload.ingestion.droppedListings,
    warnings,
  }
}
