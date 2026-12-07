import { apiRequest } from './api'
import type { Product, Review } from '../store'

const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
).replace(/\/+$/, '')

const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`

export type ProductPayload = {
  name: string
  slug: string
  description: string
  price: number
  categoryId: string
  active: boolean
  featured: boolean
  images: { url: string }[]
  colors: { name: string; hex: string }[]
  inventories: {
    color: string
    size: string
    quantity: number
  }[]
}

export type CreateProductReviewPayload = {
  name: string
  rating: number
  text: string
  imageUrl?: string
  date?: string
}

type UploadResponse = {
  message: string
  url: string
}

export async function uploadProductImage(
  file: File,
): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const token = sessionStorage.getItem('sm-admin-token')

  const response = await fetch(`${API_URL}/products/upload`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.message || 'Não foi possível enviar a imagem.',
    )
  }

  return (data as UploadResponse).url
}

export async function uploadReviewImage(
  file: File,
): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const token =
    sessionStorage.getItem('sm-customer-token') ||
    sessionStorage.getItem('sm-admin-token')

  const response = await fetch(`${API_URL}/products/reviews/upload`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.message || 'Não foi possível enviar a foto do comentário.',
    )
  }

  return (data as UploadResponse).url
}

export async function getProducts(): Promise<Product[]> {
  const fetchWithTimeout = async (ms: number): Promise<Product[]> => {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), ms)

    try {
      const data = (await apiRequest('/products', {
        signal: controller.signal,
      })) as Product[] | null

      return Array.isArray(data) ? data : []
    } finally {
      window.clearTimeout(timeoutId)
    }
  }

  try {
    return await fetchWithTimeout(25000)
  } catch {
    try {
      return await fetchWithTimeout(25000)
    } catch {
      return []
    }
  }
}

export async function createProduct(payload: ProductPayload) {
  return apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function updateProduct(
  id: string,
  payload: Partial<ProductPayload>,
) {
  return apiRequest(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteProduct(id: string) {
  return apiRequest(`/products/${id}`, {
    method: 'DELETE',
  })
}

export async function createProductReview(
  productId: string,
  payload: CreateProductReviewPayload,
): Promise<{ message: string; review: Review }> {
  return apiRequest(`/products/${productId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function deleteProductReview(
  productId: string,
  reviewId: string,
) {
  return apiRequest(`/products/${productId}/reviews/${reviewId}`, {
    method: 'DELETE',
  })
}