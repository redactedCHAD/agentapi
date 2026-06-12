import { useUser } from '@clerk/nextjs';
import DashboardLayout from '../../components/DashboardLayout';

const apiUsageData = [
  { date: 'Mon', calls: 12400 },
  { date: 'Tue', calls: 18200 },
  { date: 'Wed', calls: 15800 },
  { date: 'Thu', calls: 22100 },
  { date: 'Fri', calls: 19500 },
  { date: 'Sat', calls: 8200 },
  { date: 'Sun', calls: 6400 },
];

const recentActivity = [
  { type: 'api', msg: 'GET /v1/invoices — 200 OK', time: '2 min ago' },
  { type: 'webhook', msg: 'Webhook delivered: invoice.created', time: '15 min ago' },
  { type: 'connection', msg: 'QB Desktop connection: Online', time: '1 hr ago' },
  { type: 'api', msg: 'POST /v1/customers — 201 Created', time: '2 hr ago' },
];

export default function DashboardHome() {
  const { user, isLoaded } = useUser();

  if (!isLoaded) return <DashboardLayout><div className="p-6">Loading...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">
            Welcome back, {user?.firstName || 'there'}
          </h1>
          <p className="text-[var(--text-muted)] mt-1">Here's what's happening with your API today.</p>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'API Calls Today', value: '8,234', change: '+12.5%', up: true, color: 'text-[var(--brand-accent)]' },
            { label: 'Active Connections', value: '3', change: '+1', up: true, color: 'text-[var(--green)]' },
            { label: 'Connected Customers', value: '48', change: '+3', up: true, color: 'text-[var(--brand-accent)]' },
            { label: 'Est. Monthly Cost', value: '$42.18', change: '-2.1%', up: false, color: 'text-[var(--text-sec)]' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-lg bg-[var(--brand)]/10 flex items-center justify-center`}>
                  <span className={`text-sm font-bold ${s.color}`}>#</span>
                </div>
                <span className={`text-xs font-medium ${s.up ? 'text-[var(--green)]' : 'text-red-400'}`}>
                  {s.change}
                </span>
              </div>
              <div className="text-2xl font-bold text-[var(--text)]">{s.value}</div>
              <div className="text-sm text-[var(--text-muted)]">{s.label}</div>
            </div>
          ))}
        </div>

        {/* API Usage Bar Chart */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-5">
          <h3 className="font-semibold text-[var(--text)] mb-4">API Usage (7 days)</h3>
          <div className="h-56 flex items-end gap-2">
            {apiUsageData.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5">
                <div className="w-full bg-[var(--brand)]/20 rounded-t-md relative" style={{ height: `${(d.calls / 25000) * 100}%` }}>
                  <div className="absolute inset-0 bg-[var(--brand-accent)] rounded-t-md opacity-80" />
                </div>
                <span className="text-xs text-[var(--text-muted)]">{d.date}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-5">
          <h3 className="font-semibold text-[var(--text)] mb-4">Recent Activity</h3>
          <div className="space-y-0">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-[var(--border-subtle)] last:border-0">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    a.type === 'api' ? 'bg-[var(--brand-accent)]' : a.type === 'webhook' ? 'bg-yellow-500' : 'bg-[var(--green)]'
                  }`} />
                  <span className="text-sm text-[var(--text-sec)]">{a.msg}</span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">{a.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
