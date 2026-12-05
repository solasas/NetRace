import { postJson } from './analyzeService'

export async function compareUrls(urls) {
  const body = await postJson('/api/compare', { urls }, 'Comparison failed')
  return body.results
}
