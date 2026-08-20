import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  defaultDateRange,
  fetchCampaignsTable,
  fetchOverviewCharts,
  fetchOverviewKpis,
  type CampaignPerformance,
  type KpiCard,
} from '@/lib/api/analytics'

const CHART_COLORS = ['#f93d85', '#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#6366f1']

function KpiCardView({
  title,
  card,
  suffix = '',
  isPercent = false,
}: {
  title: string
  card: KpiCard | undefined
  suffix?: string
  isPercent?: boolean
}) {
  const value = card?.value ?? 0
  const change = card?.changePercent
  const formatted = isPercent ? `${value.toFixed(1)}%` : `${Math.round(value)}${suffix}`

  return (
    <div className="rounded-xl border border-surface-border bg-surface-card p-4">
      <p className="text-xs font-medium tracking-wide text-text-muted uppercase">{title}</p>
      <p className="mt-2 text-3xl font-semibold text-text-primary">{formatted}</p>
      {change != null && (
        <p className={`mt-1 text-sm ${change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {change >= 0 ? '+' : ''}
          {isPercent ? `${change.toFixed(1)} pp` : `${change.toFixed(1)}%`} vs periodo anterior
        </p>
      )}
    </div>
  )
}

function OriginLegend({ data }: { data: Array<{ origin: string; count: number }> }) {
  const total = data.reduce((sum, item) => sum + item.count, 0)
  if (!data.length) {
    return <p className="text-sm text-text-muted">Sin datos de origen en el rango seleccionado.</p>
  }
  return (
    <ul className="space-y-2">
      {data.map((item, index) => {
        const color = CHART_COLORS[index % CHART_COLORS.length]
        const percent = total > 0 ? (item.count / total) * 100 : 0
        return (
          <li
            key={item.origin}
            className="flex items-center justify-between gap-3 rounded-lg border border-surface-border/60 px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden
              />
              <span className="truncate text-sm font-medium text-text-primary capitalize">
                {item.origin}
              </span>
            </div>
            <div className="shrink-0 text-right text-sm">
              <span className="font-semibold text-text-primary">{item.count}</span>
              <span className="ml-2 text-text-muted">({percent.toFixed(1)}%)</span>
            </div>
          </li>
        )
      })}
      <li className="flex justify-between border-t border-surface-border pt-2 text-xs text-text-muted">
        <span>Total</span>
        <span className="font-medium text-text-primary">{total}</span>
      </li>
    </ul>
  )
}

export function AnalyticsPage() {
  const navigate = useNavigate()
  const initialRange = useMemo(() => defaultDateRange(), [])
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [topN, setTopN] = useState(10)
  const [page, setPage] = useState(1)

  const kpisQuery = useQuery({ queryKey: ['analytics', 'kpis'], queryFn: fetchOverviewKpis })
  const chartsQuery = useQuery({
    queryKey: ['analytics', 'charts', from, to, topN],
    queryFn: () => fetchOverviewCharts({ from, to, topN }),
  })
  const tableQuery = useQuery({
    queryKey: ['analytics', 'campaigns-table', from, to, page],
    queryFn: () => fetchCampaignsTable({ from, to, page, limit: 25 }),
  })

  const originData = chartsQuery.data?.origins ?? []
  const campaignData = chartsQuery.data?.campaigns ?? []

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Dashboard</h1>
        <p className="mt-1 text-sm text-text-muted">Rendimiento de leads y conversiones.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpisQuery.isLoading ? (
          <>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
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

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-surface-border bg-surface-card p-4">
        <div className="space-y-1">
          <Label htmlFor="from">Desde</Label>
          <Input
            id="from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Hasta</Label>
          <Input
            id="to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="topN">Top campañas</Label>
          <select
            id="topN"
            className="h-10 rounded-md border border-surface-border bg-surface-muted/20 px-3 text-sm"
            value={topN}
            onChange={(e) => setTopN(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface-card p-4">
          <h2 className="mb-4 text-sm font-semibold text-text-primary">Origen de leads</h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="mx-auto h-52 w-52 shrink-0 sm:mx-0">
              {originData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={originData} dataKey="count" nameKey="origin" innerRadius={50} outerRadius={80} paddingAngle={2}>
                      {originData.map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-text-muted">
                  Sin datos
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <OriginLegend data={originData} />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-surface-border bg-surface-card">
          <div className="border-b border-surface-border px-4 py-3">
            <h2 className="text-sm font-semibold text-text-primary">Rendimiento por campaña</h2>
            <p className="text-xs text-text-muted">Top {topN} en el rango seleccionado</p>
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-surface-muted/30 text-left text-text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Campaña</th>
                <th className="px-4 py-3 font-medium text-right">Leads</th>
                <th className="px-4 py-3 font-medium text-right">Conversión</th>
              </tr>
            </thead>
            <tbody>
              {campaignData.map((row) => (
                <tr key={row.campaignId} className="border-t border-surface-border/70">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/analytics/campaigns/${row.campaignId}`)}
                      className="text-left text-text-primary hover:text-brand-primary hover:underline"
                    >
                      {row.campaignName}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.enrollments}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{row.conversionRate.toFixed(1)}%</td>
                </tr>
              ))}
              {!campaignData.length && !chartsQuery.isLoading && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-text-muted">
                    Sin datos en el rango.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface-card">
        <div className="border-b border-surface-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text-primary">Todas las campañas</h2>
        </div>
        <table className="min-w-full text-sm">
          <thead className="bg-surface-muted/30 text-left text-text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Campaña</th>
              <th className="px-4 py-3 font-medium text-right">Leads</th>
              <th className="px-4 py-3 font-medium text-right">Conversiones</th>
              <th className="px-4 py-3 font-medium text-right">Conversión</th>
            </tr>
          </thead>
          <tbody>
            {tableQuery.data?.items.map((row: CampaignPerformance) => (
              <tr key={row.campaignId} className="border-t border-surface-border/70">
                <td className="px-4 py-3 text-text-primary">{row.campaignName}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.enrollments}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.conversions}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.conversionRate.toFixed(1)}%</td>
              </tr>
            ))}
            {!tableQuery.data?.items.length && !tableQuery.isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-text-muted">
                  Sin datos en el rango seleccionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex justify-end gap-2 border-t border-surface-border px-4 py-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Anterior
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)}>
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  )
}