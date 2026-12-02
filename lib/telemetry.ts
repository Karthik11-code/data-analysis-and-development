export type TelemetryReading = {
  id: number
  vehicle_id: string
  timestamp: string
  engine_temp_c: number
  battery_voltage: number
  tire_pressure_psi: number
  speed_kph: number
  latitude: number
  longitude: number
}

export type TelemetryPage = {
  items: TelemetryReading[]
  total: number
  limit: number
  offset: number
}

export type VehicleStatus = 'Healthy' | 'Warning' | 'Idle'

export type FleetVehicle = {
  id: string
  status: VehicleStatus
  speed: number
  temp: number
  battery: number
  pressure: number
  latitude: number
  longitude: number
  timestamp: string
  color: string
}

const avatarColors = ['#c5a0ff', '#f3a58f', '#8eb8a6', '#f2cb7a', '#87a9e5', '#dd9fc5']

export function toFleetVehicle(reading: TelemetryReading, index: number): FleetVehicle {
  const hasWarning =
    reading.engine_temp_c >= 105 ||
    reading.battery_voltage < 12.2 ||
    reading.tire_pressure_psi < 28 ||
    reading.tire_pressure_psi > 36

  return {
    id: reading.vehicle_id,
    status: hasWarning ? 'Warning' : reading.speed_kph === 0 ? 'Idle' : 'Healthy',
    speed: reading.speed_kph,
    temp: reading.engine_temp_c,
    battery: reading.battery_voltage,
    pressure: reading.tire_pressure_psi,
    latitude: reading.latitude,
    longitude: reading.longitude,
    timestamp: reading.timestamp,
    color: avatarColors[index % avatarColors.length],
  }
}

export async function telemetryFetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = (await response.json().catch(() => null)) as { error?: string } | null

  if (!response.ok) {
    throw new Error(payload?.error || `Telemetry request failed (${response.status}).`)
  }

  return payload as T
}

export function formatTelemetryTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown time'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(date)
}
