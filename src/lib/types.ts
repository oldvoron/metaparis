/** Shapes of the pipeline outputs in public/data/ (see data-pipeline/). */

export type ConfidenceTier = 'measured' | 'modelled range' | 'illustrative heuristic' | 'placeholder'

export interface SourcedValue<T> {
  value: T
  sourceId: string
  confidence: ConfidenceTier
  notes?: string
}

export interface ArrondissementBaseline {
  code: number
  insee: string
  name: string
  population: SourcedValue<number>
}

export interface SourceRecord {
  title: string
  publisher: string
  infoUrl: string
  dataYear: string
  license: string
  retrievedAt: string | null
  notes: string | null
}

export interface Baseline {
  generatedAt: string
  unit: string
  arrondissements: ArrondissementBaseline[]
  citywide: {
    canopyCover: {
      scope: string
      series: { year: number; pct: number }[]
      sourceId: string
      confidence: ConfidenceTier
      notes: string
    }
    floodExposure: {
      exposedThousands: number
      floodAreaShares: Record<number, number>
      sourceIds: string[]
      confidence: ConfidenceTier
      notes: string
    }
  }
  sources: Record<string, SourceRecord>
}
