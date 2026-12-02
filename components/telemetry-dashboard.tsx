'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import {
  Activity,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  Cpu,
  Layers3,
  Menu,
  MoreHorizontal,
  Radio,
  Search,
  Settings2,
  Truck,
  Wifi,
  X,
} from 'lucide-react'
import { FleetHealthPanel, FleetStats, FleetTable, VehicleHistoryPanel } from '@/components/fleet-panels'
import { formatTelemetryTime, telemetryFetcher, toFleetVehicle, type TelemetryPage } from '@/lib/telemetry'

function Brand() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark"><Activity size={19} strokeWidth={2.4} /></div>
      <span>overwatch<span className="brand-dot">.</span></span>
    </div>
  )
}

export function TelemetryDashboard() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All vehicles')
  const [activeNav, setActiveNav] = useState('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [apiModal, setApiModal] = useState(false)
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>()
  const { data, error, isLoading, mutate } = useSWR<TelemetryPage>(
    '/api/telemetry/vehicles?limit=500',
    telemetryFetcher,
    { refreshInterval: (latestData) => (latestData ? 15000 : 0), shouldRetryOnError: false },
  )

  const vehicles = useMemo(() => data?.items.map(toFleetVehicle) ?? [], [data])
  const total = data?.total ?? 0
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? vehicles[0]
  const latestReading = vehicles.reduce<string | undefined>((latest, vehicle) => {
    if (!latest || new Date(vehicle.timestamp).getTime() > new Date(latest).getTime()) return vehicle.timestamp
    return latest
  }, undefined)

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }

  const sidebar = <>
    <div className="sidebar-top"><Brand /><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
    <div className="workspace-switcher"><div className="workspace-avatar">N</div><div className="workspace-copy"><strong>Northstar Logistics</strong><span>Fleet operations</span></div><ChevronDown size={15} /></div>
    <div className="nav-label">WORKSPACE</div>
    <nav className="sidebar-nav" aria-label="Main navigation">
      {[{ name: 'Overview', icon: Layers3 }, { name: 'Live fleet', icon: Truck, count: data ? String(total) : undefined }, { name: 'Telemetry', icon: Activity }, { name: 'Alerts', icon: Bell }].map(({ name, icon: Icon, count }) => <button key={name} onClick={() => { setActiveNav(name); setMobileOpen(false); if (name === 'Telemetry' && selectedVehicle) setSelectedVehicleId(selectedVehicle.id); if (name === 'Live fleet') document.getElementById('fleet-table')?.scrollIntoView({ behavior: 'smooth' }) }} className={`nav-item ${activeNav === name ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{name}</span>{count && <span className="nav-count">{count}</span>}</button>)}
    </nav>
    <div className="nav-label sources-label">SOURCES</div>
    <div className="source-row"><span className="source-icon"><Radio size={15} /></span><span>Telemetry API</span><span className={`source-live ${error ? 'source-offline' : ''}`}><i />{data ? 'Live' : error ? 'Offline' : 'Connecting'}</span></div>
    <div className="source-row"><span className="source-icon postgres-icon">P</span><span>PostgreSQL</span><span className="source-live"><i />API-managed</span></div>
    <button className="add-source" onClick={() => setApiModal(true)}><span>+</span> Connection details</button>
    <div className="sidebar-bottom"><div className="plan-card"><div className="plan-head"><span>VEHICLES REPORTING</span><MoreHorizontal size={16} /></div><strong>{data ? total.toLocaleString() : '—'} <small>latest readings</small></strong><div className="plan-foot"><span>Refreshes every 15 seconds</span><span>{data ? 'Connected' : error ? 'Offline' : 'Pending'}</span></div></div><button className="profile-row" onClick={() => notify('Account settings')}><div className="profile-avatar">AK</div><div className="profile-copy"><strong>Alex Kim</strong><span>Admin</span></div><MoreHorizontal size={17} /></button></div>
  </>

  return (
    <div className="dashboard-shell">
      {mobileOpen && <button aria-label="Close navigation overlay" className="mobile-scrim" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>{sidebar}</aside>
      <main className="main-content">
        <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={19} /></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div><div className="topbar-actions"><span className={`environment-pill ${error ? 'environment-error' : ''}`}><i />{data ? 'Telemetry API connected' : error ? 'Telemetry API unavailable' : 'Connecting to telemetry API'}</span><button className="icon-button help-button" aria-label="Help" onClick={() => notify('Help center opened')}><CircleHelp size={18} /></button><span className="topbar-divider" /><button className="command-button" onClick={() => document.getElementById('fleet-search')?.focus()}><Search size={14} /><span>Quick search</span><kbd><Command size={10} /> K</kbd></button></div></header>
        <div className="page-content">
          <section className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> FLEET INTELLIGENCE</div><h1>Good morning, Alex <span className="wave">✳</span></h1><p className="page-subtitle">Live vehicle readings from your telemetry service.</p></div><div className="heading-actions"><span className="updated-time"><span className="pulse-dot" />{latestReading ? `Updated ${formatTelemetryTime(latestReading)}` : isLoading ? 'Loading readings' : 'Waiting for readings'}</span><button className="outline-button" onClick={() => setApiModal(true)}><Settings2 size={15} /> API details</button></div></section>

          {error && <div className="api-alert" role="status"><Wifi size={16} /><div><strong>Live telemetry is unavailable</strong><span>{error.message}</span></div><button onClick={() => void mutate()}>Retry</button></div>}

          <FleetStats vehicles={vehicles} total={total} />

          <section className="middle-grid">
            <VehicleHistoryPanel vehicleId={selectedVehicle?.id} />
            <FleetHealthPanel vehicles={vehicles} onViewWarnings={() => { setFilter('Warning'); setActiveNav('Live fleet'); document.getElementById('fleet-table')?.scrollIntoView({ behavior: 'smooth' }) }} />
          </section>

          <div id="fleet-table"><FleetTable vehicles={vehicles} total={total} query={query} onQueryChange={setQuery} filter={filter} onFilterChange={setFilter} selectedVehicleId={selectedVehicle?.id} onSelectVehicle={(vehicleId) => { setSelectedVehicleId(vehicleId); setActiveNav('Telemetry') }} loading={isLoading} error={error} onRefresh={() => void mutate()} /></div>
          <footer className="page-footer"><span><span className={`footer-indicator ${error ? 'footer-offline' : ''}`} />Telemetry API <strong>{data ? 'connected' : error ? 'unavailable' : 'connecting'}</strong></span><span>{data ? `Latest data ${latestReading ? formatTelemetryTime(latestReading) : 'received'}` : 'Authenticated server-side connection · API v1'}</span></footer>
        </div>
      </main>
      {notice && <div className="toast" role="status"><Check size={15} />{notice}</div>}
      {apiModal && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setApiModal(false) }}><section className="api-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="icon-button modal-close" aria-label="Close dialog" onClick={() => setApiModal(false)}><X size={18} /></button><div className="modal-icon"><Cpu size={20} /></div><h2 id="modal-title">Telemetry read API</h2><p>The dashboard reads fleet snapshots and per-vehicle history through a server-side proxy. The API key is never sent to the browser.</p><div className="endpoint-label">FLEET SNAPSHOTS</div><code className="endpoint-code">GET /v1/vehicles</code><div className="endpoint-label">VEHICLE HISTORY</div><code className="endpoint-code">GET /v1/vehicles/:id/history</code><div className={`modal-note ${data ? 'modal-connected' : ''}`}><Wifi size={15} />{data ? 'Connected · refreshes every 15 seconds' : error ? error.message : 'Waiting for API configuration'}</div><button className="modal-primary" onClick={() => setApiModal(false)}>Close</button></section></div>}
    </div>
  )
}
