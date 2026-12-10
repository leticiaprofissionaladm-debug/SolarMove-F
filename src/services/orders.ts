import { apiRequest } from './api'

export type ShippingMethod = 'motoboy' | 'sedex'

export type ShippingOption = {
  id: ShippingMethod
  label: string
  price: number
  deliveryDays: string
  note: string
}

export type ShippingQuoteResponse = {
  originCep: string
  destinationCep: string
  totalWeightKg: number
  options: ShippingOption[]
}

export type CreateOrderData = {
  items: {
    productId: string
    quantity: number
    color?: string
    size?: string
    weightKg?: number
  }[]
  shippingMethod?: ShippingMethod
  shipping?: number
  shippingAddress?: {
    recipient?: string
    name?: string
    phone?: string
    cep?: string
    zipCode?: string
    address?: string
    street?: string
    number?: string
    complement?: string
    neighborhood?: string
    city?: string
    state?: string
    reference?: string
  }
  idempotencyKey?: string
}

export type ApiOrder = {
  id: string
  code: string
  userId: string
  status: string
  paymentStatus: string
  subtotal: number | string
  shipping: number | string
  shippingMethod?: ShippingMethod | null
  total: number | string
  customerName: string
  customerEmail: string
  customerPhone?: string | null
  shippingAddress?: Record<string, unknown> | null
  items: {
    id: string
    productId: string
    name: string
    price: number | string
    quantity: number
    color?: string | null
    size?: string | null
    product?: {
      name?: string
      images?: { url: string }[]
    }
  }[]
  createdAt: string
  updatedAt: string
  user?: {
    id: string
    name: string
    email: string
    phone?: string | null
  }
}

function generateIdempotencyKey(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `sm-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export async function quoteShipping(payload: {
  cep: string
  items?: { quantity?: number; weightKg?: number }[]
}) {
  return apiRequest(
    '/shipping/quote',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'customer',
  ) as Promise<ShippingQuoteResponse>
}

export async function createOrder(
  data: CreateOrderData,
  idempotencyKey?: string,
) {
  const { idempotencyKey: dataKey, ...payload } = data
  const resolvedKey =
    idempotencyKey?.trim() || dataKey?.trim() || generateIdempotencyKey()

  return apiRequest(
    '/orders',
    {
      method: 'POST',
      headers: {
        'Idempotency-Key': resolvedKey,
      },
      body: JSON.stringify(payload),
    },
    'customer',
  ) as Promise<ApiOrder>
}

export async function getMyOrders() {
  return apiRequest(
    '/orders/my',
    {},
    'customer',
  ) as Promise<ApiOrder[]>
}

export async function getAllOrders() {
  return apiRequest(
    '/orders',
    {},
    'admin',
  ) as Promise<ApiOrder[]>
}

export async function updateOrderStatus(
  id: string,
  status:
    | 'PENDING'
    | 'CONFIRMED'
    | 'PROCESSING'
    | 'SHIPPED'
    | 'DELIVERED'
    | 'CANCELLED',
) {
  return apiRequest(
    `/orders/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    'admin',
  ) as Promise<ApiOrder>
}

export async function updatePaymentStatus(
  id: string,
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED',
) {
  return apiRequest(
    `/orders/${id}/payment`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    'admin',
  ) as Promise<ApiOrder>
}

export async function deleteOrder(id: string) {
  return apiRequest(
    `/orders/${id}`,
    {
      method: 'DELETE',
    },
    'admin',
  )
}
export async function cancelMyOrder(id: string) {
  return apiRequest(
    `/orders/${id}/cancel`,
    {
      method: 'PATCH',
    },
    'customer',
  ) as Promise<ApiOrder>
}