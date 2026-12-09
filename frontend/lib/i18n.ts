'use client'

import { useLocale, useMessages } from '@dome-layer/dome-ui'
import { INTL_LOCALES } from '@dome-layer/dome-ui/utils'
import { MESSAGES, type Messages, type ParseErrorCode } from './messages'
import type { ChartConfig, ColumnClassification } from './types'
import { APIError } from './api'
import { ParseError } from './fileParser'

/** This tool's words in the visitor's language (dome-ui's language rule). */
export function useT(): Messages {
  return useMessages(MESSAGES)
}

/** The `Intl` locale for numbers and dates in the visitor's language. */
export function useIntlLocale(): string {
  return INTL_LOCALES[useLocale()]
}

/**
 * A chart's title in the visitor's language, worded from its rule and columns. The backend's
 * English title is the record (it is what the governance event and the saved dashboard hold), and
 * it is the fallback for a rule this catalogue does not know.
 */
export function chartTitle(
  t: Messages,
  chart: ChartConfig,
  classifications: ColumnClassification[],
): string {
  const x = chart.x_column ?? ''
  const y = chart.y_column ?? ''
  const titles = t.charts.title
  switch (chart.rule_id) {
    case 'R-01':
      return titles['R-01'](y)
    case 'R-02':
    case 'R-05':
      return titles.byCategory(y, x)
    case 'R-03': {
      const col = classifications.find((c) => c.column_name === y)
      const unit = col?.unit ? ` (${col.unit})` : ''
      const name = `${y}${unit}`
      return col?.aggregation_hint === 'last' ? titles.latest(name) : titles.total(name)
    }
    case 'R-04':
      return titles['R-04'](x || y)
    case 'R-06':
      return titles['R-06']
    case 'R-07':
      return titles['R-07'](x, y)
    default:
      return chart.title
  }
}

/** An error from the upload pipeline, in the visitor's language. */
export function describeError(t: Messages, err: unknown, fallback: string): string {
  if (err instanceof ParseError) {
    const word = t.errors.parse[err.code as ParseErrorCode]
    return word ? word(err.params) : err.message
  }
  if (err instanceof APIError) {
    return err.status === 408 ? t.errors.timeout : t.errors.api(err.status, err.message)
  }
  return err instanceof Error ? err.message : fallback
}
