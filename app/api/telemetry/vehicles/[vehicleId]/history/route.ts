import { proxyTelemetryApi } from '@/lib/telemetry-server'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ vehicleId: string }> }

function readInteger(value: string | null, fallback: number, maximum: number) {
  if (value === null) return fallback
  if (!/^\d+$/.test(value)) return null

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed <= maximum ? parsed : null
}

export async function GET(request: Request, context: RouteContext) {
  const { vehicleId } = await context.params
  if (!/^[A-Z0-9-]{3,32}$/.test(vehicleId)) {
    return Response.json(
      { error: 'vehicleId must contain 3 to 32 uppercase letters, digits, or hyphens.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const incoming = new URL(request.url)
  const limit = readInteger(incoming.searchParams.get('limit'), 24, 500)
  const offset = readInteger(incoming.searchParams.get('offset'), 0, Number.MAX_SAFE_INTEGER)
  const since = incoming.searchParams.get('since')
  const until = incoming.searchParams.get('until')
  const sinceTime = since ? Date.parse(since) : null
  const untilTime = until ? Date.parse(until) : null

  if (
    limit === null ||
    limit < 1 ||
    offset === null ||
    (since !== null && sinceTime !== null && Number.isNaN(sinceTime)) ||
    (until !== null && untilTime !== null && Number.isNaN(untilTime)) ||
    (since !== null && sinceTime === null) ||
    (until !== null && untilTime === null) ||
    (sinceTime !== null && untilTime !== null && sinceTime > untilTime)
  ) {
    return Response.json(
      { error: 'Invalid history pagination or time range.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (since) query.set('since', since)
  if (until) query.set('until', until)

  return proxyTelemetryApi(`/v1/vehicles/${encodeURIComponent(vehicleId)}/history`, query)
}
