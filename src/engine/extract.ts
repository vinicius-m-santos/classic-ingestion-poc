import type {
  ExtractedRecord,
  FieldTrace,
  IdentifierType,
  PriceType,
  TraceMethod,
} from '../types'

const MAKES = [
  'Mercedes-Benz',
  'Aston Martin',
  'Alfa Romeo',
  'Land Rover',
  'Rolls-Royce',
  'De Tomaso',
  'Austin-Healey',
  'Lamborghini',
  'Koenigsegg',
  'Volkswagen',
  'Chevrolet',
  'Pontiac',
  'Plymouth',
  'Maserati',
  'McLaren',
  'Triumph',
  'Porsche',
  'Ferrari',
  'Bentley',
  'Bugatti',
  'Jaguar',
  'Shelby',
  'Toyota',
  'Nissan',
  'Subaru',
  'Mazda',
  'Honda',
  'Acura',
  'Lotus',
  'Audi',
  'BMW',
  'Ford',
  'Dodge',
  'Chrysler',
  'Cadillac',
  'Lincoln',
  'Buick',
  'Volvo',
  'Saab',
  'Mini',
  'MG',
].sort((a, b) => b.length - a.length)

const COLORS = [
  'Arena Red Metallic',
  'Guards Red',
  'Riviera Blue',
  'Bahama Yellow',
  'Formula Red',
  'Shadow Black',
  'Speed Yellow',
  'British Racing Green',
  'Silver Metallic',
  'Jet Black',
  'Arctic Silver',
  'Polar Silver',
  'Grand Prix White',
  'Midnight Blue',
  'Burgundy',
  'Champagne',
  'Grey',
  'Gray',
  'Black',
  'White',
  'Silver',
  'Red',
  'Blue',
  'Green',
  'Yellow',
  'Orange',
  'Brown',
  'Gold',
]

export interface FieldMeta {
  key: keyof ExtractedRecord
  label: string
  primarySelector: string
  healedSelector: string
  weight: number
}

export const FIELD_META: FieldMeta[] = [
  { key: 'year', label: 'Year', primarySelector: 'h1.lot-title', healedSelector: 'header.vehicle-heading-new h1, h2', weight: 1 },
  { key: 'make', label: 'Make', primarySelector: 'h1.lot-title', healedSelector: 'header.vehicle-heading-new h1, h2', weight: 1.2 },
  { key: 'model', label: 'Model', primarySelector: 'h1.lot-title', healedSelector: 'header.vehicle-heading-new h1, h2', weight: 1.2 },
  { key: 'trim', label: 'Trim', primarySelector: 'h1.lot-title', healedSelector: 'header.vehicle-heading-new h1, h2', weight: 0.8 },
  { key: 'identifier', label: 'VIN / Chassis', primarySelector: '.vin-code, .chassis-code', healedSelector: '[data-v2-vin], [data-v2-chassis]', weight: 2.4 },
  { key: 'price', label: 'Price / Estimate', primarySelector: '.dealer-price-tag, .lot-estimate', healedSelector: '[data-v2-pricing]', weight: 2.6 },
  { key: 'priceType', label: 'Price Type', primarySelector: '.listing-type', healedSelector: '[data-v2-pricing]@data-attr', weight: 1.2 },
  { key: 'mileage', label: 'Mileage', primarySelector: '.spec-list .spec-row', healedSelector: 'table.v2-specs tr[label=Mileage]', weight: 1 },
  { key: 'transmission', label: 'Transmission', primarySelector: '.spec-list .spec-row', healedSelector: 'table.v2-specs tr[label=Transmission]', weight: 1 },
  { key: 'exteriorColor', label: 'Exterior Color', primarySelector: '.spec-list .spec-row', healedSelector: 'table.v2-specs tr[label=Color]', weight: 0.9 },
  { key: 'engine', label: 'Engine', primarySelector: '.spec-list .spec-row', healedSelector: 'table.v2-specs tr[label=Engine]', weight: 0.8 },
  { key: 'numbersMatching', label: 'Numbers Matching', primarySelector: '.dealer-notes', healedSelector: '[data-v2-notes]', weight: 0.8 },
  { key: 'lotNumber', label: 'Lot / Stock #', primarySelector: '.lot-number, .stock', healedSelector: 'table.v2-specs tr[label=Lot], text /lot\\s*#?(\\d+)/i', weight: 0.5 },
]

const METHOD_CONFIDENCE: Record<TraceMethod, number> = {
  primary: 1,
  structural: 0.997,
  'label-pair': 0.991,
  regex: 0.982,
  derived: 0.974,
  none: 0,
}

function textOf(el: Element | null): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
}

function norm(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function parseMoney(raw: string): { price: number | null; low: number | null; high: number | null } {
  const matches = [...raw.matchAll(/\$\s*([\d][\d,]*)/g)]
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n) && n >= 1000)

  if (matches.length === 0) return { price: null, low: null, high: null }
  if (matches.length >= 2 && /[-–—]/.test(raw)) {
    return { price: null, low: Math.min(...matches), high: Math.max(...matches) }
  }
  return { price: matches[0], low: null, high: null }
}

export function formatPrice(record: Pick<ExtractedRecord, 'price' | 'priceLow' | 'priceHigh'>): string | null {
  if (record.priceLow && record.priceHigh) {
    return `$${record.priceLow.toLocaleString('en-US')} – $${record.priceHigh.toLocaleString('en-US')}`
  }
  if (record.price) return `$${record.price.toLocaleString('en-US')}`
  if (record.priceLow) return `$${record.priceLow.toLocaleString('en-US')}`
  if (record.priceHigh) return `$${record.priceHigh.toLocaleString('en-US')}`
  return null
}

function titleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bBmw\b/g, 'BMW')
    .replace(/\bMg\b/g, 'MG')
    .replace(/\bAmg\b/g, 'AMG')
}

export function parseTitle(title: string): Pick<ExtractedRecord, 'year' | 'make' | 'model' | 'trim'> {
  const clean = title.replace(/\s+/g, ' ').trim()
  const yearMatch = clean.match(/\b(19\d{2}|20\d{2})\b/)
  const year = yearMatch ? Number(yearMatch[1]) : null
  const afterYear = yearMatch ? clean.slice(clean.indexOf(yearMatch[0]) + yearMatch[0].length).trim() : clean

  const canonicalMake = MAKES.find((m) => new RegExp(`^${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(afterYear))
  const knownMake = canonicalMake ?? null
  let rest = afterYear
  let make: string | null = knownMake
  if (knownMake) {
    rest = afterYear.slice(knownMake.length).trim()
  } else {
    const first = afterYear.match(/^([A-Za-z][A-Za-z-]+)\b/)
    if (first) {
      make = titleCase(first[1])
      rest = afterYear.slice(first[0].length).trim()
    }
  }

  const modelMatch = rest.match(/^([A-Za-z0-9][A-Za-z0-9./-]*)\b/)
  const model = modelMatch ? modelMatch[1] : null
  const trim = modelMatch ? rest.slice(modelMatch[0].length).trim() || null : rest || null

  return { year, make, model, trim }
}

interface DocSpecs {
  map: Map<string, string>
  notes: string
}

function collectSpecs(doc: Document): DocSpecs {
  const map = new Map<string, string>()

  doc.querySelectorAll('tr').forEach((tr) => {
    const cells = tr.querySelectorAll('th, td')
    if (cells.length >= 2) {
      const label = norm(textOf(cells[0]))
      const value = textOf(cells[cells.length - 1])
      if (label && value) map.set(label, value)
    }
  })

  doc.querySelectorAll('.spec-row, li').forEach((row) => {
    const labelEl = row.querySelector('.label, b, strong')
    const valueEl = row.querySelector('.value')
    if (labelEl && valueEl) {
      map.set(norm(textOf(labelEl)), textOf(valueEl))
      return
    }
    if (labelEl) {
      const label = textOf(labelEl)
      const full = textOf(row)
      map.set(norm(label), full.replace(label, '').trim())
      return
    }
    const parts = textOf(row).split(':')
    if (parts.length === 2 && parts[0].length < 32) {
      map.set(norm(parts[0]), parts[1].trim())
    }
  })

  doc.querySelectorAll('dt').forEach((dt) => {
    const dd = dt.nextElementSibling
    if (dd && dd.tagName.toLowerCase() === 'dd') {
      map.set(norm(textOf(dt)), textOf(dd))
    }
  })

  doc.querySelectorAll('div').forEach((div) => {
    const b = div.querySelector(':scope > b, :scope > strong')
    if (!b) return
    const label = textOf(b)
    const value = textOf(div).replace(label, '').trim()
    if (label && value && label.length < 32) map.set(norm(label), value)
  })

  const notesEl = doc.querySelector('.dealer-notes, [data-v2-notes], .listing-notes, .notes')
  const notes = notesEl ? textOf(notesEl) : textOf(doc.body)

  return { map, notes }
}

function specLookup(map: Map<string, string>, patterns: RegExp[]): string | null {
  for (const [key, value] of map.entries()) {
    if (patterns.some((p) => p.test(key))) return value
  }
  return null
}

function findIdentifier(doc: Document): string | null {
  const attrSelectors = [
    '[data-v2-vin]',
    '[data-vin]',
    '[data-v2-chassis]',
    '[data-chassis]',
    '.vin-code',
    '.chassis-code',
  ]

  for (const selector of attrSelectors) {
    const el = doc.querySelector(selector)
    if (!el) continue
    const candidates = [
      textOf(el),
      el.getAttribute('data-vin'),
      el.getAttribute('data-chassis'),
      el.getAttribute('data-v2-vin'),
      el.getAttribute('data-v2-chassis'),
      el.getAttribute('content'),
    ]
    for (const raw of candidates) {
      if (!raw) continue
      const candidate = pickIdentifier(raw)
      if (candidate) return candidate
    }
  }

  const text = textOf(doc.body)
  return pickIdentifier(text)
}

function pickIdentifier(raw: string): string | null {
  const upper = raw.toUpperCase().replace(/\s+/g, ' ')
  const vinMatches = [...upper.matchAll(/\b([A-HJ-NPR-Z0-9]{17})\b/g)]
    .map((m) => m[1])
    .filter((v) => (v.match(/\d/g) ?? []).length >= 4)
  if (vinMatches.length > 0) return vinMatches[0]

  const chassis = upper.match(/(?:CHASSIS|CHASSIS\s*(?:NO\.?|NUMBER|#))\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,16})/)
  if (chassis) return chassis[1].replace(/-$/, '')

  return null
}

function parsePriceType(raw: string, context: string, attr: string, channel?: string): PriceType {
  const haystack = `${attr} ${raw} ${context}`.toLowerCase()
  if (/estimate|hammer estimate|no reserve|pre-?sale/.test(haystack)) return 'Auction Estimate'
  if (/result|sold|realized|sale price|auction result/.test(haystack)) return 'Auction Result'
  if (/ask|asking|dealer|retail|list price|buy it now/.test(haystack)) return 'Dealer Asking'
  if (/auction|lot #|lot no|rm sotheby|broad arrow/.test(haystack)) return 'Auction Estimate'
  if (/\$[\d,]{3,}\s*[-–—]\s*\$?[\d,]{3,}/.test(raw)) return 'Auction Estimate'
  if (channel === 'Auction') return 'Auction Estimate'
  return 'Unknown'
}

export interface ExtractOptions {
  channel?: string
  mode?: 'normal' | 'drift'
}

export interface ExtractResult {
  record: ExtractedRecord
  traces: FieldTrace[]
  failures: { selector: string; field: string; matched: number }[]
  healed: boolean
  healConfidence: number
  identifierType: IdentifierType
}

export function extractListing(html: string, options: ExtractOptions = {}): ExtractResult {
  const doc = new DOMParser().parseFromString(html, 'text/html')

  const titleEl = doc.querySelector('h1.lot-title')
  const primaryTitle = textOf(titleEl)
  const primaryIdEl = doc.querySelector('.vin-code, .chassis-code')
  const primaryIdRaw = primaryIdEl
    ? primaryIdEl.getAttribute('data-vin') ??
      primaryIdEl.getAttribute('data-chassis') ??
      textOf(primaryIdEl)
    : ''
  const primaryPriceEl = doc.querySelector('.dealer-price-tag, .lot-estimate')
  const primaryPriceRaw = textOf(primaryPriceEl)
  const primaryTypeEl = doc.querySelector('.listing-type')
  const primaryTypeRaw = textOf(primaryTypeEl)
  const primaryLotEl = doc.querySelector('.lot-number, .stock')
  const primaryNotesEl = doc.querySelector('.dealer-notes')

  const primarySpecs = new Map<string, string>()
  doc.querySelectorAll('.spec-list .spec-row, .spec-list li').forEach((row) => {
    const label = textOf(row.querySelector('.label'))
    const value = textOf(row.querySelector('.value'))
    if (label && value) primarySpecs.set(norm(label), value)
  })

  const titleParsed = parseTitle(primaryTitle)
  const primaryPrice = parseMoney(primaryPriceRaw)
  const primarySpecsFound = primarySpecs.size > 0
  const primaryNotesFound = Boolean(primaryNotesEl)

  const primary: ExtractedRecord = {
    title: primaryTitle || null,
    year: titleParsed.year,
    make: titleParsed.make,
    model: titleParsed.model,
    trim: titleParsed.trim,
    identifier: pickIdentifier(primaryIdRaw),
    mileage: primarySpecsFound ? parseMileage(specLookup(primarySpecs, [/mile|odometer/])) : null,
    transmission: primarySpecsFound ? specLookup(primarySpecs, [/trans|gearbox|gear box/]) : null,
    exteriorColor: primarySpecsFound ? specLookup(primarySpecs, [/exterior|paint|colou?r/]) : null,
    engine: primarySpecsFound ? specLookup(primarySpecs, [/engine|motor|displacement/]) : null,
    numbersMatching: primaryNotesFound ? /numbers?[-\s]?matching|matching numbers/i.test(textOf(primaryNotesEl)) : false,
    price: primaryPrice.price,
    priceLow: primaryPrice.low,
    priceHigh: primaryPrice.high,
    priceType: primaryTypeRaw
      ? parsePriceType(primaryPriceRaw, primaryTypeRaw, '', options.channel)
      : parsePriceType(primaryPriceRaw, '', '', options.channel),
    lotNumber: primaryLotEl
      ? (textOf(primaryLotEl).replace(/^(?:lot|stock)\s*#?\s*/i, '').trim() || textOf(primaryLotEl))
      : null,
  }

  const healedRecord = healListing(doc, options)

  const primaryHit: Record<string, boolean> = {
    year: Boolean(primaryTitle && titleParsed.year),
    make: Boolean(primaryTitle && titleParsed.make),
    model: Boolean(primaryTitle && titleParsed.model),
    trim: Boolean(primaryTitle && titleParsed.trim),
    identifier: Boolean(primary.identifier),
    price: Boolean(primaryPriceRaw && (primaryPrice.price || primaryPrice.low)),
    priceType: Boolean(primaryTypeRaw),
    mileage: Boolean(primary.mileage),
    transmission: Boolean(primary.transmission),
    exteriorColor: Boolean(primary.exteriorColor),
    engine: Boolean(primary.engine),
    numbersMatching: primaryNotesFound,
    lotNumber: Boolean(primaryLotEl),
  }

  const healedMethods = healedRecord.methods
  const merged: ExtractedRecord = { ...primary }
  const traces: FieldTrace[] = []

  for (const meta of FIELD_META) {
    const key = meta.key
    const primaryValue = primary[key]
    const healedValue = healedRecord.record[key]

    let value: ExtractedRecord[keyof ExtractedRecord] = primaryValue
    let method: TraceMethod = primaryHit[key] ? 'primary' : 'none'
    let status: 'ok' | 'recovered' | 'missing' = primaryHit[key] ? 'ok' : 'missing'

    if (!primaryHit[key] && healedValue !== null && healedValue !== undefined) {
      value = healedValue
      method = healedMethods[key] ?? 'derived'
      status = 'recovered'
      const target = merged as unknown as Record<string, unknown>
      target[key as string] = healedValue
    }

    if (key === 'price') {
      if (primaryHit[key]) {
        method = 'primary'
        status = 'ok'
      } else if (healedRecord.priceFound) {
        method = healedMethods.price ?? 'regex'
        status = 'recovered'
        merged.price = healedRecord.record.price
        merged.priceLow = healedRecord.record.priceLow
        merged.priceHigh = healedRecord.record.priceHigh
      } else {
        status = 'missing'
      }
    }

    if (key === 'numbersMatching' && !primaryHit[key] && !healedMethods.numbersMatching) {
      status = primaryNotesFound || healedRecord.record.numbersMatching ? 'ok' : 'missing'
      method = primaryNotesFound ? 'primary' : 'derived'
    }

    const display = fieldDisplay(key, merged, value)
    traces.push({
      key,
      label: meta.label,
      primarySelector: meta.primarySelector,
      healedSelector: meta.healedSelector,
      value: display,
      method,
      status,
      confidence: METHOD_CONFIDENCE[method],
      weight: meta.weight,
    })
  }

  merged.numbersMatching = healedRecord.record.numbersMatching || primary.numbersMatching
  if (!merged.title && healedRecord.record.title) merged.title = healedRecord.record.title
  const failures = FIELD_META.filter((m) => !primaryHit[m.key]).map((m) => ({
    selector: m.primarySelector,
    field: m.label,
    matched: doc.querySelectorAll(m.primarySelector).length,
  }))

  const recoveredTraces = traces.filter((t) => t.status === 'recovered')
  const weightTotal = recoveredTraces.reduce((sum, t) => sum + t.weight, 0)
  const weighted = recoveredTraces.reduce((sum, t) => sum + t.weight * t.confidence, 0)
  const healConfidence = weightTotal > 0 ? weighted / weightTotal : 1
  const identifier = (merged.identifier ?? '').toUpperCase().replace(/\s+/g, '')
  const identifierType: IdentifierType =
    identifier.length === 17 && /^[A-HJ-NPR-Z0-9]{17}$/.test(identifier) ? 'vin' : 'chassis'

  return {
    record: merged,
    traces,
    failures,
    healed: recoveredTraces.length > 0,
    healConfidence,
    identifierType,
  }
}

function fieldDisplay(
  key: keyof ExtractedRecord,
  record: ExtractedRecord,
  value: ExtractedRecord[keyof ExtractedRecord],
): string {
  if (key === 'price') return formatPrice(record) ?? '—'
  if (key === 'mileage') return value ? `${Number(value).toLocaleString('en-US')} mi` : '—'
  if (key === 'numbersMatching') return value ? 'TRUE' : 'FALSE'
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function parseMileage(raw: string | null): number | null {
  if (!raw) return null
  const match = raw.match(/([\d][\d,]{2,})\s*(?:miles|mi\b|km)?/i)
  if (!match) return null
  const value = Number(match[1].replace(/,/g, ''))
  return Number.isFinite(value) ? value : null
}

interface HealedResult {
  record: ExtractedRecord
  methods: Partial<Record<keyof ExtractedRecord, TraceMethod>>
  priceFound: boolean
}

function healListing(doc: Document, options: ExtractOptions): HealedResult {
  const { map, notes } = collectSpecs(doc)
  const bodyText = textOf(doc.body)
  const methods: Partial<Record<keyof ExtractedRecord, TraceMethod>> = {}

  const headingEl = doc.querySelector(
    'header.vehicle-heading-new h1, header.vehicle-heading-new h2, .vehicle-heading-new h1, .vehicle-heading-new h2, [data-v2-title], .vdp__title, h1, h2',
  )
  let title = textOf(headingEl)
  let titleMethod: TraceMethod = 'structural'
  if (!title || !/\b(19|20)\d{2}\b/.test(title)) {
    const match = bodyText.match(/\b((?:19|20)\d{2}\s+[A-Z][A-Za-z0-9&./()-]*(?:\s+[A-Z][A-Za-z0-9&./()-]*){0,5})/)
    title = match ? match[1].trim() : ''
    titleMethod = 'regex'
  }
  const parsedTitle = parseTitle(title)
  if (parsedTitle.year) methods.year = titleMethod
  if (parsedTitle.make) methods.make = titleMethod
  if (parsedTitle.model) methods.model = titleMethod
  if (parsedTitle.trim) methods.trim = titleMethod

  const identifier = findIdentifier(doc)
  if (identifier) methods.identifier = 'structural'

  const priceEl = doc.querySelector('[data-v2-pricing], .vdp__price, [data-price], .price')
  const priceRaw = priceEl ? textOf(priceEl) : bodyText
  const priceAttr = priceEl?.getAttribute('data-v2-pricing') ?? priceEl?.getAttribute('data-price') ?? ''
  const price = parseMoney(priceRaw)
  const priceFound = Boolean(price.price || price.low)
  if (priceFound) methods.price = priceEl ? 'structural' : 'regex'

  const contextEl = doc.querySelector('.v2-price, .price-block, .lot-header, header')
  const priceType = priceFound
    ? parsePriceType(priceRaw, textOf(contextEl ?? doc.body), priceAttr, options.channel)
    : 'Unknown'
  if (priceFound) methods.priceType = priceEl ? 'structural' : 'regex'

  const mileage = parseMileage(specLookup(map, [/mile|odometer/])) ?? parseMileage(bodyText.match(/([\d][\d,]{2,})\s*(?:miles|mi\b)/i)?.[0] ?? null)
  if (mileage) methods.mileage = map.size > 0 && specLookup(map, [/mile|odometer/]) ? 'label-pair' : 'regex'

  const transRaw = specLookup(map, [/trans|gearbox|gear box/])
  const transmissionFromMap = transRaw ?? null
  const transmissionRegex = bodyText.match(/(?:\d[- ]?speed\s+(?:manual|automatic)|(?:6|5|4)[- ]?speed|manual|automatic|pdk|dct|cvt)\b/i)?.[0]
  const transmission = transmissionFromMap ?? (transmissionRegex ? titleCase(transmissionRegex) : null)
  if (transmission) methods.transmission = transmissionFromMap ? 'label-pair' : 'regex'

  const colorFromMap = specLookup(map, [/exterior|paint|colou?r/])
  const colorFromList = COLORS.find((color) => new RegExp(`\\b${color}\\b`, 'i').test(bodyText))
  const exteriorColor = colorFromMap ?? colorFromList ?? null
  if (exteriorColor) methods.exteriorColor = colorFromMap ? 'label-pair' : 'regex'

  const engineFromMap = specLookup(map, [/engine|motor|displacement/])
  const engineRegex = bodyText.match(/\b\d\.\d\s?L[^.,;]{0,42}/i)?.[0]
  const engine = engineFromMap ?? (engineRegex ? engineRegex.trim() : null)
  if (engine) methods.engine = engineFromMap ? 'label-pair' : 'regex'

  const numbersMatching = /numbers?[-\s]?matching|matching numbers|matching-numbers/i.test(notes)
  if (numbersMatching || /numbers?[-\s]?matching|matching numbers/i.test(bodyText)) methods.numbersMatching = 'regex'

  const lotFromMap = specLookup(map, [/^lot|^stock/])
  const lotFromText = bodyText.match(/\bLot\s*#?\s*(\d+)\b/i)?.[1]
  const lotNumber = lotFromMap?.match(/\d+/)?.[0] ?? lotFromText ?? null
  if (lotNumber) methods.lotNumber = lotFromMap ? 'label-pair' : 'regex'

  const record: ExtractedRecord = {
    title: title || null,
    year: parsedTitle.year,
    make: parsedTitle.make,
    model: parsedTitle.model,
    trim: parsedTitle.trim,
    identifier,
    mileage,
    transmission,
    exteriorColor,
    engine,
    numbersMatching,
    price: price.price,
    priceLow: price.low,
    priceHigh: price.high,
    priceType,
    lotNumber,
  }

  return { record, methods, priceFound }
}
