// Maps the backend's coarse error code (and, where the code alone is
// ambiguous, a pattern in its own message) to a short, user-facing
// headline. The backend's original message is always shown alongside
// the headline as supporting detail - never replaced or hidden.
const RULES = [
  { errorCode: 'VALIDATION_FAILED', headline: 'Invalid request' },
  { errorCode: 'INVALID_URL', headline: 'Invalid URL' },
  { errorCode: 'BLOCKED_TARGET', headline: 'Private or reserved address' },
  { errorCode: 'DNS_FAILURE', headline: 'DNS resolution failed' },
  { errorCode: 'CONNECTION_FAILURE', match: /refused/i, headline: 'Connection refused' },
  { errorCode: 'CONNECTION_FAILURE', match: /TLS handshake/i, headline: 'TLS handshake failed' },
  { errorCode: 'CONNECTION_FAILURE', headline: 'Connection failed' },
  { errorCode: 'TIMEOUT', match: /^Connection to/i, headline: 'Connection timed out' },
  { errorCode: 'TIMEOUT', match: /^TLS handshake/i, headline: 'TLS handshake timed out' },
  { errorCode: 'TIMEOUT', match: /^Request to/i, headline: 'Request timed out' },
  { errorCode: 'TIMEOUT', headline: 'Timed out' },
  { errorCode: 'INVALID_RESPONSE', headline: 'Invalid response from server' },
  { errorCode: 'ANALYSIS_FAILED', headline: 'Something went wrong' },
]

export function friendlyHeadline(errorCode, message) {
  if (!errorCode) {
    return 'Could not reach the server'
  }
  const rule = RULES.find(
    (candidate) =>
      candidate.errorCode === errorCode && (!candidate.match || candidate.match.test(message ?? '')),
  )
  return rule ? rule.headline : 'Something went wrong'
}

// One-line explanation shown under the backend's message.
const HINTS = {
  BLOCKED_TARGET: 'Netrace traces public hosts only, so it can’t be pointed back at its own network.',
  DNS_FAILURE: 'The hostname didn’t resolve to any address, so nothing was connected.',
  CONNECTION_FAILURE: 'The host resolved, but a connection to it couldn’t be completed.',
  TIMEOUT: 'Netrace waits 5 s to connect and 10 s for the request before giving up.',
  INVALID_URL: 'Only http and https URLs on their standard port (80 or 443) can be traced.',
  INVALID_RESPONSE: 'The host answered, but not with a usable HTTP response.',
  VALIDATION_FAILED: 'The request didn’t pass the server’s checks.',
  ANALYSIS_FAILED: 'Something unexpected happened on the server. Trying again may work.',
}

export function errorHint(errorCode) {
  if (!errorCode) return 'The Netrace server didn’t answer. Check that the backend is running.'
  return HINTS[errorCode] ?? null
}

// HTTP status the backend uses for each code (compare rows carry only the code).
const CODE_STATUS = {
  VALIDATION_FAILED: 400,
  INVALID_URL: 400,
  BLOCKED_TARGET: 400,
  DNS_FAILURE: 502,
  CONNECTION_FAILURE: 502,
  INVALID_RESPONSE: 502,
  TIMEOUT: 504,
  ANALYSIS_FAILED: 500,
}

export function statusForCode(errorCode) {
  return CODE_STATUS[errorCode] ?? null
}
