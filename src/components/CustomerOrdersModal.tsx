import React, { useEffect, useRef, useState } from 'react'
import { brl, useStore } from '../store-helpers'
import type { OrderStatus } from '../store'

const customerOrderStatusLabels: Record<OrderStatus, string> = {
  aguardando_confirmacao: 'Aguardando confirmação',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_preparacao: 'Em preparação',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

type OrdersTab = 'active' | 'cancelled'

function cleanColorName(color: string): string {
  return color.split(/[;:#]/)[0].trim()
}

interface CustomerOrdersModalProps {
  open: boolean
  onClose: () => void
}

export default function CustomerOrdersModal({
  open,
  onClose,
}: CustomerOrdersModalProps) {
  const { orders, cancelOrder, addReview, currentCustomer } = useStore()

  const [activeTab, setActiveTab] = useState<OrdersTab>('active')
  const [commentingKey, setCommentingKey] = useState<string | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [commentText, setCommentText] = useState<string>('')
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null)
  const [ordersFeedback, setOrdersFeedback] = useState<string | null>(null)
  const [ordersError, setOrdersError] = useState<string | null>(null)

  const closeBtnRef = useRef<HTMLButtonElement>(null)

  const resetCommentForm = () => {
    setCommentingKey(null)
    setCommentText('')
    setRating(5)
  }

  const clearMessages = () => {
    setOrdersFeedback(null)
    setOrdersError(null)
  }

  const handleClose = () => {
    resetCommentForm()
    clearMessages()
    setActiveTab('active')
    onClose()
  }

  useEffect(() => {
    if (!open || !currentCustomer) return

    const previousFocus = document.activeElement as HTMLElement | null
    closeBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        resetCommentForm()
        clearMessages()
        setActiveTab('active')
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [open, currentCustomer, onClose])

  if (!open || !currentCustomer) return null

  const sortedOrders = [...orders].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  const activeOrders = sortedOrders.filter(o => o.status !== 'cancelado')
  const cancelledOrders = sortedOrders.filter(o => o.status === 'cancelado')
  const visibleOrders = activeTab === 'active' ? activeOrders : cancelledOrders

  const handleToggleComment = (itemKey: string) => {
    clearMessages()
    if (commentingKey === itemKey) {
      resetCommentForm()
      return
    }
    setCommentingKey(itemKey)
    setCommentText('')
    setRating(5)
  }

  const handleSubmitReview = (
    event: React.FormEvent<HTMLFormElement>,
    productId: string,
  ) => {
    event.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed) return

    addReview(productId, {
      name: currentCustomer.name || 'Cliente',
      rating,
      text: trimmed,
      date: new Date().toLocaleDateString('pt-BR'),
    })

    resetCommentForm()
    setOrdersError(null)
    setOrdersFeedback('Comentário adicionado ao produto!')
  }

  const handleCancelOrder = async (orderId: string, orderCode?: string) => {
    const label = orderCode || orderId
    const confirmed = window.confirm(
      `Deseja realmente cancelar o pedido ${label}?`,
    )
    if (!confirmed) return

    clearMessages()
    setCancellingOrderId(orderId)

    try {
      const cancelled = await cancelOrder(orderId)

      if (cancelled) {
        if (commentingKey?.startsWith(`${orderId}-`)) {
          setCommentingKey(null)
        }
        setOrdersFeedback(`Pedido ${label} cancelado.`)
        setActiveTab('cancelled')
      } else {
        setOrdersError(
          `Não foi possível cancelar o pedido ${label}. Verifique suas permissões ou tente novamente.`,
        )
      }
    } catch (error) {
      setOrdersError(
        error instanceof Error
          ? error.message
          : `Não foi possível cancelar o pedido ${label}.`,
      )
    } finally {
      setCancellingOrderId(null)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 999,
      }}
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-orders-modal-title"
        style={{
          background: '#fff',
          color: '#18181b',
          width: '100%',
          maxWidth: 640,
          maxHeight: '85vh',
          overflowY: 'auto',
          borderRadius: 12,
          padding: 24,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 14,
            borderBottom: '1px solid #e4e4e7',
            paddingBottom: 12,
          }}
        >
          <div>
            <h3 id="customer-orders-modal-title" style={{ margin: 0 }}>
              Meus pedidos
            </h3>
            <small style={{ color: '#52525b' }}>{currentCustomer.name}</small>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="ghost"
            onClick={handleClose}
          >
            Fechar
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar pedidos"
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'active'}
            className={activeTab === 'active' ? 'solar-button' : 'ghost'}
            onClick={() => {
              clearMessages()
              setActiveTab('active')
            }}
            style={{ padding: '6px 12px', fontSize: 13 }}
          >
            Ativos ({activeOrders.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'cancelled'}
            className={activeTab === 'cancelled' ? 'solar-button' : 'ghost'}
            onClick={() => {
              clearMessages()
              setActiveTab('cancelled')
            }}
            style={{ padding: '6px 12px', fontSize: 13 }}
          >
            Cancelados ({cancelledOrders.length})
          </button>
        </div>

        {ordersError && (
          <p
            role="alert"
            aria-live="polite"
            style={{
              margin: '0 0 14px',
              padding: '10px 12px',
              borderRadius: 8,
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {ordersError}
          </p>
        )}

        {ordersFeedback && (
          <p
            aria-live="polite"
            style={{
              margin: '0 0 14px',
              padding: '10px 12px',
              borderRadius: 8,
              background: '#faf7f5',
              border: '1px solid #dfd3c8',
              color: '#3b5e4d',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {ordersFeedback}
          </p>
        )}

        {visibleOrders.length === 0 ? (
          <p style={{ color: '#52525b', margin: '16px 0' }}>
            {activeTab === 'active'
              ? 'Você não possui pedidos ativos no momento.'
              : 'Você não possui pedidos cancelados.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {visibleOrders.map(order => {
              const isDelivered = order.status === 'entregue'
              const canCancel =
                order.status === 'aguardando_confirmacao' ||
                order.status === 'aguardando_pagamento'
              const isCancelling = cancellingOrderId === order.id
              const orderLabel = order.code || order.id

              return (
                <article
                  key={order.id}
                  style={{
                    border: '1px solid #e4e4e7',
                    borderRadius: 10,
                    padding: 14,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <strong>{orderLabel}</strong>
                    <span>
                      {customerOrderStatusLabels[order.status] ?? order.status}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      color: '#52525b',
                      marginBottom: 10,
                    }}
                  >
                    {new Date(order.createdAt).toLocaleString('pt-BR')} ·{' '}
                    <strong>{brl(order.total)}</strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      fontSize: 14,
                    }}
                  >
                    {order.items.map((item, idx) => {
                      const itemKey = `${order.id}-${item.productId}-${idx}`
                      const isCommenting = commentingKey === itemKey
                      const cleanColor = cleanColorName(item.color)

                      return (
                        <div
                          key={itemKey}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <span>
                              {item.qty}x {item.productName}
                              {(cleanColor || item.size) && (
                                <>
                                  {' ('}
                                  {[cleanColor, item.size]
                                    .filter(Boolean)
                                    .join(', ')}
                                  {')'}
                                </>
                              )}
                            </span>

                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                              }}
                            >
                              {isDelivered && (
                                <button
                                  type="button"
                                  className="link"
                                  onClick={() => handleToggleComment(itemKey)}
                                  style={{ fontSize: 13 }}
                                >
                                  {isCommenting ? 'Fechar' : 'Comentar'}
                                </button>
                              )}
                              <span>{brl(item.price * item.qty)}</span>
                            </div>
                          </div>

                          {isDelivered && isCommenting && (
                            <form
                              onSubmit={e =>
                                handleSubmitReview(e, item.productId)
                              }
                              style={{
                                marginTop: 4,
                                padding: 12,
                                borderRadius: 8,
                                background: '#faf7f5',
                                border: '1px solid #dfd3c8',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                              }}
                            >
                              <label
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 4,
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  color: '#3b5e4d',
                                }}
                              >
                                Avaliação
                                <select
                                  value={rating}
                                  onChange={e =>
                                    setRating(Number(e.target.value))
                                  }
                                  style={{
                                    padding: '6px 8px',
                                    borderRadius: 6,
                                    border: '1px solid #c8b8ab',
                                    background: '#fff',
                                    color: '#18181b',
                                  }}
                                >
                                  <option value={5}>5 estrelas</option>
                                  <option value={4}>4 estrelas</option>
                                  <option value={3}>3 estrelas</option>
                                  <option value={2}>2 estrelas</option>
                                  <option value={1}>1 estrela</option>
                                </select>
                              </label>

                              <label
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 4,
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  color: '#3b5e4d',
                                }}
                              >
                                Comentário
                                <textarea
                                  rows={2}
                                  value={commentText}
                                  onChange={e => setCommentText(e.target.value)}
                                  placeholder="Escreva seu comentário sobre este produto..."
                                  required
                                  style={{
                                    padding: '6px 8px',
                                    borderRadius: 6,
                                    border: '1px solid #c8b8ab',
                                    background: '#fff',
                                    color: '#18181b',
                                    resize: 'vertical',
                                  }}
                                />
                              </label>

                              <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                  type="submit"
                                  className="solar-button"
                                  style={{
                                    padding: '6px 12px',
                                    fontSize: 12.5,
                                  }}
                                >
                                  Enviar comentário
                                </button>

                                <button
                                  type="button"
                                  className="ghost"
                                  onClick={() => handleToggleComment(itemKey)}
                                  style={{
                                    padding: '6px 12px',
                                    fontSize: 12.5,
                                  }}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: '1px solid #f4f4f5',
                    }}
                  >
                    <div style={{ fontSize: 14 }}>
                      <span style={{ color: '#52525b' }}>Total da compra: </span>
                      <strong>{brl(order.total)}</strong>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        className="link"
                        disabled={isCancelling}
                        aria-label={`Cancelar pedido ${orderLabel}`}
                        onClick={() => handleCancelOrder(order.id, order.code)}
                        style={{
                          color: '#c86d51',
                          fontWeight: 600,
                          fontSize: 13,
                        }}
                      >
                        {isCancelling ? 'Cancelando...' : 'Cancelar pedido'}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}