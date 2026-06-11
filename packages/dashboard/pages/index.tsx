// packages/dashboard/pages/index.tsx
import Head from 'next/head';
import { useState } from 'react';

export default function DocsPage() {
  const [activeTab, setActiveTab] = useState<'ts' | 'py' | 'curl'>('ts');

  return (
    <div className="min-h-screen">
      <Head>
        <title>AgentAPI Documentation — QuickBooks Desktop JSON API</title>
        <meta name="description" content="QuickBooks Desktop as a modern JSON API. No SOAP. No qbXML. No Web Connector hell." />
      </Head>

      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-bg/85 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-brand rounded-md flex items-center justify-center text-white text-xs font-bold">A</div>
            <span className="text-text font-medium text-sm">AgentAPI</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="#" className="px-4 py-1.5 bg-brand text-white text-xs font-medium rounded-md">Get API Key</a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-28 pb-16">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-green/10 border border-green/20 rounded-full text-green text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 bg-green rounded-full animate-pulse" />
            Live — API keys active
          </div>
          <h1 className="text-5xl font-medium leading-tight tracking-tight mb-4">
            QuickBooks Desktop<br />
            <span className="bg-gradient-to-r from-brand-accent to-purple-400 bg-clip-text text-transparent">as a JSON API.</span>
          </h1>
          <p className="text-lg text-text-muted mb-8 max-w-lg">
            Stop fighting SOAP, qbXML, and the Web Connector. AgentAPI gives your app REST endpoints for every QuickBooks Desktop operation.
          </p>
          <div className="flex gap-3">
            <a href="#quickstart" className="px-6 py-2.5 bg-brand text-white text-sm font-medium rounded-md">Quick Start →</a>
            <a href="#api" className="px-6 py-2.5 bg-white/5 text-text-sec text-sm font-medium rounded-md border border-border">API Reference</a>
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section id="quickstart" className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-3xl font-medium tracking-tight mb-8">Quick Start</h2>
        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <h3 className="text-lg font-medium mb-4">1. Install</h3>
            <pre className="bg-panel border border-border rounded-lg p-4 text-sm overflow-x-auto"><code>npm install @agentapi/qbxml</code></pre>
          </div>
          <div>
            <h3 className="text-lg font-medium mb-4">2. Use</h3>
            <pre className="bg-panel border border-border rounded-lg p-4 text-sm overflow-x-auto"><code>{`import { QuickBooksClient } from '@agentapi/qbxml';
const qb = new QuickBooksClient();
const xml = qb.buildCustomerAdd({ Name: 'Acme Corp' });`}</code></pre>
          </div>
        </div>
      </section>

      {/* API Reference */}
      <section id="api" className="max-w-6xl mx-auto px-6 py-16 border-t border-border-subtle">
        <h2 className="text-3xl font-medium tracking-tight mb-8">API Reference</h2>
        <div className="space-y-4">
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-green/15 text-green">GET</span>
            <code className="text-sm text-text-sec font-mono">/v1/customers</code>
            <span className="text-sm text-text-muted ml-auto">List customers</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-brand/15 text-brand-accent">POST</span>
            <code className="text-sm text-text-sec font-mono">/v1/customers</code>
            <span className="text-sm text-text-muted ml-auto">Create customer</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-green/15 text-green">GET</span>
            <code className="text-sm text-text-sec font-mono">/v1/customers/:id</code>
            <span className="text-sm text-text-muted ml-auto">Get by ListID</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-brand/15 text-brand-accent">POST</span>
            <code className="text-sm text-text-sec font-mono">/v1/invoices</code>
            <span className="text-sm text-text-muted ml-auto">Create invoice</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-brand/15 text-brand-accent">POST</span>
            <code className="text-sm text-text-sec font-mono">/v1/payments</code>
            <span className="text-sm text-text-muted ml-auto">Record payment</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-green/15 text-green">GET</span>
            <code className="text-sm text-text-sec font-mono">/v1/reports/profit-loss</code>
            <span className="text-sm text-text-muted ml-auto">P&amp;L report</span>
          </div>
          <div className="flex items-center gap-4 p-3 bg-panel border border-border rounded-lg">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-green/15 text-green">GET</span>
            <code className="text-sm text-text-sec font-mono">/v1/reports/balance-sheet</code>
            <span className="text-sm text-text-muted ml-auto">Balance sheet</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle py-8 mt-16">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <span className="text-text-dim text-xs">© 2026 AgentAPI. The QuickBooks Desktop JSON API.</span>
          <div className="flex gap-4">
            <a href="#" className="text-text-muted text-xs hover:text-text">GitHub</a>
            <a href="#" className="text-text-muted text-xs hover:text-text">Twitter</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
