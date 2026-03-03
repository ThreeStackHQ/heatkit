import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "HeatKit — Behavioral Analytics for Indie SaaS",
  description: "Heatmaps + session recordings for indie devs — Hotjar, but $9/mo.",
  metadataBase: new URL("https://heatkit.threestack.io"),
  openGraph: {
    title: "HeatKit — Behavioral Analytics for Indie SaaS",
    description: "Heatmaps + session recordings for indie devs — Hotjar, but $9/mo.",
    url: "https://heatkit.threestack.io",
    siteName: "HeatKit",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
