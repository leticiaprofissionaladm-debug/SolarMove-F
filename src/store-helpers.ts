import { createContext, useContext } from 'react'
import type { Ctx, Product } from './store'

export const StoreCtx = createContext<Ctx>(null as unknown as Ctx)

export const stockKey = (color: string, size: string) => `${color}::${size}`

export const brl = (n: number) =>
  n.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

export const avg = (p: Product) =>
  p.reviews.length
    ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length
    : 0

export const useStore = () => useContext(StoreCtx)