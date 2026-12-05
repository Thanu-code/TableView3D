export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type ErrorBody = {
  error?: string
  errors?: string[] | Record<string, string[]>
  title?: string
}

function extractMessage(data: ErrorBody | null, status: number): string {
  if (!data) return `Request failed (${status})`
  if (typeof data.error === 'string') return data.error
  if (Array.isArray(data.errors)) return data.errors.join(' ')
  if (data.errors) return Object.values(data.errors).flat().join(' ')
  return data.title ?? `Request failed (${status})`
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null) as ErrorBody | T | null
  if (!response.ok) throw new ApiError(response.status, extractMessage(data as ErrorBody | null, response.status))
  return data as T
}
