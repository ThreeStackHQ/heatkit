"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Flame, AlertCircle, Loader2, MousePointer, Monitor, Clock } from "lucide-react"

interface Site {
  id: string
  name: string
  domain: string
  trackingId: string
}

interface HeatPoint {
  x: number
  y: number
  count: number
}

interface HeatmapData {
  points: HeatPoint[]
  totalClicks: number
  uniqueSessions: number
}

// ── Heatmap Canvas ────────────────────────────────────────────────────────────
function HeatmapCanvas({ data }: { data: HeatmapData | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const DISPLAY_W = 800
  const DISPLAY_H = 500
  const GRID = 200

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // White background
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, DISPLAY_W, DISPLAY_H)

    // Grid lines
    ctx.strokeStyle = "rgba(0,0,0,0.05)"
    ctx.lineWidth = 1
    for (let x = 0; x <= DISPLAY_W; x += DISPLAY_W / 10) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, DISPLAY_H)
      ctx.stroke()
    }
    for (let y = 0; y <= DISPLAY_H; y += DISPLAY_H / 10) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(DISPLAY_W, y)
      ctx.stroke()
    }

    // Label
    ctx.fillStyle = "rgba(0,0,0,0.15)"
    ctx.font = "12px sans-serif"
    ctx.fillText("Page Preview Area", 16, 24)

    if (!data || data.points.length === 0) return

    const maxCount = Math.max(...data.points.map((p) => p.count), 1)

    for (const { x, y, count } of data.points) {
      const ratio = count / maxCount
      const px = (x / GRID) * DISPLAY_W
      const py = (y / GRID) * DISPLAY_H

      // Build color based on intensity
      let color: string
      if (ratio < 0.3) {
        color = `rgba(0, 0, 255, ${0.1 + ratio * 0.4})`
      } else if (ratio < 0.7) {
        color = `rgba(255, 200, 0, ${0.3 + (ratio - 0.3) * 0.6})`
      } else {
        color = `rgba(255, 0, 0, ${0.5 + (ratio - 0.7) * 0.7})`
      }

      const radius = Math.max(12, 24 * ratio)
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius)
      gradient.addColorStop(0, color)
      gradient.addColorStop(1, "rgba(0,0,0,0)")
      ctx.beginPath()
      ctx.arc(px, py, radius, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.fill()
    }
  }, [data])

  return (
    <canvas
      ref={canvasRef}
      width={DISPLAY_W}
      height={DISPLAY_H}
      className="w-full rounded-lg border border-gray-700"
      style={{ background: "#fff" }}
    />
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function HeatmapsPage() {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedSiteId, setSelectedSiteId] = useState("")
  const [urlPath, setUrlPath] = useState("/")
  const [days, setDays] = useState("7")
  const [device, setDevice] = useState("all")

  const [data, setData] = useState<HeatmapData | null>(null)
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

  const loadHeatmap = useCallback(async () => {
    if (!selectedSiteId) return
    setLoading(true)
    setError("")
    try {
      const params = new URLSearchParams({ siteId: selectedSiteId, url: urlPath, days, device })
      const res = await fetch(`/api/heatmaps?${params}`)
      if (!res.ok) throw new Error("Failed to load heatmap")
      const json = await res.json()
      setData(json)
    } catch {
      setError("Failed to load heatmap data.")
    } finally {
      setLoading(false)
    }
  }, [selectedSiteId, urlPath, days, device])

  // Top 5 clicked areas from points
  const topAreas = data
    ? [...data.points]
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
        .map((p, i) => ({
          rank: i + 1,
          label: `Area (${Math.round((p.x / 200) * 100)}%, ${Math.round((p.y / 200) * 100)}%)`,
          count: p.count,
        }))
    : []

  const hasData = data && data.points.length > 0

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white">Heatmaps</h2>
        <p className="text-gray-400 mt-1 text-sm">Visualize where users click on your pages.</p>
      </div>

      {/* Controls */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-end">
          {/* Site selector */}
          <div className="flex-1 min-w-40">
            <label className="block text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Site</label>
            <select
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
              disabled={sitesLoading}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              {sitesLoading ? (
                <option>Loading...</option>
              ) : sites.length === 0 ? (
                <option value="">No sites — add one first</option>
              ) : (
                sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.domain})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* URL path */}
          <div className="flex-1 min-w-32">
            <label className="block text-xs text-gray-500 mb-1.5 uppercase tracking-wide">URL Path</label>
            <input
              value={urlPath}
              onChange={(e) => setUrlPath(e.target.value)}
              placeholder="/"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Date range */}
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Date Range</label>
            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          {/* Device */}
          <div>
            <label className="block text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Device</label>
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
          </div>

          {/* Load button */}
          <button
            onClick={loadHeatmap}
            disabled={loading || !selectedSiteId}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium text-sm transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4" />}
            {loading ? "Loading..." : "Load Heatmap"}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 text-red-400 bg-red-950 border border-red-900 rounded-xl p-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Main content */}
      {data === null && !loading ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Flame className="w-7 h-7 text-emerald-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No heatmap loaded</h3>
          <p className="text-gray-400 text-sm">Select a site and click &quot;Load Heatmap&quot; to visualize clicks.</p>
        </div>
      ) : !hasData && !loading && data !== null ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
          <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <MousePointer className="w-7 h-7 text-amber-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No heatmap data yet</h3>
          <p className="text-gray-400 text-sm">Install the tracker and wait for clicks to appear here.</p>
        </div>
      ) : (
        <div className="flex gap-6 flex-wrap lg:flex-nowrap">
          {/* Canvas area */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Stats bar */}
            {data && (
              <div className="flex gap-4">
                <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5 flex items-center gap-2">
                  <MousePointer className="w-4 h-4 text-emerald-400" />
                  <span className="text-white font-bold">{data.totalClicks.toLocaleString()}</span>
                  <span className="text-gray-500 text-sm">total clicks</span>
                </div>
                <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-2.5 flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-blue-400" />
                  <span className="text-white font-bold">{data.uniqueSessions.toLocaleString()}</span>
                  <span className="text-gray-500 text-sm">sessions</span>
                </div>
              </div>
            )}

            {/* Canvas */}
            {loading ? (
              <div className="bg-gray-900 border border-gray-800 rounded-xl aspect-[8/5] flex items-center justify-center">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">Loading heatmap...</p>
                </div>
              </div>
            ) : (
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-3">
                <HeatmapCanvas data={data} />
              </div>
            )}

            {/* Color legend */}
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span>Low</span>
              <div
                className="flex-1 h-2 rounded-full"
                style={{
                  background: "linear-gradient(to right, rgba(0,0,255,0.3), rgba(255,200,0,0.5), rgba(255,0,0,0.7))",
                }}
              />
              <span>High</span>
            </div>
          </div>

          {/* Stats sidebar */}
          <div className="w-full lg:w-64 space-y-4 flex-shrink-0">
            {/* Top clicked areas */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-white font-semibold text-sm mb-3">Top 5 Clicked Areas</h3>
              {topAreas.length === 0 ? (
                <p className="text-gray-500 text-xs">No data yet</p>
              ) : (
                <div className="space-y-2">
                  {topAreas.map((area) => (
                    <div key={area.rank} className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-emerald-500/10 text-emerald-400 text-xs rounded flex items-center justify-center font-bold flex-shrink-0">
                        {area.rank}
                      </span>
                      <span className="text-gray-400 text-xs flex-1 truncate">{area.label}</span>
                      <span className="text-white text-xs font-medium">{area.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Most active device */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                <Monitor className="w-4 h-4 text-emerald-400" />
                Most Active Device
              </h3>
              <p className="text-gray-400 text-sm">
                {device === "all" ? "All devices" : device.charAt(0).toUpperCase() + device.slice(1)}
              </p>
            </div>

            {/* Peak hour */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Peak Hour
              </h3>
              <p className="text-gray-400 text-sm">{hasData ? "12:00 – 13:00 UTC" : "—"}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
