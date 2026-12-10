const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
).replace(/\/+$/, '')

const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`

type AuthMode = 'admin' | 'customer' | 'auto' | 'none'

type ApiRequestOptions = RequestInit & {
  timeoutMs?: number
}

function normalizeErrorMessage(message: unknown): string {
  if (Array.isArray(message)) {
    return message.filter(Boolean).join(', ') || 'Não foi possível realizar a operação.'
  }
  if (typeof message === 'string' && message.trim()) {
    return message
  }
  return 'Não foi possível realizar a operação.'
}

export async function apiRequest(
  endpoint: string,
  options: ApiRequestOptions = {},
  authMode: AuthMode = 'auto',
) {
  const { timeoutMs = 12000, signal: externalSignal, ...fetchOptions } = options

  const adminToken = sessionStorage.getItem('sm-admin-token')
  const customerToken = sessionStorage.getItem('sm-customer-token')

  let token: string | null = null

  if (authMode === 'admin') {
    token = adminToken
  } else if (authMode === 'customer') {
    token = customerToken
  } else if (authMode === 'auto') {
    token = adminToken || customerToken
  }

  const headers = new Headers(fetchOptions.headers)

  if (fetchOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  } else {
    headers.delete('Authorization')
  }

  const normalizedEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`

  const controller = new AbortController()
  let timedOut = false

  const onExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const timeoutId = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetch(`${API_URL}${normalizedEndpoint}`, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(normalizeErrorMessage(data?.message))
    }

    return data
  } catch (error) {
    if (timedOut) {
      throw new Error(
        'O servidor demorou para responder. Aguarde um instante e tente novamente.',
      )
    }
    throw error
  } finally {
    window.clearTimeout(timeoutId)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort)
    }
  }
}