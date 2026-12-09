'use client'

import type { ColumnClassification, ColumnSummary } from '@/lib/types'
import { useIntlLocale, useT } from '@/lib/i18n'
import type { ColumnType } from '@/lib/messages'

interface ColumnProfileTableProps {
  classifications: ColumnClassification[]
  columnSummary: ColumnSummary[]
  rowCount: number
}

const TYPE_COLOURS: Record<string, string> = {
  date:             'text-dome-text-accent bg-dome-accent-subtle ring-dome-border-accent',
  ordered_category: 'text-dome-muted bg-dome-elevated ring-dome-border',
  category:         'text-dome-warning bg-dome-warning-subtle ring-dome-warning-border',
  metric:           'text-dome-success bg-dome-success-subtle ring-dome-success-border',
}

function fmt(n: number | null | undefined, intl: string, na: string): string {
  if (n == null || !isFinite(n)) return na
  return n.toLocaleString(intl, { maximumFractionDigits: 2 })
}

export default function ColumnProfileTable({
  classifications,
  columnSummary,
  rowCount,
}: ColumnProfileTableProps) {
  const summaryByName = Object.fromEntries(columnSummary.map((s) => [s.name, s]))
  const t = useT()
  const intl = useIntlLocale()
  const na = t.notAvailable
  const headers = t.columnProfile.headers
  const typeLabel = (type: string) => t.columnProfile.type[type as ColumnType] ?? type
  const pct = (part: number, whole: number) =>
    (part / whole).toLocaleString(intl, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })

  function downloadCSV() {
    const csvRows = classifications.map((col) => {
      const s = summaryByName[col.column_name]
      const nullPct = s && rowCount > 0 ? pct(s.null_count, rowCount) : na
      const isMetric = col.classified_type === 'metric'
      return [
        col.column_name,
        typeLabel(col.classified_type),
        String(col.unique_count),
        nullPct,
        isMetric ? fmt(s?.min, intl, na) : '',
        isMetric ? fmt(s?.max, intl, na) : '',
        isMetric ? fmt(s?.mean, intl, na) : '',
        s?.sample_values?.slice(0, 3).join(', ') ?? '',
        col.unit ?? '',
        col.note ?? '',
      ]
    })
    const csv = [headers, ...csvRows]
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'column_profile.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <button
          onClick={downloadCSV}
          className="rounded border border-dome-border px-3 py-1 text-xs text-dome-muted hover:border-dome-border-accent hover:text-dome-text-accent"
        >
          {t.columnProfile.download}
        </button>
      </div>
      <div
        className="overflow-x-auto rounded-lg border border-dome-border"
        tabIndex={0}
        role="region"
        aria-label={t.columnProfile.tableLabel}
      >
        <table className="w-full min-w-max">
          <thead>
            <tr className="border-b border-dome-border bg-dome-elevated">
              {headers.map((h) => (
                <th
                  key={h}
                  className="px-3 py-2 text-left font-mono text-xs font-medium text-dome-muted"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-dome-surface">
            {classifications.map((col) => {
              const s = summaryByName[col.column_name]
              const colour =
                TYPE_COLOURS[col.classified_type] ?? 'text-dome-muted bg-dome-elevated ring-dome-border'
              const nullPct =
                s && rowCount > 0 ? pct(s.null_count, rowCount) : na
              const isMetric = col.classified_type === 'metric'
              const samples = s?.sample_values?.slice(0, 3).join(', ') ?? na
              return (
                <tr key={col.column_name} className="border-b border-dome-border last:border-0">
                  <td className="px-3 py-2 font-mono text-sm text-dome-text">{col.column_name}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex rounded px-1.5 py-0.5 font-mono text-xs ring-1 ${colour}`}
                    >
                      {typeLabel(col.classified_type)}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">{col.unique_count}</td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">{nullPct}</td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">
                    {isMetric ? fmt(s?.min, intl, na) : ''}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">
                    {isMetric ? fmt(s?.max, intl, na) : ''}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">
                    {isMetric ? fmt(s?.mean, intl, na) : ''}
                  </td>
                  <td className="max-w-[200px] truncate px-3 py-2 font-mono text-xs text-dome-muted">
                    {samples}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">{col.unit ?? na}</td>
                  <td className="px-3 py-2 font-mono text-xs text-dome-muted">{col.note ?? na}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
