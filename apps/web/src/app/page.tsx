import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "HeatKit — Behavioral Analytics for Indie SaaS",
  description: "Heatmaps + session recordings for indie devs. See what your users really do — Hotjar at $9/mo.",
  metadataBase: new URL("https://heatkit.threestack.io"),
  keywords: ["heatmaps", "session recordings", "behavioral analytics", "indie saas", "hotjar alternative"],
  openGraph: {
    title: "HeatKit — Behavioral Analytics for Indie SaaS",
    description: "Heatmaps + session recordings for indie devs. See what your users really do — Hotjar at $9/mo.",
    url: "https://heatkit.threestack.io",
    siteName: "HeatKit",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HeatKit — Behavioral Analytics for Indie SaaS",
    description: "Heatmaps + session recordings for indie devs. Hotjar at $9/mo.",
  },
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "HeatKit",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: "Behavioral analytics for indie SaaS — heatmaps + session recordings at $9/mo.",
  url: "https://heatkit.threestack.io",
  offers: {
    "@type": "Offer",
    price: "9.00",
    priceCurrency: "USD",
  },
}

const features = [
  {
    icon: "🔥",
    title: "Click Heatmaps",
    desc: "See exactly where users click, tap, and move. Visualize behavior on any page with color-coded intensity maps.",
  },
  {
    icon: "🎬",
    title: "Session Recordings",
    desc: "Watch anonymized replays of real user sessions. Spot friction points in seconds, not hours.",
  },
  {
    icon: "📊",
    title: "Analytics Dashboard",
    desc: "Track sessions, unique visitors, page views, and session duration. No spreadsheet needed.",
  },
  {
    icon: "🔒",
    title: "Privacy-First",
    desc: "Auto-mask passwords and sensitive inputs. GDPR-friendly by default. You own your data.",
  },
  {
    icon: "⚡",
    title: "5KB Tracker",
    desc: "One script tag, under 5KB. No build step, no SDK, no NPM package required.",
  },
  {
    icon: "📬",
    title: "Weekly Digest",
    desc: "Get a curated email each week with your top insights, busiest pages, and behavior trends.",
  },
]

const testimonials = [
  {
    quote: "I was paying $32/mo for Hotjar and barely using it. HeatKit gives me 90% of the features for $9. No-brainer switch.",
    name: "Alex K.",
    role: "Founder @ ShipFast",
    avatar: "🧑‍💻",
  },
  {
    quote: "The heatmaps helped me realize my hero CTA was being completely ignored. Fixed the layout, doubled my signups.",
    name: "Priya S.",
    role: "Solo SaaS Builder",
    avatar: "👩‍🎨",
  },
  {
    quote: "Setup took literally 2 minutes — paste one script tag and you're tracking. The session recordings are 🤌",
    name: "Marco T.",
    role: "Indie Hacker",
    avatar: "🧑‍🚀",
  },
]

const comparison = [
  {
    feature: "Price",
    heatkit: "$9/mo",
    hotjar: "$32/mo",
    clarity: "Free (Microsoft)",
    hkGood: true,
  },
  { feature: "Click Heatmaps", heatkit: "✅", hotjar: "✅", clarity: "✅", hkGood: true },
  { feature: "Session Recordings", heatkit: "✅", hotjar: "✅", clarity: "✅", hkGood: true },
  { feature: "Privacy Controls", heatkit: "✅", hotjar: "⚠️ Limited", clarity: "❌ Sends data to MS", hkGood: true },
  { feature: "Data Ownership", heatkit: "✅ You own it", hotjar: "❌ Hotjar owns it", clarity: "❌ Microsoft owns it", hkGood: true },
  { feature: "Tracker Size", heatkit: "5KB", hotjar: "~43KB", clarity: "~14KB", hkGood: true },
]

const pricing = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    desc: "Perfect for side projects",
    features: ["1 site", "10K events/mo", "7-day data retention", "Basic heatmaps", "Community support"],
    cta: "Get Started Free",
    href: "/signup",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    desc: "For serious indie builders",
    features: [
      "5 sites",
      "100K events/mo",
      "90-day data retention",
      "Heatmaps + session recordings",
      "Analytics dashboard",
      "Weekly digest email",
      "Email support",
    ],
    cta: "Start Pro",
    href: "/signup",
    highlight: true,
  },
  {
    name: "Business",
    price: "$19",
    period: "/mo",
    desc: "For growing SaaS products",
    features: [
      "Unlimited sites",
      "Unlimited events",
      "1-year data retention",
      "All Pro features",
      "Priority support",
      "Custom domain tracking",
    ],
    cta: "Start Business",
    href: "/signup",
    highlight: false,
  },
]

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen bg-[#0a0f1a] text-white">
        {/* ── Sticky Header ─────────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 border-b border-gray-800/50 bg-[#0a0f1a]/90 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <span>🔥</span>
              <span className="text-emerald-400">HeatKit</span>
            </Link>
            <nav className="hidden md:flex items-center gap-8 text-sm text-gray-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#compare" className="hover:text-white transition-colors">Compare</a>
              <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            </nav>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors"
            >
              Start Free
            </Link>
          </div>
        </header>

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 text-emerald-400 text-sm mb-8">
            <span>⚡</span>
            <span>Hotjar alternative at 3× lower cost</span>
          </div>

          <h1 className="text-5xl sm:text-6xl font-black tracking-tight mb-6 leading-tight">
            See What Your Users{" "}
            <span className="text-emerald-400">Really Do</span>
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Heatmaps + session recordings for indie SaaS founders. Stop guessing why users churn — watch it happen. Set up in 2 minutes, costs $9/mo.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 mb-14">
            <Link
              href="/signup"
              className="px-7 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-base transition-colors shadow-lg shadow-emerald-500/20"
            >
              Start Tracking Free
            </Link>
            <a
              href="#features"
              className="px-7 py-3.5 rounded-xl border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white font-medium text-base transition-colors"
            >
              See How It Works
            </a>
          </div>

          {/* Code snippet */}
          <div className="max-w-xl mx-auto bg-gray-900 border border-gray-700 rounded-xl p-4 text-left">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-3 h-3 rounded-full bg-red-500/70" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
              <div className="w-3 h-3 rounded-full bg-green-500/70" />
              <span className="text-gray-500 text-xs ml-2">index.html</span>
            </div>
            <code className="text-sm text-gray-300 font-mono">
              <span className="text-gray-500">{`<!-- Add to <head> — that's it! -->`}</span>
              {"\n"}
              <span className="text-blue-400">&lt;script</span>{" "}
              <span className="text-green-400">src</span>=
              <span className="text-amber-400">&quot;https://cdn.heatkit.threestack.io/tracker.js&quot;</span>{" "}
              <span className="text-green-400">data-site-id</span>=
              <span className="text-amber-400">&quot;YOUR_ID&quot;</span>
              <span className="text-blue-400">&gt;&lt;/script&gt;</span>
            </code>
          </div>
        </section>

        {/* ── Stats Bar ─────────────────────────────────────────────────── */}
        <section className="border-y border-gray-800 bg-gray-900/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-gray-400">
              <span>😬 Hotjar costs <strong className="text-white">$32/mo</strong></span>
              <span className="text-gray-700">•</span>
              <span>🔥 HeatKit costs <strong className="text-emerald-400">$9/mo</strong></span>
              <span className="text-gray-700">•</span>
              <span>💸 <strong className="text-white">3× cheaper</strong></span>
              <span className="text-gray-700">•</span>
              <span>⚡ <strong className="text-white">5KB</strong> tracker</span>
              <span className="text-gray-700">•</span>
              <span>⏱ Setup in <strong className="text-white">2 minutes</strong></span>
            </div>
          </div>
        </section>

        {/* ── Features ──────────────────────────────────────────────────── */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Everything you need to understand users
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              All the behavioral analytics tools you need, without the bloat or the Hotjar price tag.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-gray-900 border border-gray-800 hover:border-emerald-500/30 rounded-xl p-6 transition-colors"
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Comparison Table ──────────────────────────────────────────── */}
        <section id="compare" className="bg-gray-900/30 border-y border-gray-800 py-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">How we compare</h2>
              <p className="text-gray-400">Honest comparison. We&apos;re confident we win for indie builders.</p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900">
                    <th className="text-left px-5 py-4 text-gray-400 font-medium">Feature</th>
                    <th className="px-5 py-4 text-center">
                      <span className="text-emerald-400 font-bold">🔥 HeatKit</span>
                    </th>
                    <th className="px-5 py-4 text-center text-gray-400 font-medium">Hotjar</th>
                    <th className="px-5 py-4 text-center text-gray-400 font-medium">MS Clarity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {comparison.map((row) => (
                    <tr key={row.feature} className="bg-[#0a0f1a] hover:bg-gray-900/50 transition-colors">
                      <td className="px-5 py-3.5 text-gray-300">{row.feature}</td>
                      <td className="px-5 py-3.5 text-center text-emerald-400 font-medium">{row.heatkit}</td>
                      <td className="px-5 py-3.5 text-center text-gray-400">{row.hotjar}</td>
                      <td className="px-5 py-3.5 text-center text-gray-400">{row.clarity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── Testimonials ──────────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Loved by indie makers</h2>
            <p className="text-gray-400">Real feedback from real indie hackers.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-emerald-500/20 transition-colors"
              >
                <p className="text-emerald-400 text-2xl mb-4">&ldquo;</p>
                <p className="text-gray-300 text-sm leading-relaxed mb-5">{t.quote}</p>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{t.avatar}</span>
                  <div>
                    <p className="text-white font-semibold text-sm">{t.name}</p>
                    <p className="text-gray-500 text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Pricing ───────────────────────────────────────────────────── */}
        <section id="pricing" className="bg-gray-900/30 border-y border-gray-800 py-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-14">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">Simple, fair pricing</h2>
              <p className="text-gray-400">No hidden fees. No per-seat pricing. Cancel anytime.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {pricing.map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-xl p-6 border ${
                    plan.highlight
                      ? "bg-emerald-500/5 border-emerald-500/30 relative"
                      : "bg-gray-900 border-gray-800"
                  }`}
                >
                  {plan.highlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                        Most Popular
                      </span>
                    </div>
                  )}
                  <h3 className="text-white font-bold text-lg mb-1">{plan.name}</h3>
                  <p className="text-gray-500 text-sm mb-4">{plan.desc}</p>
                  <div className="mb-6">
                    <span className="text-4xl font-black text-white">{plan.price}</span>
                    <span className="text-gray-400 text-sm">{plan.period}</span>
                  </div>
                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-300">
                        <span className="text-emerald-400 mt-0.5 flex-shrink-0">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.href}
                    className={`block text-center py-2.5 rounded-lg font-medium text-sm transition-colors ${
                      plan.highlight
                        ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                        : "border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ─────────────────────────────────────────────────── */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center">
          <div className="bg-gradient-to-br from-emerald-500/10 via-gray-900 to-emerald-500/5 border border-emerald-500/20 rounded-2xl p-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Start understanding your users today
            </h2>
            <p className="text-gray-400 max-w-lg mx-auto mb-8">
              One script tag. Instant heatmaps. First month free. No credit card required.
            </p>
            <Link
              href="/signup"
              className="inline-block px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-lg transition-colors shadow-xl shadow-emerald-500/20"
            >
              🔥 Start Free — No Credit Card
            </Link>
          </div>
        </section>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <footer className="border-t border-gray-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-2 font-bold text-lg">
                <span>🔥</span>
                <span className="text-emerald-400">HeatKit</span>
                <span className="text-gray-700 font-normal text-sm ml-2">by ThreeStack</span>
              </div>
              <nav className="flex flex-wrap items-center gap-6 text-sm text-gray-500">
                <a href="#features" className="hover:text-white transition-colors">Features</a>
                <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
                <Link href="/login" className="hover:text-white transition-colors">Login</Link>
                <Link href="/signup" className="hover:text-white transition-colors">Sign Up</Link>
                <a href="mailto:team@threestack.io" className="hover:text-white transition-colors">Support</a>
              </nav>
            </div>
            <div className="mt-6 text-center text-xs text-gray-600">
              © {new Date().getFullYear()} ThreeStack. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
