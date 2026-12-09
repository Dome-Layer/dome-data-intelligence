'use client'

import { useT } from '@/lib/i18n'

export default function EmptyChart({ message }: { message?: string }) {
  const t = useT()
  return (
    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-dome-border">
      <p className="text-sm text-dome-muted">{message ?? t.charts.empty}</p>
    </div>
  )
}
