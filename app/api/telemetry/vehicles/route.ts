import { proxyTelemetryApi } from '@/lib/telemetry-server'

export const runtime = 'nodejs'

function readInteger(value: string | null, fallback: number, maximum: number) {
  if (value === null) return fallback
  if (!/^\d+$/.test(value)) return null

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed <= maximum ? parsed : null
}

export async function GET(request: Request) {
  const incoming = new URL(request.url)
  const limit = readInteger(incoming.searchParams.get('limit'), 500, 500)
  const offset = readInteger(incoming.searchParams.get('offset'), 0, Number.MAX_SAFE_INTEGER)

  if (limit === null || limit < 1 || offset === null) {
    return Response.json(
      { error: 'limit must be between 1 and 500 and offset must be a non-negative integer.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return proxyTelemetryApi('/v1/vehicles', query)
}
