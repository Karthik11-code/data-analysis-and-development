const noStoreHeaders = { 'Cache-Control': 'no-store, max-age=0' }

export async function proxyTelemetryApi(
  path: string,
  query?: URLSearchParams,
): Promise<Response> {
  const baseValue = process.env.TELEMETRY_API_URL?.trim()
  const apiKey = process.env.TELEMETRY_API_KEY?.trim()

  if (!baseValue || !apiKey) {
    return Response.json(
      {
        error:
          'Telemetry API is not configured. Set TELEMETRY_API_URL and TELEMETRY_API_KEY in project environment variables.',
      },
      { status: 503, headers: noStoreHeaders },
    )
  }

  let endpoint: URL
  try {
    const base = new URL(baseValue)
    const isLocalDevelopment =
      process.env.NODE_ENV !== 'production' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) &&
      base.protocol === 'http:'

    if (
      (base.protocol !== 'https:' && !isLocalDevelopment) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash
    ) {
      throw new Error('Invalid telemetry API base URL')
    }

    const basePath = `${base.origin}${base.pathname.replace(/\/+$/, '')}/`
    endpoint = new URL(path.replace(/^\/+/, ''), basePath)
  } catch {
    return Response.json(
      { error: 'TELEMETRY_API_URL must be a valid HTTPS URL.' },
      { status: 503, headers: noStoreHeaders },
    )
  }

  query?.forEach((value, key) => endpoint.searchParams.set(key, value))

  try {
    const upstream = await fetch(endpoint, {
      headers: { Accept: 'application/json', 'X-API-Key': apiKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })

    if (!upstream.ok) {
      const message =
        upstream.status === 401
          ? 'Telemetry API authentication failed. Verify TELEMETRY_API_KEY.'
          : `Telemetry API returned an error (${upstream.status}).`
      return Response.json(
        { error: message },
        { status: upstream.status === 401 ? 502 : upstream.status, headers: noStoreHeaders },
      )
    }

    return Response.json(await upstream.json(), { headers: noStoreHeaders })
  } catch {
    return Response.json(
      { error: 'Unable to reach the telemetry API. Check its URL and availability.' },
      { status: 502, headers: noStoreHeaders },
    )
  }
}
