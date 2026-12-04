import type { FactoryData, NhtsaCall } from '../types'

interface NhtsaRow {
  Make: string
  Model: string
  ModelYear: string
  Manufacturer: string
  PlantCountry: string
  PlantCity: string
  BodyClass: string
  EngineCylinders: string
  DisplacementL: string
  FuelTypePrimary: string
  DriveType: string
  Series: string
  Trim: string
  VehicleType: string
  Doors: string
  EngineHP: string
  ErrorCode: string
  ErrorText: string
}

function endpointFor(vin: string): string {
  return `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${encodeURIComponent(vin)}?format=json`
}

function clean(value: string | undefined | null): string {
  if (!value || value === 'Not Applicable') return ''
  return value
}

export async function decodeVin(vin: string, signal?: AbortSignal): Promise<NhtsaCall> {
  const endpoint = endpointFor(vin)
  const started = performance.now()

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal,
    })
    const latencyMs = performance.now() - started
    if (!response.ok) {
      return {
        identifier: vin,
        endpoint,
        latencyMs,
        status: response.status,
        ok: false,
        error: `NHTSA responded ${response.status} ${response.statusText}`,
        factory: null,
      }
    }

    const payload = (await response.json()) as { Results?: NhtsaRow[]; Message?: string }
    const row = payload.Results?.[0]
    if (!row) {
      return {
        identifier: vin,
        endpoint,
        latencyMs,
        status: response.status,
        ok: false,
        error: payload.Message ?? 'Empty NHTSA result set',
        factory: null,
      }
    }

    const factory: FactoryData = {
      source: 'NHTSA vPIC',
      decodedAt: new Date().toISOString(),
      make: clean(row.Make),
      model: clean(row.Model),
      modelYear: clean(row.ModelYear),
      manufacturer: clean(row.Manufacturer),
      plantCountry: clean(row.PlantCountry),
      plantCity: clean(row.PlantCity),
      bodyClass: clean(row.BodyClass),
      engineCylinders: clean(row.EngineCylinders),
      displacementL: clean(row.DisplacementL),
      fuelTypePrimary: clean(row.FuelTypePrimary),
      driveType: clean(row.DriveType),
      series: clean(row.Series),
      trim: clean(row.Trim),
      vehicleType: clean(row.VehicleType),
      doors: clean(row.Doors),
      engineHp: clean(row.EngineHP),
      errorCode: row.ErrorCode,
      errorText: row.ErrorText,
    }

    return {
      identifier: vin,
      endpoint,
      latencyMs,
      status: response.status,
      ok: true,
      error: null,
      factory,
    }
  } catch (error) {
    const latencyMs = performance.now() - started
    const message = error instanceof Error ? error.message : 'Unknown network failure'
    return {
      identifier: vin,
      endpoint,
      latencyMs,
      status: 0,
      ok: false,
      error: message,
      factory: null,
    }
  }
}
