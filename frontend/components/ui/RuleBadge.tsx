'use client'

import { useT } from '@/lib/i18n'
import type { RuleId } from '@/lib/messages'

interface RuleBadgeProps {
  ruleId: string
  triggered?: boolean
  className?: string
}

export default function RuleBadge({
  ruleId,
  triggered = false,
  className = '',
}: RuleBadgeProps) {
  const t = useT()
  const meta = t.rules[ruleId as RuleId] as { name: string; desc: string } | undefined
  const label = meta?.name ?? ruleId
  const title = meta ? `${meta.name}: ${meta.desc}` : ruleId

  return (
    <span
      title={title}
      className={[
        'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs',
        triggered
          ? 'bg-dome-accent-subtle text-dome-text-accent ring-1 ring-dome-border-accent'
          : 'bg-dome-elevated text-dome-muted ring-1 ring-dome-border',
        className,
      ].join(' ')}
    >
      {label}
      <span className={['font-mono text-[10px]', triggered ? 'text-dome-text-accent' : 'text-dome-tertiary'].join(' ')}>
        {ruleId}
      </span>
    </span>
  )
}
