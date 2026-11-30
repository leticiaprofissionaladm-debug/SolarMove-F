import { apiRequest } from './api' // ajuste o caminho para onde está o apiRequest

export type FinanceType = 'entrada' | 'saida'

export type FinanceCategory =
  | 'venda'
  | 'mercadoria'
  | 'embalagem'
  | 'frete'
  | 'outros'

export interface FinancialEntry {
  id: string
  type: FinanceType
  category: FinanceCategory
  description: string
  amount: number
  date: string
}

export interface CreateFinancialEntryInput {
  type: FinanceType
  category: FinanceCategory
  description: string
  amount: number
  date: string
}

export async function getFinancialEntries(): Promise<FinancialEntry[]> {
  return apiRequest('/finance/entries', { method: 'GET' }, 'admin')
}

export async function createFinancialEntry(
  payload: CreateFinancialEntryInput,
): Promise<FinancialEntry> {
  return apiRequest(
    '/finance/entries',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    'admin',
  )
}

export async function deleteFinancialEntry(id: string): Promise<void> {
  return apiRequest(`/finance/entries/${id}`, { method: 'DELETE' }, 'admin')
}