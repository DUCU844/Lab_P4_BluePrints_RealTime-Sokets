// Small REST client for the Blueprints CRUD API described in the lab guide.
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function handle(res) {
  if (!res.ok) {
    let detail = ''
    try { detail = await res.text() } catch { /* ignore */ }
    throw new ApiError(`HTTP ${res.status}${detail ? ` - ${detail}` : ''}`, res.status)
  }
  if (res.status === 204) return null
  return res.json()
}

export function listBlueprints(baseUrl, author) {
  return fetch(`${baseUrl}/api/blueprints?author=${encodeURIComponent(author)}`).then(handle)
}

export function getBlueprint(baseUrl, author, name) {
  return fetch(`${baseUrl}/api/blueprints/${encodeURIComponent(author)}/${encodeURIComponent(name)}`).then(handle)
}

export function createBlueprint(baseUrl, blueprint) {
  return fetch(`${baseUrl}/api/blueprints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(blueprint),
  }).then(handle)
}

export function updateBlueprint(baseUrl, author, name, blueprint) {
  return fetch(`${baseUrl}/api/blueprints/${encodeURIComponent(author)}/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(blueprint),
  }).then(handle)
}

export function deleteBlueprint(baseUrl, author, name) {
  return fetch(`${baseUrl}/api/blueprints/${encodeURIComponent(author)}/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  }).then(handle)
}

// Basic payload validation (lab security minimum: validate before sending).
export function validateAuthorName(author, name) {
  if (!author || !author.trim()) return 'Author is required'
  if (!name || !name.trim()) return 'Blueprint name is required'
  return null
}

export function validatePoint(point) {
  if (!point || typeof point.x !== 'number' || typeof point.y !== 'number') {
    return 'Invalid point payload'
  }
  return null
}

export function totalPoints(blueprints) {
  return blueprints.reduce((sum, bp) => sum + (bp.points?.length ?? bp.pointCount ?? bp.totalPoints ?? 0), 0)
}
