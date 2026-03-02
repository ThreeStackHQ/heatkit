export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="text-gray-400 mt-1">Manage your account and preferences.</p>
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 space-y-6">
        <div>
          <h3 className="text-white font-semibold mb-4">Account</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-3 border-b border-gray-800">
              <span className="text-gray-400 text-sm">Email</span>
              <span className="text-gray-300 text-sm">Connected</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-gray-800">
              <span className="text-gray-400 text-sm">Plan</span>
              <span className="text-emerald-400 text-sm font-medium">Free</span>
            </div>
          </div>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-4">Danger Zone</h3>
          <button className="px-4 py-2 rounded-lg bg-red-500/10 text-red-400 border border-red-900 text-sm hover:bg-red-500/20 transition-colors">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  )
}
