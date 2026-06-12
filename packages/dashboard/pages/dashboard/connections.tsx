import { useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';

interface QBConnection {
  id: string;
  name: string;
  company: string;
  status: 'online' | 'offline';
  lastSeen: string;
  apiCalls: number;
}

const mockConnections: QBConnection[] = [
  { id: '1', name: 'Main Office QB', company: 'Acme Corp', status: 'online', lastSeen: 'Now', apiCalls: 45230 },
  { id: '2', name: 'Warehouse QB', company: 'Acme Corp — Warehouse', status: 'online', lastSeen: 'Now', apiCalls: 12400 },
  { id: '3', name: 'Remote Office QB', company: 'Acme Corp — Remote', status: 'offline', lastSeen: '2 hours ago', apiCalls: 8900 },
];

export default function ConnectionsPage() {
  const [connections, setConnections] = useState(mockConnections);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');

  const handleAdd = () => {
    if (!newName.trim()) return;
    setConnections([...connections, {
      id: String(Date.now()), name: newName, company: newCompany || 'New Company',
      status: 'offline', lastSeen: 'Never', apiCalls: 0,
    }]);
    setNewName(''); setNewCompany(''); setShowAdd(false);
  };

  return (
    <DashboardLayout>
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--text)]">QB Connections</h1>
            <p className="text-[var(--text-muted)] mt-1">Manage your QuickBooks Desktop connections</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2.5 bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white text-sm font-medium rounded-lg transition-colors">
            + Add Connection
          </button>
        </div>

        <div className="space-y-3">
          {connections.map((conn) => (
            <div key={conn.id} className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${conn.status === 'online' ? 'bg-[var(--green)]/10' : 'bg-[var(--text-dim)]/10'}`}>
                    <div className={`w-2.5 h-2.5 rounded-full ${conn.status === 'online' ? 'bg-[var(--green)]' : 'bg-[var(--text-dim)]'}`} />
                  </div>
                  <div>
                    <div className="font-medium text-[var(--text)]">{conn.name}</div>
                    <div className="text-sm text-[var(--text-muted)]">{conn.company}</div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right hidden sm:block">
                    <div className="text-sm font-medium text-[var(--text)]">{conn.apiCalls.toLocaleString()}</div>
                    <div className="text-xs text-[var(--text-muted)]">API calls</div>
                  </div>
                  <div className="text-right hidden md:block">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${conn.status === 'online' ? 'bg-[var(--green)]' : 'bg-[var(--text-dim)]'}`} />
                      <span className="text-sm text-[var(--text-sec)] capitalize">{conn.status}</span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{conn.lastSeen}</div>
                  </div>
                  <button onClick={() => setConnections(connections.filter(c => c.id !== conn.id))} className="p-2 rounded-lg hover:bg-red-500/10 transition-colors">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {connections.length === 0 && (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-full bg-[var(--panel)] flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--text-muted)]"><path d="M15 7h3a5 5 0 015 5 5 5 0 01-5 5h-3m-6 0H6a5 5 0 01-5-5 5 5 0 015-5h3"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            </div>
            <h3 className="font-semibold text-lg text-[var(--text)] mb-2">No connections yet</h3>
            <p className="text-[var(--text-muted)] text-sm mb-6">Add your first QuickBooks Desktop connection to get started.</p>
            <button onClick={() => setShowAdd(true)} className="px-4 py-2.5 bg-[var(--brand)] text-white text-sm font-medium rounded-lg">Add Connection</button>
          </div>
        )}

        {showAdd && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--panel)] p-6">
              <h2 className="text-lg font-semibold text-[var(--text)] mb-4">Add QB Desktop Connection</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-sec)] mb-1.5">Connection Name</label>
                  <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g., Main Office QB"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-sec)] mb-1.5">Company Name</label>
                  <input type="text" value={newCompany} onChange={e => setNewCompany(e.target.value)} placeholder="e.g., Acme Corp"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]" />
                </div>
                <div className="bg-[var(--bg)] rounded-lg p-4 text-sm text-[var(--text-muted)]">
                  <p className="font-medium text-[var(--text)] mb-1">Setup Instructions</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Download the AgentAPI Gateway app</li>
                    <li>Install it on the QB Desktop machine</li>
                    <li>Enter the pairing code shown in the app</li>
                  </ol>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 mt-6">
                <button onClick={() => setShowAdd(false)} className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-sec)] hover:bg-white/[0.03] transition-colors">Cancel</button>
                <button onClick={handleAdd} className="rounded-lg bg-[var(--brand)] hover:bg-[var(--brand-hover)] px-4 py-2.5 text-sm font-medium text-white transition-colors">Add Connection</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
