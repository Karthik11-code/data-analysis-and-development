'use client'

import { useMemo } from 'react'
import useSWR from 'swr'
import { Activity, ArrowUpRight, Gauge, MapPin, Radio, RefreshCw, ShieldCheck, Truck } from 'lucide-react'
import { formatTelemetryTime, telemetryFetcher, type FleetVehicle, type TelemetryPage } from '@/lib/telemetry'

export function FleetStats({ vehicles, total }: { vehicles: FleetVehicle[]; total: number }) {
  const moving = vehicles.filter((vehicle) => vehicle.speed > 0).length
  const warnings = vehicles.filter((vehicle) => vehicle.status === 'Warning').length
  const averageTemp = vehicles.length
    ? vehicles.reduce((sum, vehicle) => sum + vehicle.temp, 0) / vehicles.length
    : null
  const cards = [
    { label: 'Vehicles reporting', value: String(total), unit: 'latest readings', icon: Truck, tone: 'lime', note: `${vehicles.length} loaded` },
    { label: 'Currently moving', value: String(moving), unit: `of ${vehicles.length}`, icon: ArrowUpRight, tone: 'purple', note: 'Based on latest speed' },
    { label: 'Avg. engine temp', value: averageTemp === null ? '—' : averageTemp.toFixed(1), unit: '°C', icon: Gauge, tone: 'orange', note: 'Latest reading per vehicle' },
    { label: 'Needs attention', value: String(warnings), unit: 'vehicles', icon: ShieldCheck, tone: 'blue', note: 'Threshold-based status' },
  ]

  return (
    <section className="stats-grid" aria-label="Fleet overview metrics">
      {cards.map(({ label, value, unit, icon: Icon, tone, note }) => (
        <article className="stat-card" key={label}>
          <div className="stat-top"><span className="stat-label">{label}</span><span className={`stat-icon stat-icon-${tone}`}><Icon size={16} /></span></div>
          <div className="stat-value">{value}<span className="stat-unit">{unit}</span></div>
          <div className="stat-bottom"><span className="stat-comparison">{note}</span></div>
        </article>
      ))}
    </section>
  )
}

export function FleetHealthPanel({ vehicles, onViewWarnings }: { vehicles: FleetVehicle[]; onViewWarnings: () => void }) {
  const counts = useMemo(() => ({
    Healthy: vehicles.filter((vehicle) => vehicle.status === 'Healthy').length,
    Warning: vehicles.filter((vehicle) => vehicle.status === 'Warning').length,
    Idle: vehicles.filter((vehicle) => vehicle.status === 'Idle').length,
  }), [vehicles])
  const total = vehicles.length
  const healthyPercent = total ? Math.round((counts.Healthy / total) * 100) : 0
  const healthyEnd = total ? (counts.Healthy / total) * 100 : 0
  const warningEnd = total ? ((counts.Healthy + counts.Warning) / total) * 100 : 0
  const donutBackground = total
    ? `conic-gradient(#b7e46b 0% ${healthyEnd}%, #e8b66d ${healthyEnd}% ${warningEnd}%, #636960 ${warningEnd}% 100%)`
    : '#30332d'

  return (
    <article className="panel health-panel">
      <div className="panel-heading"><div><h2>Fleet health</h2><p className="panel-description">Calculated from latest sensor readings</p></div><ShieldCheck size={17} color="#9ba191" aria-hidden="true" /></div>
      <div className="health-donut-wrap">
        <div className="health-donut" style={{ background: donutBackground }}><div className="donut-inner"><strong>{total}</strong><span>vehicles</span></div></div>
        <div className="health-center-label"><strong>{healthyPercent}%</strong><span>healthy</span></div>
      </div>
      <div className="health-breakdown">
        <div><span><i className="health-green" />Healthy</span><strong>{counts.Healthy} <small>{total ? Math.round((counts.Healthy / total) * 100) : 0}%</small></strong></div>
        <div><span><i className="health-amber" />Warning</span><strong>{counts.Warning} <small>{total ? Math.round((counts.Warning / total) * 100) : 0}%</small></strong></div>
        <div><span><i className="health-gray" />Idle</span><strong>{counts.Idle} <small>{total ? Math.round((counts.Idle / total) * 100) : 0}%</small></strong></div>
      </div>
      <button className="text-link" onClick={onViewWarnings}>View vehicles needing attention <span>→</span></button>
    </article>
  )
}

export function VehicleHistoryPanel({ vehicleId }: { vehicleId?: string }) {
  const key = vehicleId ? `/api/telemetry/vehicles/${encodeURIComponent(vehicleId)}/history?limit=12` : null
  const { data, error, isLoading, mutate } = useSWR<TelemetryPage>(key, telemetryFetcher, {
    refreshInterval: (latestData) => (latestData ? 30000 : 0),
    shouldRetryOnError: false,
  })

  return (
    <article className="panel throughput-panel history-panel">
      <div className="panel-heading">
        <div>
          <div className="panel-title-row"><h2>Recent telemetry</h2><span className="live-badge"><i /> API</span></div>
          <p className="panel-description">{vehicleId ? `Latest readings for ${vehicleId}` : 'Select a vehicle to inspect its history'}</p>
        </div>
        <button className="icon-button" onClick={() => void mutate()} aria-label="Refresh vehicle history" disabled={!vehicleId || isLoading}><RefreshCw size={15} /></button>
      </div>
      <div className="history-list" aria-live="polite">
        {isLoading && <div className="empty-state">Loading recent telemetry…</div>}
        {error && <div className="empty-state history-error">{error.message}</div>}
        {!isLoading && !error && vehicleId && data?.items.length === 0 && <div className="empty-state">No readings are available for this vehicle yet.</div>}
        {!vehicleId && <div className="empty-state">Select a vehicle from the fleet table to view its history.</div>}
        {data?.items.map((reading) => (
          <div className="history-row" key={reading.id}>
            <div className="history-time"><Activity size={13} /><span>{formatTelemetryTime(reading.timestamp)}</span></div>
            <div className="history-metrics">
              <span><strong>{reading.engine_temp_c.toFixed(1)}°</strong><small>engine</small></span>
              <span><strong>{reading.battery_voltage.toFixed(1)} V</strong><small>battery</small></span>
              <span><strong>{reading.tire_pressure_psi.toFixed(1)} PSI</strong><small>tires</small></span>
              <span><strong>{reading.speed_kph.toFixed(0)} km/h</strong><small>speed</small></span>
            </div>
          </div>
        ))}
      </div>
      <div className="chart-footer"><span>{data?.items.length ?? 0} readings</span><span>Newest first · refreshes every 30 seconds</span></div>
    </article>
  )
}

export function FleetTable({
  vehicles,
  total,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  selectedVehicleId,
  onSelectVehicle,
  loading,
  error,
  onRefresh,
}: {
  vehicles: FleetVehicle[]
  total: number
  query: string
  onQueryChange: (value: string) => void
  filter: string
  onFilterChange: (value: string) => void
  selectedVehicleId?: string
  onSelectVehicle: (vehicleId: string) => void
  loading: boolean
  error?: Error
  onRefresh: () => void
}) {
  const visibleVehicles = useMemo(() => vehicles.filter((vehicle) => {
    const matchesQuery = `${vehicle.id} ${vehicle.latitude} ${vehicle.longitude}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (filter === 'All vehicles' || vehicle.status === filter)
  }), [vehicles, query, filter])

  return (
    <section className="panel fleet-panel">
      <div className="fleet-heading">
        <div><div className="panel-title-row"><h2>Live fleet</h2><span className="fleet-total">{total} vehicles</span></div><p className="panel-description">Latest database-backed reading for each vehicle</p></div>
        <div className="fleet-controls">
          <label className="search-field"><MapPin size={14} /><input id="fleet-search" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search VIN or location..." aria-label="Search fleet by vehicle or location" /></label>
          <label className="filter-select"><span className="sr-only">Filter fleet by status</span><select value={filter} onChange={(event) => onFilterChange(event.target.value)}><option>All vehicles</option><option>Healthy</option><option>Warning</option><option>Idle</option></select><span aria-hidden="true">⌄</span></label>
          <button className="icon-button fleet-more" onClick={onRefresh} aria-label="Refresh fleet readings"><RefreshCw size={15} /></button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>VEHICLE</th><th>STATUS</th><th>ENGINE TEMP</th><th>BATTERY</th><th>TIRE PRESSURE</th><th>SPEED</th><th>LOCATION</th><th><span className="sr-only">History</span></th></tr></thead>
          <tbody>
            {visibleVehicles.map((vehicle) => (
              <tr key={vehicle.id} className={selectedVehicleId === vehicle.id ? 'selected-vehicle' : ''}>
                <td><div className="vehicle-cell"><span className="driver-avatar" style={{ backgroundColor: vehicle.color }}>{vehicle.id.slice(-2)}</span><span><strong>{vehicle.id}</strong><small>Last: {formatTelemetryTime(vehicle.timestamp)}</small></span></div></td>
                <td><span className={`status-pill status-${vehicle.status.toLowerCase()}`}><i />{vehicle.status}</span></td>
                <td><span className={vehicle.temp >= 105 ? 'metric-alert' : ''}>{vehicle.temp.toFixed(1)}°C</span></td>
                <td>{vehicle.battery.toFixed(1)} V</td>
                <td>{vehicle.pressure.toFixed(1)} PSI</td>
                <td>{vehicle.speed.toFixed(0)} <small className="cell-unit">km/h</small></td>
                <td><span className="location-cell"><MapPin size={13} />{vehicle.latitude.toFixed(3)}, {vehicle.longitude.toFixed(3)}</span></td>
                <td><button className="row-more" aria-label={`View telemetry history for ${vehicle.id}`} onClick={() => onSelectVehicle(vehicle.id)}><Radio size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibleVehicles.length === 0 && <div className="empty-state">{loading ? 'Loading live fleet readings…' : error ? 'Fleet readings are unavailable.' : vehicles.length ? 'No vehicles match your search.' : 'No telemetry readings are available yet.'}</div>}
      </div>
      <div className="table-footer"><span>Showing <strong>{visibleVehicles.length}</strong> of {total} vehicles</span><span>Choose a row&apos;s history icon to inspect readings</span></div>
    </section>
  )
}
