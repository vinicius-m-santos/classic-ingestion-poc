export type PriceType = 'Dealer Asking' | 'Auction Estimate' | 'Auction Result' | 'Unknown'

export type IdentifierType = 'vin' | 'chassis'

export type TraceMethod = 'primary' | 'structural' | 'label-pair' | 'regex' | 'derived' | 'none'

export type TraceStatus = 'ok' | 'recovered' | 'missing'

export interface ExtractedRecord {
  title: string | null
  year: number | null
  make: string | null
  model: string | null
  trim: string | null
  identifier: string | null
  mileage: number | null
  transmission: string | null
  exteriorColor: string | null
  engine: string | null
  numbersMatching: boolean
  price: number | null
  priceLow: number | null
  priceHigh: number | null
  priceType: PriceType
  lotNumber: string | null
}

export interface FieldTrace {
  key: keyof ExtractedRecord | 'priceBand'
  label: string
  primarySelector: string
  healedSelector: string
  value: string
  method: TraceMethod
  status: TraceStatus
  confidence: number
  weight: number
}

export interface Stage {
  id: number
  name: string
  description: string
  status: 'idle' | 'running' | 'success' | 'warning' | 'error'
  latencyMs: number | null
  detail: string
}

export interface FactoryData {
  source: 'NHTSA vPIC'
  decodedAt: string
  make: string
  model: string
  modelYear: string
  manufacturer: string
  plantCountry: string
  plantCity: string
  bodyClass: string
  engineCylinders: string
  displacementL: string
  fuelTypePrimary: string
  driveType: string
  series: string
  trim: string
  vehicleType: string
  doors: string
  engineHp: string
  errorCode: string
  errorText: string
}

export interface ChassisDecode {
  identifier: string
  length: number
  marque: string
  era: string
  series: string
  sequence: string
  productionYear: string
  stampLocation: string
  isoApplicable: false
  rationale: string[]
  decodedFields: { label: string; value: string }[]
}

export interface NhtsaCall {
  identifier: string
  endpoint: string
  latencyMs: number
  status: number
  ok: boolean
  error: string | null
  factory: FactoryData | null
}

export interface PatchLine {
  kind: 'context' | 'remove' | 'add' | 'hunk'
  selector: string
  field: string
  confidence: number
  text: string
}

export interface CanonicalPayload {
  schemaVersion: 'classic.vehicle.v2'
  source: {
    feedId: string
    provider: string
    channel: 'dealer' | 'auction' | 'custom'
    capturedAt: string
  }
  vehicle: {
    vin: string | null
    chassisNumber: string | null
    identifierType: IdentifierType
    year: number | null
    make: string | null
    model: string | null
    trim: string | null
    title: string | null
  }
  pricing: {
    currency: 'USD'
    type: PriceType
    amount: number | null
    estimateLow: number | null
    estimateHigh: number | null
    display: string | null
  }
  specs: {
    mileage: number | null
    mileageUnit: 'mi' | null
    transmission: string | null
    exteriorColor: string | null
    engine: string | null
    numbersMatching: boolean
    lotNumber: string | null
  }
  factory: FactoryData | null
  classicChassis: ChassisDecode | null
  ingestion: {
    pipelineVersion: '2.4.1'
    mode: 'primary' | 'self-healed'
    primaryFields: number
    healedFields: number
    droppedListings: number
    healConfidence: number
    totalLatencyMs: number
    nhtsaLatencyMs: number | null
    fieldSources: Record<string, string>
  }
}

export interface PipelineRun {
  id: string
  startedAt: string
  finishedAt: string
  mode: 'normal' | 'drift'
  sourceId: string
  html: string
  extraction: ExtractedRecord
  traces: FieldTrace[]
  failures: { selector: string; field: string; matched: number }[]
  healed: boolean
  healConfidence: number
  identifierType: IdentifierType
  factory: FactoryData | null
  nhtsa: NhtsaCall | null
  chassis: ChassisDecode | null
  stages: Stage[]
  totalLatencyMs: number
  payload: CanonicalPayload
  patch: PatchLine[]
  patchText: string
  dropped: number
  warnings: string[]
}

export interface LogEntry {
  id: string
  at: string
  level: 'info' | 'success' | 'warn' | 'error' | 'system'
  scope: string
  message: string
}

export interface FeedSource {
  id: string
  code: 'A' | 'B' | 'C' | 'D'
  label: string
  vehicle: string
  provider: string
  channel: 'Dealer' | 'Auction' | 'Custom'
  identifierKind: 'VIN-17' | 'CHASSIS' | 'AUTO'
  identifierPreview: string
  html: string
  driftHtml: string
  accent: string
}
