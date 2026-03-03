"use client"

import { useEffect, useState, useCallback } from "react"
import { BarChart3, Users, Eye, Clock, AlertCircle, Loader2, Monitor, Smartphone, Tablet } from "lucide-react"

interface Site {
  id: string
  name: string
  domain: string
}

interface AnalyticsSummary {
  totalSessions: number
  uniqueVisitors: number
  pageViews: number
  avgDuration: number
}

interface PageStat {
  url: string
  views: number
  avgDuration: number
}

interface DayPoint {
  date: string
  sessions: number
}

interface AnalyticsData {
  summary: AnalyticsSummary
  sessions: Array<{ date: string; count?: number; sessions?: number }>
  topPages?: PageStat[]
  deviceBreakdown?: { desktop: number; mobile: number; tablet: number }
}

// ── Area Chart (inline SVG) ───────────────────────────────────────────────────
function AreaChart({ points }: { points: DayPoint[] }) {
  const W = 600
  const H = 120
  const pad = { top: 10, right: 10, bottom: 30, left: 40 }
  const chartW = W - pad.left - pad.right
  const chartH = H - pad.top - pad.bottom

  const maxVal = Math.max(...points.map((p) => p.sessions), 1)

  const toX = (i: number) => pad.left + (i / (points.length - 1)) * chartW
  const toY = (v: number) => pad.top + chartH - (v / maxVal) * chartH

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(p.sessions)}`)
    .join(" ")

  const areaD = `${pathD} L ${toX(points.length - 1)} ${pad.top + chartH} L ${toX(0)} ${pad.top + chartH} Z`

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
    y: pad.top + chartH * (1 - r),
    label: Math.round(maxVal * r),
  }))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: "140px" }}>
      <defs>
        <linearGradient id="hkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {gridLines.map(({ y, label }) => (
        <g key={y}>
          <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke="#1f2937" strokeWidth="1" />
          <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="9" fill="#4b5563">
            {label}
          </text>
        </g>
      ))}

      {/* Area */}
      <path d={areaD} fill="url(#hkGrad)" />

      {/* Line */}
      <path d={pathD} fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* X labels */}
      {points.map((p, i) => {
        if (i % Math.ceil(points.length / 7) !== 0 && i !== points.length - 1) return null
        const date = new Date(p.date)
        const label = `${date.getMonth() + 1}/${date.getDate()}`
        return (
          <text
            key={p.date}
            x={toX(i)}
            y={H - 6}
            textAnchor="middle"
            fontSize="9"
            fill="#4b5563"
          >
            {label}
          </text>
        )
      })}

      {/* Dots */}
      {points.map((p, i) => (
        <circle key={p.date} cx={toX(i)} cy={toY(p.sessions)} r="3" fill="#10b981" />
      ))}
    </svg>
  )
}

// ── Device Bar ────────────────────────────────────────────────────────────────
function DeviceBar({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400 flex items-center gap-2">
          <Icon className="w-4 h-4" />
          {label}
        </span>
        <span className="text-white font-medium">{value}%</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function buildChartPoints(sessions: AnalyticsData["sessions"], days: number): DayPoint[] {
  const map = new Map<string, number>()
  for (const s of sessions) {
    const key = s.date?.slice(0, 10) ?? ""
    map.set(key, (map.get(key) ?? 0) + (s.count ?? s.sessions ?? 1))
  }

  const points: DayPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    points.push({ date: key, sessions: map.get(key) ?? 0 })
  }
  return points
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState("")
  const [days, setDays] = useState("7")
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [sitesLoading, setSitesLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/sites")
      .then((r) => r.json())
      .then((d: Site[]) => {
        setSites(d)
        if (d.length > 0 && d[0]) setSelectedSiteId(d[0].id)
      })
      .catch(() => {})
      .finally(() => setSitesLoading(false))
  }, [])

  const fetchAnalytics = useCallback(async () => {
    if (!selectedSiteId) return
    setLoading(true)
    setError("")
    try {
      const res = await fetch(`/api/analytics/${selectedSiteId}?days=${days}`)
      if (!res.ok) throw new Error("Failed to load analytics")
      const json = await res.json()
      setData(json)
    } catch {
      setError("Failed to load analytics data.")
    } finally {
      setLoading(false)
    }
  }, [selectedSiteId, days])

  useEffect(() => {
    if (selectedSiteId) fetchAnalytics()
  }, [fetchAnalytics, selectedSiteId, days])

  const chartPoints = data ? buildChartPoints(data.sessions, Number(days)) : []

  const deviceBreakdown = data?.deviceBreakdown ?? { desktop: 60, mobile: 32, tablet: 8 }

  const topPages: PageStat[] = data?.topPages ?? []

  const kpis = [
    {
      label: "Total Sessions",
      value: data?.summary.totalSessions.toLocaleString() ?? "—",
      icon: BarChart3,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Unique Visitors",
      value: data?.summary.uniqueVisitors.toLocaleString() ?? "—",
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Page Views",
      value: data?.summary.pageViews.toLocaleString() ?? "—",
      icon: Eye,
      color: "text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      label: "Avg Session Duration",
      value: data?.summary.avgDuration != null ? formatDuration(data.summary.avgDuration) : "—",
      icon: Clock,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
  ]

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Analytics</h2>
          <p className="text-gray-400 mt-1 text-sm">Track sessions, visitors, and page views.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Site selector */}
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            disabled={sitesLoading}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-emerald-500"
          >
            {sitesLoading ? (
              <option>Loading...</option>
            ) : sites.length === 0 ? (
              <option value="">No sites</option>
            ) : (
              sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))
            )}
          </select>

          {/* Date range tabs */}
          <div className="flex bg-gray-800 border border-gray-700 rounded-lg p-1">
            {(["7", "30", "90"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  days === d
                    ? "bg-emerald-500 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 text-red-400 bg-red-950 border border-red-900 rounded-xl p-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide">{label}</p>
              <div className={`w-8 h-8 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
            </div>
            {loading ? (
              <div className="h-8 bg-gray-800 animate-pulse rounded w-20" />
            ) : (
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            )}
          </div>
        ))}
      </div>

      {/* Sessions Chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Sessions Over Time</h3>
        {loading ? (
          <div className="h-36 bg-gray-800 animate-pulse rounded-lg" />
        ) : chartPoints.length > 0 ? (
          <AreaChart points={chartPoints} />
        ) : (
          <div className="h-36 flex items-center justify-center text-gray-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Select a site to view chart data
          </div>
        )}
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Pages */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-white font-semibold mb-4">Top Pages</h3>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-gray-800 animate-pulse rounded" />
              ))}
            </div>
          ) : topPages.length === 0 ? (
            <p className="text-gray-500 text-sm">No page data yet.</p>
          ) : (
            <div className="overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-800">
                    <th className="text-left pb-2 font-normal">URL</th>
                    <th className="text-right pb-2 font-normal">Views</th>
                    <th className="text-right pb-2 font-normal">Avg Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {topPages.map((page) => (
                    <tr key={page.url} className="hover:bg-gray-800/50 transition-colors">
                      <td className="py-2.5 pr-4 text-gray-300 truncate max-w-[160px]">{page.url}</td>
                      <td className="py-2.5 text-right text-white font-medium">{page.views.toLocaleString()}</td>
                      <td className="py-2.5 text-right text-gray-400">{formatDuration(page.avgDuration)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Device Breakdown */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-white font-semibold mb-4">Device Breakdown</h3>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 bg-gray-800 animate-pulse rounded w-24" />
                  <div className="h-2 bg-gray-800 animate-pulse rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              <DeviceBar
                label="Desktop"
                value={deviceBreakdown.desktop}
                icon={Monitor}
                color="linear-gradient(90deg, #10b981, #059669)"
              />
              <DeviceBar
                label="Mobile"
                value={deviceBreakdown.mobile}
                icon={Smartphone}
                color="linear-gradient(90deg, #3b82f6, #1d4ed8)"
              />
              <DeviceBar
                label="Tablet"
                value={deviceBreakdown.tablet}
                icon={Tablet}
                color="linear-gradient(90deg, #8b5cf6, #6d28d9)"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
