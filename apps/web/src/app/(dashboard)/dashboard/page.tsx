import { auth } from "@/auth"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  return (
    <div className="min-h-screen bg-[#0a0f1a] p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-white">
            🔥 <span className="text-emerald-400">HeatKit</span>
          </h1>
          <span className="text-gray-400 text-sm">{session.user.email}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[
            { label: "Sessions This Week", value: "0", trend: "—" },
            { label: "Pageviews", value: "0", trend: "—" },
            { label: "Avg Session Duration", value: "0s", trend: "—" },
          ].map((card) => (
            <div key={card.label} className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <p className="text-gray-500 text-xs uppercase tracking-wide">{card.label}</p>
              <p className="text-3xl font-bold text-emerald-400 mt-2">{card.value}</p>
              <p className="text-gray-600 text-sm mt-1">{card.trend}</p>
            </div>
          ))}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <p className="text-gray-400">
            Add your tracker to start collecting data
          </p>
          <p className="text-gray-600 text-sm mt-2">
            Go to Sites → select your site → copy the snippet
          </p>
        </div>
      </div>
    </div>
  )
}
