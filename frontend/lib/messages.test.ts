import { describe, expect, it } from 'vitest'
import { MESSAGES } from './messages'
import { chartTitle, describeError } from './i18n'
import { ParseError } from './fileParser'
import { APIError } from './api'
import type { ChartConfig, ColumnClassification } from './types'

/** The shape of a catalogue, with functions and arrays reduced to markers, for comparing languages. */
function shape(value: unknown): unknown {
  if (typeof value === 'function') return `fn/${value.length}`
  if (Array.isArray(value)) return `array/${value.length}`
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, shape((value as Record<string, unknown>)[key])]),
    )
  }
  return typeof value
}

const LOCALES = ['en', 'it', 'nl', 'de'] as const

function chart(rule_id: string, x: string | null, y: string | null, title = 'English title'): ChartConfig {
  return {
    chart_id: 'c',
    rule_id,
    chart_type: 'bar',
    title,
    x_column: x,
    y_column: y,
    color_column: null,
    secondary_y_column: null,
  }
}

const revenue: ColumnClassification = {
  column_name: 'revenue',
  classified_type: 'metric',
  unique_count: 10,
  can_be_negative: false,
  is_ordinal: false,
  unit: 'EUR',
  note: null,
}

describe('Data Intelligence catalogue (roadmap row "tools in every site language")', () => {
  it('has the same keys, functions and list lengths in every language', () => {
    const english = shape(MESSAGES.en)
    for (const locale of ['it', 'nl', 'de'] as const) {
      expect(shape(MESSAGES[locale]), locale).toEqual(english)
    }
  })

  it('labels every column type, rule, chart kind and review state the backend sends', () => {
    for (const locale of LOCALES) {
      const t = MESSAGES[locale]
      for (const type of ['date', 'ordered_category', 'category', 'metric'] as const) {
        expect(t.columnProfile.type[type], `${locale} ${type}`).toBeTruthy()
      }
      for (const rule of ['R-01', 'R-02', 'R-03', 'R-04', 'R-05', 'R-06', 'R-07'] as const) {
        expect(t.rules[rule].name, `${locale} ${rule}`).toBeTruthy()
      }
      for (const kind of ['line', 'bar', 'kpi', 'histogram', 'donut', 'summary_table', 'scatter']) {
        expect(t.charts.kind[kind], `${locale} ${kind}`).toBeTruthy()
      }
      for (const state of ['not_required', 'recommended', 'required', 'completed']) {
        expect(t.humanInLoop[state], `${locale} ${state}`).toBeTruthy()
      }
    }
  })
})

describe('chartTitle', () => {
  it('words each rule in the visitor language and keeps column names as they are', () => {
    expect(chartTitle(MESSAGES.en, chart('R-01', 'month', 'revenue'), [])).toBe('revenue Over Time')
    expect(chartTitle(MESSAGES.de, chart('R-02', 'region', 'revenue'), [])).toBe('revenue nach region')
    expect(chartTitle(MESSAGES.it, chart('R-07', 'price', 'volume'), [])).toBe('price rispetto a volume')
    expect(chartTitle(MESSAGES.nl, chart('R-06', null, null), [])).toBe('Gegevensoverzicht')
  })

  it('words a KPI as a total or a latest value, with its unit', () => {
    expect(chartTitle(MESSAGES.en, chart('R-03', null, 'revenue'), [revenue])).toBe('Total revenue (EUR)')
    const snapshot = { ...revenue, aggregation_hint: 'last' as const }
    expect(chartTitle(MESSAGES.en, chart('R-03', null, 'revenue'), [snapshot])).toBe('Latest revenue (EUR)')
    expect(chartTitle(MESSAGES.de, chart('R-03', null, 'revenue'), [revenue])).toBe('revenue (EUR) gesamt')
  })

  it("falls back to the backend's title for a rule it does not know", () => {
    expect(chartTitle(MESSAGES.it, chart('R-99', 'a', 'b', 'Something new'), [])).toBe('Something new')
  })
})

describe('describeError', () => {
  it('words a file error in the visitor language', () => {
    const err = new ParseError('tooLarge', 'File is too large (61.0 MB).', { size: '61.0' })
    expect(describeError(MESSAGES.de, err, 'x')).toBe(
      'Die Datei ist zu groß (61.0 MB). Die Höchstgröße beträgt 50 MB.',
    )
  })

  it('words a timeout and keeps the backend detail of other API errors', () => {
    expect(describeError(MESSAGES.nl, new APIError(408, 'Request timed out'), 'x')).toBe(MESSAGES.nl.errors.timeout)
    expect(describeError(MESSAGES.it, new APIError(422, 'bad column'), 'x')).toBe('Errore API 422: bad column')
  })

  it('uses the fallback for something that is not an error', () => {
    expect(describeError(MESSAGES.en, 'boom', 'fallback')).toBe('fallback')
  })
})

describe('histogram bins', () => {
  it('label each range in the viewer language', async () => {
    const { computeBins } = await import('@/components/dashboard/Histogram')
    const bins = computeBins([40065, 318069], MESSAGES.de.charts.binRange, 'de-DE')
    expect(bins[0].label).toBe('40,1K bis 67,9K')
    expect(computeBins([1, 2], MESSAGES.en.charts.binRange)[0].label).toBe('1 to 1.1')
  })
})
