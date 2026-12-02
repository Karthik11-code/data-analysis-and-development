'use client'

import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  Cpu,
  Gauge,
  Layers3,
  MapPin,
  Menu,
  MoreHorizontal,
  Radio,
  Search,
  Settings2,
  ShieldCheck,
  Truck,
  Wifi,
  X,
} from 'lucide-react'

type Vehicle = {
  id: string
  driver: string
  initials: string
  route: string
  status: 'Healthy' | 'Warning' | 'Idle'
  speed: number
  temp: number
  battery: number
  pressure: number
  location: string
  color: string
}

const fleet: Vehicle[] = [
  { id: 'VIN-0042', driver: 'Marcus Chen', initials: 'MC', route: 'Downtown → Airport', status: 'Warning', speed: 68, temp: 108.4, battery: 12.4, pressure: 31.8, location: 'Pune, Maharashtra', color: '#c5a0ff' },
  { id: 'VIN-0018', driver: 'Ava Patel', initials: 'AP', route: 'Westside delivery', status: 'Healthy', speed: 54, temp: 91.2, battery: 12.7, pressure: 32.1, location: 'Mumbai, Maharashtra', color: '#f3a58f' },
  { id: 'VIN-0031', driver: 'Noah Williams', initials: 'NW', route: 'North loop', status: 'Healthy', speed: 82, temp: 88.7, battery: 12.6, pressure: 32.4, location: 'Nashik, Maharashtra', color: '#8eb8a6' },
  { id: 'VIN-0007', driver: 'Sofia Rivera', initials: 'SR', route: 'Central district', status: 'Idle', speed: 0, temp: 76.1, battery: 12.8, pressure: 31.9, location: 'Pimpri-Chinchwad', color: '#f2cb7a' },
  { id: 'VIN-0026', driver: 'Ethan Brooks', initials: 'EB', route: 'Eastside delivery', status: 'Healthy', speed: 46, temp: 93.5, battery: 12.5, pressure: 32.6, location: 'Aurangabad, Maharashtra', color: '#87a9e5' },
  { id: 'VIN-0012', driver: 'Mia Thompson', initials: 'MT', route: 'Airport → Downtown', status: 'Healthy', speed: 71, temp: 89.8, battery: 12.7, pressure: 32.2, location: 'Pune, Maharashtra', color: '#dd9fc5' },
]

const chartBars = [
  [22, 36, 27, 45], [30, 43, 35, 52], [28, 40, 32, 47], [38, 48, 40, 59],
  [34, 44, 38, 53], [42, 56, 45, 65], [38, 51, 43, 59], [48, 63, 50, 72],
  [44, 59, 48, 66], [53, 68, 56, 78], [47, 61, 52, 70], [59, 74, 62, 86],
  [54, 69, 57, 77], [63, 80, 66, 91], [57, 72, 60, 82], [68, 84, 71, 96],
  [61, 77, 65, 88], [70, 88, 74, 100], [64, 80, 68, 91], [73, 91, 77, 103],
  [67, 83, 72, 95], [76, 96, 80, 108], [70, 87, 73, 98], [80, 101, 84, 112],
]

function Brand() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark"><Activity size={19} strokeWidth={2.4} /></div>
      <span>overwatch<span className="brand-dot">.</span></span>
    </div>
  )
}

function Sparkline({ color, id }: { color: string; id: string }) {
  return (
    <svg className="sparkline" viewBox="0 0 118 38" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`fade-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".2" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d="M0 31 C10 28 12 32 20 25 S31 28 39 20 S51 26 60 17 S69 20 77 14 S87 19 95 10 S108 14 118 4 L118 38 L0 38Z" fill={`url(#fade-${id})`} />
      <path d="M0 31 C10 28 12 32 20 25 S31 28 39 20 S51 26 60 17 S69 20 77 14 S87 19 95 10 S108 14 118 4" fill="none" stroke={color} strokeWidth="1.8" />
    </svg>
  )
}

function TelemetryChart() {
  return (
    <div className="chart-area">
      <div className="chart-y-labels"><span>1.2k</span><span>900</span><span>600</span><span>300</span><span>0</span></div>
      <div className="chart-main">
        <div className="chart-grid"><i /><i /><i /><i /><i /></div>
        <div className="bar-chart" aria-label="Sample telemetry throughput over the last 24 hours">
          {chartBars.map((bars, index) => <div className="bar-group" key={index}>
            {bars.map((height, series) => <span key={series} className={`chart-bar series-${series}`} style={{ height: `${height}%` }} />)}
          </div>)}
        </div>
        <div className="chart-x-labels"><span>12 AM</span><span>4 AM</span><span>8 AM</span><span>12 PM</span><span>4 PM</span><span>8 PM</span><span>Now</span></div>
      </div>
    </div>
  )
}

export function TelemetryDashboard() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All vehicles')
  const [range, setRange] = useState('24 hours')
  const [activeNav, setActiveNav] = useState('Overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [apiModal, setApiModal] = useState(false)

  const visibleFleet = useMemo(() => fleet.filter((vehicle) => {
    const matchesQuery = `${vehicle.id} ${vehicle.driver} ${vehicle.route} ${vehicle.location}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (filter === 'All vehicles' || vehicle.status === filter)
  }), [query, filter])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }

  const sidebar = <>
    <div className="sidebar-top"><Brand /><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
    <div className="workspace-switcher"><div className="workspace-avatar">N</div><div className="workspace-copy"><strong>Northstar Logistics</strong><span>Fleet operations</span></div><ChevronDown size={15} /></div>
    <div className="nav-label">WORKSPACE</div>
    <nav className="sidebar-nav" aria-label="Main navigation">
      {[{ name: 'Overview', icon: Layers3 }, { name: 'Live fleet', icon: Truck, count: '50' }, { name: 'Telemetry', icon: Activity }, { name: 'Alerts', icon: Bell, count: '3' }].map(({ name, icon: Icon, count }) => <button key={name} onClick={() => { setActiveNav(name); setMobileOpen(false); if (name !== 'Overview') notify(`${name} view selected`) }} className={`nav-item ${activeNav === name ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{name}</span>{count && <span className={`nav-count ${name === 'Alerts' ? 'alert-count' : ''}`}>{count}</span>}</button>)}
    </nav>
    <div className="nav-label sources-label">SOURCES</div>
    <div className="source-row"><span className="source-icon"><Radio size={15} /></span><span>Vehicle simulator</span><span className="source-live"><i />Live</span></div>
    <div className="source-row"><span className="source-icon postgres-icon">P</span><span>PostgreSQL</span><span className="source-live"><i />Ready</span></div>
    <button className="add-source" onClick={() => setApiModal(true)}><span>+</span> Connect a source</button>
    <div className="sidebar-bottom"><div className="plan-card"><div className="plan-head"><span>INGESTION TODAY</span><MoreHorizontal size={16} /></div><strong>2.4M <small>/ 5M events</small></strong><div className="plan-progress"><span /></div><div className="plan-foot"><span>48% of daily limit</span><span>Resets in 8h</span></div></div><button className="profile-row" onClick={() => notify('Account settings')}><div className="profile-avatar">AK</div><div className="profile-copy"><strong>Alex Kim</strong><span>Admin</span></div><MoreHorizontal size={17} /></button></div>
  </>

  return (
    <div className="dashboard-shell">
      {mobileOpen && <button aria-label="Close navigation overlay" className="mobile-scrim" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>{sidebar}</aside>
      <main className="main-content">
        <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={19} /></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div><div className="topbar-actions"><span className="environment-pill"><i />All systems operational</span><button className="icon-button help-button" aria-label="Help" onClick={() => notify('Help center opened')}><CircleHelp size={18} /></button><span className="topbar-divider" /><button className="command-button" onClick={() => document.getElementById('fleet-search')?.focus()}><Search size={14} /><span>Quick search</span><kbd><Command size={10} /> K</kbd></button></div></header>
        <div className="page-content">
          <section className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> FLEET INTELLIGENCE</div><h1>Good morning, Alex <span className="wave">✳</span></h1><p className="page-subtitle">Here&apos;s what&apos;s happening across your fleet today.</p></div><div className="heading-actions"><span className="updated-time"><span className="pulse-dot" />Updated just now</span><button className="outline-button" onClick={() => setApiModal(true)}><Settings2 size={15} /> Configure</button></div></section>

          <section className="stats-grid" aria-label="Fleet overview metrics">
            <article className="stat-card"><div className="stat-top"><span className="stat-label">Active vehicles</span><span className="stat-icon stat-icon-lime"><Truck size={16} /></span></div><div className="stat-value">48<span className="stat-unit">/ 50</span></div><div className="stat-bottom"><span className="trend-positive"><ArrowUpRight size={14} /> 8.2%</span><span className="stat-comparison">vs. last 24 hours</span><Sparkline color="#b7e46b" id="vehicles" /></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-label">Events ingested</span><span className="stat-icon stat-icon-purple"><Activity size={16} /></span></div><div className="stat-value">2.4<span className="stat-unit">M</span></div><div className="stat-bottom"><span className="trend-positive"><ArrowUpRight size={14} /> 12.6%</span><span className="stat-comparison">vs. last 24 hours</span><Sparkline color="#ad8bfa" id="events" /></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-label">Avg. engine temp</span><span className="stat-icon stat-icon-orange"><Gauge size={16} /></span></div><div className="stat-value">92.4<span className="stat-unit">°C</span></div><div className="stat-bottom"><span className="trend-neutral"><ArrowDownRight size={14} /> 1.3%</span><span className="stat-comparison">vs. last 24 hours</span><Sparkline color="#efa980" id="temperature" /></div></article>
            <article className="stat-card"><div className="stat-top"><span className="stat-label">Fleet health score</span><span className="stat-icon stat-icon-blue"><ShieldCheck size={16} /></span></div><div className="stat-value">94<span className="stat-unit">/ 100</span></div><div className="stat-bottom"><span className="trend-positive"><ArrowUpRight size={14} /> 2.4%</span><span className="stat-comparison">vs. last 24 hours</span><Sparkline color="#81b4e9" id="health" /></div></article>
          </section>

          <section className="middle-grid"><article className="panel throughput-panel"><div className="panel-heading"><div><div className="panel-title-row"><h2>Telemetry throughput</h2><span className="live-badge"><i /> LIVE</span></div><p className="panel-description">Incoming sensor readings across your fleet</p></div><div className="segmented-control" role="group" aria-label="Chart time range">{['1 hour', '24 hours', '7 days'].map((item) => <button key={item} className={range === item ? 'selected' : ''} onClick={() => setRange(item)}>{item}</button>)}</div></div><div className="chart-legend"><span><i className="legend-dot legend-lime" />Engine</span><span><i className="legend-dot legend-purple" />Battery</span><span><i className="legend-dot legend-orange" />Tires</span><span><i className="legend-dot legend-blue" />Speed</span><span className="chart-total">1,248 <small>events / min</small></span></div><TelemetryChart /><div className="chart-footer"><span>0:00</span><span>Data shown in events per minute (sampled)</span><span>24:00</span></div></article>
            <article className="panel health-panel"><div className="panel-heading"><div><h2>Fleet health</h2><p className="panel-description">Vehicle status overview</p></div><button className="icon-button" aria-label="More fleet health options" onClick={() => notify('Fleet health options')}><MoreHorizontal size={18} /></button></div><div className="health-donut-wrap"><div className="health-donut"><div className="donut-inner"><strong>48</strong><span>vehicles</span></div></div><div className="health-center-label"><strong>96%</strong><span>operational</span></div></div><div className="health-breakdown"><div><span><i className="health-green" />Healthy</span><strong>42 <small>84%</small></strong></div><div><span><i className="health-amber" />Needs attention</span><strong>4 <small>8%</small></strong></div><div><span><i className="health-gray" />Idle</span><strong>2 <small>4%</small></strong></div><div><span><i className="health-red" />Critical</span><strong>0 <small>0%</small></strong></div></div><button className="text-link" onClick={() => { setFilter('Warning'); setActiveNav('Live fleet') }}>View vehicles needing attention <span>→</span></button></article></section>

          <section className="panel fleet-panel"><div className="fleet-heading"><div><div className="panel-title-row"><h2>Live fleet</h2><span className="fleet-total">50 vehicles</span></div><p className="panel-description">Real-time telemetry from your connected vehicles</p></div><div className="fleet-controls"><label className="search-field"><Search size={15} /><input id="fleet-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search fleet..." aria-label="Search vehicles" /><kbd>⌘ K</kbd></label><label className="filter-select"><span className="sr-only">Filter fleet by status</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All vehicles</option><option>Healthy</option><option>Warning</option><option>Idle</option></select><ChevronDown size={14} /></label><button className="icon-button fleet-more" aria-label="More fleet options" onClick={() => notify('Fleet options')}><MoreHorizontal size={18} /></button></div></div><div className="table-wrap"><table><thead><tr><th>VEHICLE</th><th>STATUS</th><th>ENGINE TEMP</th><th>BATTERY</th><th>TIRE PRESSURE</th><th>SPEED</th><th>LOCATION</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visibleFleet.map((vehicle) => <tr key={vehicle.id}><td><div className="vehicle-cell"><span className="driver-avatar" style={{ backgroundColor: vehicle.color }}>{vehicle.initials}</span><span><strong>{vehicle.id}</strong><small>{vehicle.driver}</small></span></div></td><td><span className={`status-pill status-${vehicle.status.toLowerCase()}`}><i />{vehicle.status}</span></td><td><span className={vehicle.temp > 100 ? 'metric-alert' : ''}>{vehicle.temp.toFixed(1)}°C</span></td><td>{vehicle.battery.toFixed(1)} V</td><td>{vehicle.pressure.toFixed(1)} PSI</td><td>{vehicle.speed} <small className="cell-unit">km/h</small></td><td><span className="location-cell"><MapPin size={13} />{vehicle.location}</span></td><td><button className="row-more" aria-label={`More options for ${vehicle.id}`} onClick={() => notify(`${vehicle.id} details`)}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{visibleFleet.length === 0 && <div className="empty-state">No vehicles match your search.</div>}</div><div className="table-footer"><span>Showing <strong>{visibleFleet.length}</strong> of 50 vehicles</span><button onClick={() => { setFilter('All vehicles'); setQuery(''); setActiveNav('Live fleet') }}>View all vehicles <span>→</span></button></div></section>
          <footer className="page-footer"><span><span className="footer-indicator" />Telemetry ingestion <strong>operational</strong></span><span>Last sync 2 seconds ago <span className="footer-separator">·</span> API v1.0</span></footer>
        </div>
      </main>
      {notice && <div className="toast" role="status"><Check size={15} />{notice}</div>}
      {apiModal && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setApiModal(false) }}><section className="api-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="icon-button modal-close" aria-label="Close dialog" onClick={() => setApiModal(false)}><X size={18} /></button><div className="modal-icon"><Cpu size={20} /></div><h2 id="modal-title">Connect your telemetry API</h2><p>This dashboard is ready to connect to the ingestion service from your platform archive.</p><div className="endpoint-label">INGESTION ENDPOINT</div><code className="endpoint-code">POST /v1/telemetry</code><div className="endpoint-label">AUTHENTICATION</div><code className="endpoint-code">X-API-Key: your-api-key</code><div className="modal-note"><Wifi size={15} /> API integration is not configured in this preview.</div><button className="modal-primary" onClick={() => setApiModal(false)}>Got it</button></section></div>}
    </div>
  )
}
