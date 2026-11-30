import { apiRequest } from './api'

export type Category = {
  id: string
  name: string
  slug: string
  active: boolean
}

export async function getCategories(): Promise<Category[]> {
  return apiRequest('/categories')
}

export async function createCategory(name: string): Promise<Category> {
  return apiRequest('/categories', {
    method: 'POST',
    body: JSON.stringify({ name: name.trim() }),
  })
}

export async function deleteCategory(id: string): Promise<void> {
  return apiRequest(`/categories/${id}`, {
    method: 'DELETE',
  })
}