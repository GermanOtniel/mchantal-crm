import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  defaultDateRange,
  fetchCampaignAnalyticsCharts,
  fetchCampaignAnalyticsKpis,
  type KpiCard,
} from '@/lib/api/analytics'

const CHART_COLORS = ['#f93d85', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#6366f1']

function KpiCardView({
  title,
  card,
  isPercent = false,
}: {
  title: string
  card: KpiCard | undefined
  isPercent?: boolean
}) {
  const value = card?.value ?? 0
  const change = card?.changePercent
  const formatted = isPercent ? `${value.toFixed(1)}%` : `${Math.round(value)}`
  return (
    <div className="rounded-lg border border-surface-border bg-surface-muted/20 p-3">
      <p className="text-xs font-medium tracking-wide text-text-muted uppercase">{title}</p>
      <p className="mt-1 text-2xl font-semibold text-text-primary">{formatted}</p>
      {change != null && (
        <p className={`mt-1 text-xs ${change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {change >= 0 ? '+' : ''}
          {isPercent ? `${change.toFixed(1)} pp` : `${change.toFixed(1)}%`} vs anterior
        </p>
      )}
    </div>
  )
}

export function CampaignAnalyticsPanel({ campaignId }: { campaignId: string }) {
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)

  const kpisQuery = useQuery({
    queryKey: ['analytics', 'campaign', campaignId, 'kpis'],
    queryFn: () => fetchCampaignAnalyticsKpis(campaignId),
  })

  const chartsQuery = useQuery({
    queryKey: ['analytics', 'campaign', campaignId, 'charts', from, to],
    queryFn: () => fetchCampaignAnalyticsCharts(campaignId, { from, to }),
  })

  const originData = chartsQuery.data?.origins ?? []
  const dailyData = chartsQuery.data?.daily ?? []

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpisQuery.isLoading ? (
          <>
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </>
        ) : (
          <>
            <KpiCardView title="Leads hoy" card={kpisQuery.data?.leadsToday} />
            <KpiCardView title="Leads esta semana" card={kpisQuery.data?.leadsThisWeek} />
            <KpiCardView title="Leads este mes" card={kpisQuery.data?.leadsThisMonth} />
            <KpiCardView title="Conversión (30d)" card={kpisQuery.data?.conversionRate} isPercent />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor={`from-${campaignId}`}>Desde</Label>
          <Input
            id={`from-${campaignId}`}
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`to-${campaignId}`}>Hasta</Label>
          <Input
            id={`to-${campaignId}`}
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-surface-border p-3">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Origen</h3>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="h-48 w-48 shrink-0">
              {originData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={originData}
                      dataKey="count"
                      nameKey="origin"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {originData.map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-text-muted">
                  Sin datos
                </div>
              )}
            </div>
            <ul className="min-w-0 flex-1 space-y-1.5">
              {originData.map((item, index) => (
                <li key={item.origin} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      aria-hidden
                    />
                    <span className="truncate capitalize text-text-primary">{item.origin}</span>
                  </span>
                  <span className="shrink-0 font-medium text-text-primary">{item.count}</span>
                </li>
              ))}
              {!originData.length && (
                <li className="text-sm text-text-muted">Sin datos de origen.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-surface-border p-3">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Leads por día</h3>
          <div className="h-56">
            {dailyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData}>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis width={32} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="enrollments" fill="#f93d85" radius={3} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-text-muted">
                Sin datos
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}