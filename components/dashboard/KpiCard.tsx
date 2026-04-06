import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  title: string
  value: string
  sub?: string
  icon: LucideIcon
  trend?: 'up' | 'down' | 'neutral'
  highlight?: boolean
  className?: string
}

export function KpiCard({ title, value, sub, icon: Icon, trend, highlight, className }: KpiCardProps) {
  return (
    <div className={cn(
      'rounded-xl border p-5 flex flex-col gap-3 transition-all duration-200 hover:border-border/80',
      highlight
        ? 'bg-primary/5 border-primary/30'
        : 'bg-card border-border',
      className
    )}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div className={cn(
          'p-2 rounded-lg',
          highlight ? 'bg-primary/10' : 'bg-muted'
        )}>
          <Icon className={cn('w-4 h-4', highlight ? 'text-primary' : 'text-muted-foreground')} />
        </div>
      </div>

      <div>
        <p className={cn(
          'text-2xl font-bold font-data tracking-tight',
          trend === 'up' ? 'text-green-400' :
          trend === 'down' ? 'text-red-400' :
          'text-foreground'
        )}>
          {value}
        </p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  )
}
