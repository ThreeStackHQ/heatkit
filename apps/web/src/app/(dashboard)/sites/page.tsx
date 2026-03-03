"use client"

import { useState, useEffect, useCallback } from "react"
import { Globe, Plus, Trash2, Code2, Copy, Check, AlertCircle, Loader2, ExternalLink } from "lucide-react"

interface Site {
  id: string
  name: string
  domain: string
  trackingId: string
  createdAt: string
}

// ── Add Site Modal ────────────────────────────────────────────────────────────
function AddSiteModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName] = useState("")
  const [domain, setDomain] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? "Failed to create site")
      }
      setName("")
      setDomain("")
      onCreated()
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-4">Add New Site</h2>
        {error && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-950 border border-red-900 rounded-lg p-3 mb-4">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Site Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My App"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Domain</label>
            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="myapp.com"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium text-sm transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {loading ? "Creating..." : "Create Site"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Delete Confirm Modal ──────────────────────────────────────────────────────
function DeleteModal({
  site,
  onClose,
  onDeleted,
}: {
  site: Site | null
  onClose: () => void
  onDeleted: () => void
}) {
  const [loading, setLoading] = useState(false)

  async function handleDelete() {
    if (!site) return
    setLoading(true)
    try {
      await fetch(`/api/sites/${site.id}`, { method: "DELETE" })
      onDeleted()
      onClose()
    } finally {
      setLoading(false)
    }
  }

  if (!site) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-gray-900 border border-gray-700 rounded-xl w-full max-w-sm p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-2">Delete Site</h2>
        <p className="text-gray-400 text-sm mb-6">
          Are you sure you want to delete <span className="text-white font-medium">{site.name}</span>?
          This will permanently remove all heatmap and analytics data.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-medium text-sm transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Snippet Modal ─────────────────────────────────────────────────────────────
function SnippetModal({ site, onClose }: { site: Site | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false)

  if (!site) return null

  const snippet = `<script src="https://cdn.heatkit.threestack.io/tracker.js" data-site-id="${site.trackingId}"></script>`

  function handleCopy() {
    navigator.clipboard.writeText(snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-1">Install Tracker</h2>
        <p className="text-gray-400 text-sm mb-4">
          Add this snippet to your site&apos;s <code className="text-emerald-400 bg-gray-800 px-1 py-0.5 rounded text-xs">&lt;head&gt;</code> tag.
        </p>
        <div className="bg-gray-950 border border-gray-700 rounded-lg p-4 relative group">
          <pre className="text-xs text-gray-300 whitespace-pre-wrap break-all font-mono leading-relaxed">
            {snippet}
          </pre>
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-xs text-gray-400 hover:text-white transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <p className="text-gray-500 text-xs mt-3">
          📊 Data will appear in your dashboard within a few minutes of the first event.
        </p>
        <div className="mt-5 text-right">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Site Card ─────────────────────────────────────────────────────────────────
function SiteCard({
  site,
  onDelete,
  onShowSnippet,
}: {
  site: Site
  onDelete: (site: Site) => void
  onShowSnippet: (site: Site) => void
}) {
  const isActive = true // mock — all sites are active once created

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Globe className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">{site.name}</h3>
            <a
              href={`https://${site.domain}`}
              target="_blank"
              rel="noreferrer"
              className="text-gray-500 text-xs hover:text-emerald-400 flex items-center gap-1 transition-colors"
            >
              {site.domain}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
        <span
          className={`text-xs px-2 py-1 rounded-full font-medium ${
            isActive
              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              : "bg-gray-800 text-gray-400 border border-gray-700"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-800 rounded-lg px-3 py-2">
          <p className="text-gray-500 text-xs">Sessions Today</p>
          <p className="text-white font-bold text-lg mt-0.5">0</p>
        </div>
        <div className="bg-gray-800 rounded-lg px-3 py-2">
          <p className="text-gray-500 text-xs">Sessions This Week</p>
          <p className="text-white font-bold text-lg mt-0.5">0</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onShowSnippet(site)}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-sm transition-colors"
        >
          <Code2 className="w-4 h-4" />
          Install Snippet
        </button>
        <button
          onClick={() => onDelete(site)}
          className="p-2 rounded-lg bg-gray-800 hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SitesPage() {
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [showAdd, setShowAdd] = useState(false)
  const [deleteSite, setDeleteSite] = useState<Site | null>(null)
  const [snippetSite, setSnippetSite] = useState<Site | null>(null)

  const fetchSites = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/sites")
      if (!res.ok) throw new Error("Failed to load sites")
      const data = await res.json()
      setSites(data)
    } catch {
      setError("Failed to load sites. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSites()
  }, [fetchSites])

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Sites</h2>
          <p className="text-gray-400 mt-1 text-sm">
            Manage your tracked sites and install the snippet.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Site
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="w-10 h-10 bg-gray-800 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-800 rounded w-3/4" />
                  <div className="h-3 bg-gray-800 rounded w-1/2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="h-14 bg-gray-800 rounded-lg" />
                <div className="h-14 bg-gray-800 rounded-lg" />
              </div>
              <div className="h-9 bg-gray-800 rounded-lg" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 text-red-400 bg-red-950 border border-red-900 rounded-xl p-4">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium">{error}</p>
            <button onClick={fetchSites} className="text-sm text-red-300 hover:text-red-200 underline mt-1">
              Try again
            </button>
          </div>
        </div>
      ) : sites.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Globe className="w-7 h-7 text-emerald-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No sites yet</h3>
          <p className="text-gray-400 text-sm mb-6">Add your first site to start tracking.</p>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Your First Site
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sites.map((site) => (
            <SiteCard
              key={site.id}
              site={site}
              onDelete={setDeleteSite}
              onShowSnippet={setSnippetSite}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      <AddSiteModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onCreated={fetchSites}
      />
      <DeleteModal
        site={deleteSite}
        onClose={() => setDeleteSite(null)}
        onDeleted={fetchSites}
      />
      <SnippetModal
        site={snippetSite}
        onClose={() => setSnippetSite(null)}
      />
    </div>
  )
}
