export class AnalysisError extends Error {
  constructor(message, errorCode, status = null) {
    super(message)
    this.name = 'AnalysisError'
    this.errorCode = errorCode
    this.status = status
  }
}

// POSTs JSON and returns the parsed body, or throws AnalysisError carrying
// the backend's {error, message} and the HTTP status. A missing or non-JSON
// body (backend down, proxy error page) becomes an AnalysisError with no code.
export async function postJson(path, payload, fallbackMessage) {
  let response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new AnalysisError('The request never reached the Netrace server.', null, null)
  }

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok || body == null) {
    if (body == null) {
      throw new AnalysisError(`The server answered ${response.status} with no readable body.`, null, response.status)
    }
    throw new AnalysisError(body.message || fallbackMessage, body.error, response.status)
  }

  return body
}

export async function analyzeUrl(url) {
  return postJson('/api/analyze', { url }, 'Analysis failed')
}
