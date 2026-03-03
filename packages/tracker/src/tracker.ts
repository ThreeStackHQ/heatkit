/*!
 * HeatKit Tracker v1.0.0
 * Vanilla JS behavioral analytics — clicks, moves, scroll, rage clicks
 * XSS-safe: no innerHTML, no eval, no Function()
 */

// ── Types ─────────────────────────────────────────────────────────────────────

type EventType = "click" | "move" | "scroll" | "rage_click"

interface HeatEvent {
  sessionId: string
  visitorId: string
  eventType: EventType
  x: number
  y: number
  pageUrl: string
  viewportW: number
  viewportH: number
  ts: number
}

interface TrackerConfig {
  apiKey: string
  endpoint?: string
  batchSize?: number
  flushInterval?: number
  throttleMs?: number
  debug?: boolean
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function generateUUID(): string {
  // Crypto-based UUID v4 — no eval, no Function()
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback using getRandomValues
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  return Array.from(bytes)
    .map((b, i) => {
      const hex = b.toString(16).padStart(2, "0")
      return [4, 6, 8, 10].includes(i) ? "-" + hex : hex
    })
    .join("")
}

function getOrCreateId(storage: Storage, key: string): string {
  try {
    const existing = storage.getItem(key)
    if (existing) return existing
    const id = generateUUID()
    storage.setItem(key, id)
    return id
  } catch {
    // Storage blocked (private mode, etc) — return ephemeral ID
    return generateUUID()
  }
}

function throttle<T extends unknown[]>(fn: (...args: T) => void, limitMs: number): (...args: T) => void {
  let lastCall = 0
  return (...args: T) => {
    const now = Date.now()
    if (now - lastCall >= limitMs) {
      lastCall = now
      fn(...args)
    }
  }
}

function debounce<T extends unknown[]>(fn: (...args: T) => void, waitMs: number): (...args: T) => void {
  let timer: ReturnType<typeof setTimeout>
  return (...args: T) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), waitMs)
  }
}

// ── Rage Click Detection ───────────────────────────────────────────────────────

interface ClickRecord {
  x: number
  y: number
  ts: number
}

class RageClickDetector {
  private clicks: ClickRecord[] = []
  private readonly windowMs = 500
  private readonly radius = 30
  private readonly threshold = 3

  check(x: number, y: number, ts: number): boolean {
    // Purge old clicks
    this.clicks = this.clicks.filter((c) => ts - c.ts <= this.windowMs)
    this.clicks.push({ x, y, ts })

    if (this.clicks.length < this.threshold) return false

    // Check if enough clicks are within radius
    const recent = this.clicks.filter((c) => ts - c.ts <= this.windowMs)
    let closeCount = 0
    for (const c of recent) {
      const dist = Math.sqrt((c.x - x) ** 2 + (c.y - y) ** 2)
      if (dist <= this.radius) closeCount++
    }

    if (closeCount >= this.threshold) {
      this.clicks = [] // reset after rage click detected
      return true
    }

    return false
  }
}

// ── Core Tracker ──────────────────────────────────────────────────────────────

class HeatKitTracker {
  private readonly apiKey: string
  private readonly endpoint: string
  private readonly batchSize: number
  private readonly flushInterval: number
  private readonly debug: boolean

  private readonly sessionId: string
  private readonly visitorId: string

  private batch: HeatEvent[] = []
  private flushTimer: ReturnType<typeof setInterval> | null = null
  private readonly rageDetector = new RageClickDetector()

  constructor(config: TrackerConfig) {
    this.apiKey = config.apiKey
    this.endpoint = config.endpoint ?? "https://heatkit.threestack.io/api/v1/events"
    this.batchSize = config.batchSize ?? 50
    this.flushInterval = config.flushInterval ?? 2000
    this.debug = config.debug ?? false

    // Session: new per tab (sessionStorage), Visitor: persistent (localStorage)
    this.sessionId = getOrCreateId(sessionStorage, "hk_sid")
    this.visitorId = getOrCreateId(localStorage, "hk_vid")

    this.attach()
    this.startFlushTimer()

    // Flush on tab close with keepalive
    window.addEventListener("pagehide", () => this.flush(true))
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.flush(true)
    })

    if (this.debug) {
      // eslint-disable-next-line no-console
      console.log("[HeatKit] initialized", { sessionId: this.sessionId, visitorId: this.visitorId })
    }
  }

  private attach(): void {
    const throttleMs = 50

    // Click tracking
    document.addEventListener("click", (e: MouseEvent) => {
      const ts = Date.now()
      const isRage = this.rageDetector.check(e.clientX, e.clientY, ts)
      if (isRage) {
        this.push("rage_click", e.clientX, e.clientY, ts)
      }
      this.push("click", e.clientX, e.clientY, ts)
    }, { passive: true, capture: true })

    // Mousemove tracking (throttled 50ms)
    const onMove = throttle((e: MouseEvent) => {
      this.push("move", e.clientX, e.clientY, Date.now())
    }, throttleMs)
    document.addEventListener("mousemove", onMove, { passive: true })

    // Scroll tracking (debounced 100ms, record scroll Y)
    const onScroll = debounce(() => {
      const scrollY = Math.round(window.scrollY)
      this.push("scroll", 0, scrollY, Date.now())
    }, 100)
    window.addEventListener("scroll", onScroll, { passive: true })
  }

  private push(eventType: EventType, x: number, y: number, ts: number): void {
    const event: HeatEvent = {
      sessionId: this.sessionId,
      visitorId: this.visitorId,
      eventType,
      x: Math.round(x),
      y: Math.round(y),
      pageUrl: location.href,
      viewportW: window.innerWidth,
      viewportH: window.innerHeight,
      ts,
    }
    this.batch.push(event)

    if (this.batch.length >= this.batchSize) {
      this.flush()
    }
  }

  private startFlushTimer(): void {
    this.flushTimer = setInterval(() => this.flush(), this.flushInterval)
  }

  private flush(keepalive = false): void {
    if (this.batch.length === 0) return

    const events = this.batch.splice(0, this.batch.length)
    const body = JSON.stringify({ apiKey: this.apiKey, events })

    fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": this.apiKey,
      },
      body,
      keepalive,
    }).catch(() => {
      // Silently fail — don't affect host site
    })

    if (this.debug) {
      // eslint-disable-next-line no-console
      console.log("[HeatKit] flushed", events.length, "events")
    }
  }

  destroy(): void {
    if (this.flushTimer) clearInterval(this.flushTimer)
    this.flush()
  }
}

// ── Auto-Init (IIFE / script tag usage) ───────────────────────────────────────

declare global {
  interface Window {
    HeatKit: typeof HeatKitTracker
    heatkit: HeatKitTracker | undefined
  }
}

function autoInit(): void {
  // Look for <script data-key="hk_live_xxx"> on the current script tag
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[data-key]')
  let apiKey = ""

  scripts.forEach((s) => {
    const key = s.dataset["key"]
    if (key && key.startsWith("hk_live_")) {
      apiKey = key
    }
  })

  // Also check window.HeatKitConfig for manual init
  const winConf = (window as unknown as { HeatKitConfig?: TrackerConfig }).HeatKitConfig
  if (winConf?.apiKey) {
    window.heatkit = new HeatKitTracker(winConf)
    return
  }

  if (apiKey) {
    window.heatkit = new HeatKitTracker({ apiKey })
  }
}

// Expose class for programmatic usage
window.HeatKit = HeatKitTracker

// Auto-init on DOM ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", autoInit)
} else {
  autoInit()
}

// ESM export for npm usage
export { HeatKitTracker, type TrackerConfig, type HeatEvent, type EventType }
export default HeatKitTracker
