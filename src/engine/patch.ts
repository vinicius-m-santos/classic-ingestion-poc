import type { FieldTrace, PatchLine } from '../types'

const SELECTOR_KEYS: Record<string, string> = {
  year: 'title',
  make: 'title',
  model: 'title',
  trim: 'title',
  identifier: 'identifier',
  price: 'price',
  priceType: 'priceType',
  mileage: 'mileage',
  transmission: 'transmission',
  exteriorColor: 'exteriorColor',
  engine: 'engine',
  numbersMatching: 'notes',
  lotNumber: 'lotNumber',
}

interface SelectorPatch {
  key: string
  field: string
  from: string
  to: string
  confidence: number
}

export function buildPatch(traces: FieldTrace[], sourceId: string): { lines: PatchLine[]; text: string } {
  const recovered = traces.filter((t) => t.status === 'recovered')
  const grouped = new Map<string, SelectorPatch>()

  for (const trace of recovered) {
    const from = trace.primarySelector
    const to = trace.healedSelector
    const key = SELECTOR_KEYS[trace.key] ?? String(trace.key)
    const pairKey = `${from}=>${to}`
    const existing = grouped.get(pairKey)
    if (!existing || existing.confidence < trace.confidence) {
      grouped.set(pairKey, {
        key,
        field: trace.label,
        from,
        to,
        confidence: trace.confidence,
      })
    }
  }

  const patches = [...grouped.values()]
  const lines: PatchLine[] = []
  lines.push({ kind: 'hunk', selector: '', field: '', confidence: 1, text: `@@ acquisition/adapters/${sourceId}.selectors.ts @@` })
  lines.push({ kind: 'context', selector: '', field: '', confidence: 1, text: "export const SELECTORS = {" })

  for (const patch of patches) {
    lines.push({
      kind: 'remove',
      selector: patch.from,
      field: patch.field,
      confidence: patch.confidence,
      text: `-  ${patch.key}: '${patch.from}',`,
    })
    lines.push({
      kind: 'add',
      selector: patch.to,
      field: patch.field,
      confidence: patch.confidence,
      text: `+  ${patch.key}: '${patch.to}', // ${(patch.confidence * 100).toFixed(1)}% confidence`,
    })
  }

  lines.push({ kind: 'context', selector: '', field: '', confidence: 1, text: '}' })

  const worst = patches.length > 0 ? Math.min(...patches.map((p) => p.confidence)) : 1
  const text = [
    `# classic-ingestion self-heal patch`,
    `# source: ${sourceId}`,
    `# generated: ${new Date().toISOString()}`,
    `# selectors healed: ${patches.length}`,
    `# min confidence: ${(worst * 100).toFixed(1)}%`,
    '',
    ...lines.map((l) => l.text),
    '',
  ].join('\n')

  return { lines, text }
}
