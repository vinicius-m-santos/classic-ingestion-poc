import type { ChassisDecode, ExtractedRecord } from '../types'

const ERA_RULES: { test: RegExp; era: string }[] = [
  { test: /porsche/i, era: '1965–1989 air-cooled 911 (901 / G-Series)' },
  { test: /ferrari/i, era: 'Pre-1981 Maranello chassis sequence' },
  { test: /mercedes/i, era: 'Pre-1981 Stuttgart chassis register' },
  { test: /jaguar/i, era: 'Pre-1981 Coventry chassis register' },
  { test: /acura|honda/i, era: 'Pre-1981 marque registry (non-ISO)' },
]

export function decodeClassicChassis(record: ExtractedRecord): ChassisDecode {
  const identifier = (record.identifier ?? 'UNKNOWN').toUpperCase()
  const length = identifier.length
  const make = record.make ?? 'Unknown marque'
  const era = ERA_RULES.find((r) => r.test.test(make))?.era ?? 'Pre-1981 manufacturer chassis register'
  const series = [record.model, record.trim].filter(Boolean).join(' ') || 'Unresolved series'
  const sequence = identifier.slice(-5).padStart(5, '0')

  const decodedFields = [
    { label: 'Marque', value: make },
    { label: 'Model / Series', value: series },
    { label: 'Production year', value: record.year ? String(record.year) : 'Not stated' },
    { label: 'Era', value: era },
    { label: 'Chassis sequence', value: sequence },
    { label: 'Identifier length', value: `${length} chars — short of ISO-3779` },
    { label: 'Lot', value: record.lotNumber ? `#${record.lotNumber}` : '—' },
  ]

  return {
    identifier,
    length,
    marque: make,
    era,
    series,
    sequence,
    productionYear: record.year ? String(record.year) : 'Unknown',
    stampLocation: make.toLowerCase().includes('porsche')
      ? 'Stamped into the front trunk floor / chassis rail near the VIN plate'
      : 'Stamped into the bulkhead or chassis rail per marque registry',
    isoApplicable: false,
    rationale: [
      `Identifier "${identifier}" is ${length} characters. NHTSA vPIC only decodes 17-character ISO-3779 VINs mandated for model year 1981+.`,
      'Before 1981 every manufacturer used a proprietary chassis numbering scheme, so there is no world manufacturer identifier (WMI) or standard check digit.',
      `Deterministic routing selects the Pre-1981 Classic Marque Chassis Decoder using the extracted marque (${make}) and production year (${record.year ?? 'unknown'}).`,
      `The trailing sequence ${sequence} is preserved verbatim for CLASSIC.COM provenance; it is never coerced into a synthetic 17-character VIN.`,
    ],
    decodedFields,
  }
}
