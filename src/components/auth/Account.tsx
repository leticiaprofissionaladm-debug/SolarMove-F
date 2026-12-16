import React, { useState } from 'react'
import { type OrderStatus } from '../../store'
import { useStore, brl } from '../../store-helpers'
import './Auth.css'

type AccountProps = {
  name: string
  email: string
  phone: string
  onLogout?: () => void
  onBack?: () => void
}

const statusLabels: Record<OrderStatus, string> = {
  aguardando_confirmacao: 'Aguardando confirmação',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pagamento confirmado',
  em_preparacao: 'Em preparação',
  enviado: 'A caminho',
  entregue: 'Entregue em casa',
  cancelado: 'Cancelado',
}

const trackingSteps: { key: OrderStatus; label: string }[] = [
  { key: 'pago', label: 'Confirmado' },
  { key: 'em_preparacao', label: 'Em preparação' },
  { key: 'enviado', label: 'A caminho' },
  { key: 'entregue', label: 'Entregue' },
]

function cleanColorName(color: string): string {
  return color.split(/[;:#]/)[0].trim()
}

export default function Account({
  name,
  email,
  phone,
  onLogout,
  onBack,
}: AccountProps) {
  const { orders, removeOrder, addReview } = useStore()

  const [commentingKey, setCommentingKey] = useState<string | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [commentText, setCommentText] = useState<string>('')
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null)
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null)

  const handleToggleComment = (_itemKey: string,) => {
    setStatusFeedback(null)
    if (commentingKey === _itemKey) {
      setCommentingKey(null)
      setCommentText('')
      setRating(5)
      return
    }
    setCommentingKey(_itemKey)
    setCommentText('')
    setRating(5)
  }

  const handleReviewSubmit = (
    event: React.FormEvent<HTMLFormElement>,
    productId: string,
    _itemKey: string,
  ) => {
    event.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed) return

    addReview(productId, {
      name: name || 'Cliente',
      rating,
      text: trimmed,
      date: new Date().toLocaleDateString('pt-BR'),
    })

    setCommentText('')
    setRating(5)
    setCommentingKey(null)
    setStatusFeedback('Comentário salvo no produto!')
  }

  const handleDeleteOrder = async (orderId: string, orderCode?: string) => {
    const label = orderCode || orderId
    const confirmed = window.confirm(
      `Deseja realmente excluir o pedido ${label}?`,
    )
    if (!confirmed) return

    setStatusFeedback(null)
    setDeletingOrderId(orderId)

    const ok = await removeOrder(orderId)

    setDeletingOrderId(null)

    if (ok) {
      if (commentingKey?.startsWith(`${orderId}-`)) {
        setCommentingKey(null)
      }
      setStatusFeedback(`Pedido ${label} excluído.`)
    }
  }

  return (
    <main className="account-page">
      <header className="account-header">
        <a href="/" className="account-logo">
          <img src="/logo.webp" alt="Solar Move" />
        </a>

        <div>
          <button
            type="button"
            className="account-header-button"
            onClick={onBack}
          >
            Voltar à loja
          </button>
          <button
            type="button"
            className="account-header-button logout"
            onClick={onLogout}
          >
            Sair da conta
          </button>
        </div>
      </header>

      <section className="account-welcome">
        <span className="auth-eyebrow">ÁREA DO CLIENTE</span>
        <h1>Olá, {name.split(' ')[0]}!</h1>
        <p>Bem-vinda ao seu espaço exclusivo Solar Move.</p>
      </section>

      <div className="account-content">
        <section className="account-card">
          <div className="account-card-heading">
            <div>
              <span className="auth-eyebrow">SEUS DADOS</span>
              <h2>Meu perfil</h2>
            </div>
            <span className="account-profile-icon">SM</span>
          </div>

          <div className="account-info">
            <div>
              <span>Nome completo</span>
              <strong>{name}</strong>
            </div>

            <div>
              <span>E-mail</span>
              <strong>{email}</strong>
            </div>

            <div>
              <span>Telefone</span>
              <strong>{phone || 'Não informado'}</strong>
            </div>
          </div>

          <p className="account-note">
            A edição dos dados estará disponível após a integração
            com o backend.
          </p>
        </section>

        <section className="account-card">
          <div className="account-card-heading">
            <div>
              <span className="auth-eyebrow">ACOMPANHE SUAS COMPRAS</span>
              <h2>Meus pedidos</h2>
            </div>
            <span className="account-order-count">
              {orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}
            </span>
          </div>

          {statusFeedback && (
            <p
              role="status"
              style={{
                margin: '0 0 12px',
                padding: '10px 12px',
                borderRadius: 8,
                background: '#faf7f5',
                border: '1px solid #dfd3c8',
                color: '#3b5e4d',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {statusFeedback}
            </p>
          )}

          {orders.length === 0 ? (
            <div className="account-empty">
              <span>♡</span>
              <h3>Você ainda não tem pedidos</h3>
              <p>
                Quando realizar sua primeira compra, ela aparecerá aqui.
              </p>
              <button
                type="button"
                className="auth-submit"
                onClick={onBack}
              >
                Explorar coleção
              </button>
            </div>
          ) : (
            <div className="account-orders">
              {orders.map(order => {
                const activeStepIndex = trackingSteps.findIndex(
                  s => s.key === order.status
                )
                const isDelivered = order.status === 'entregue'
                const isDeleting = deletingOrderId === order.id

                return (
                  <article className="account-order" key={order.id}>
                    <div className="account-order-top">
                      <strong>{order.code || order.id}</strong>
                      <span className={`order-status status-${order.status}`}>
                        {statusLabels[order.status] ?? order.status}
                      </span>
                    </div>

                    <p>
                      {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                    </p>

                    {/* LINHA DE ACOMPANHAMENTO DO PEDIDO */}
                    {order.status !== 'cancelado' && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(4, 1fr)',
                          gap: 6,
                          margin: '12px 0 14px',
                        }}
                      >
                        {trackingSteps.map((step, idx) => {
                          const reached =
                            activeStepIndex >= 0 && idx <= activeStepIndex
                          return (
                            <div
                              key={step.key}
                              style={{
                                padding: '6px 4px',
                                borderRadius: 4,
                                textAlign: 'center',
                                fontSize: 10.5,
                                fontWeight: reached ? 700 : 500,
                                background: reached ? '#eceee4' : '#f7f6f1',
                                color: reached ? '#2e3514' : '#8c8878',
                                border: reached
                                  ? '1px solid #c5a467'
                                  : '1px solid #e9e7df',
                              }}
                            >
                              {step.label}
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* ITENS DO PEDIDO + COMENTÁRIO QUANDO ENTREGUE */}
                    <div
                      style={{
                        display: 'grid',
                        gap: 10,
                        marginBottom: 12,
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
                              display: 'grid',
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 10,
                                fontSize: 12,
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

                              {isDelivered && (
                                <button
                                  type="button"
                                  className="auth-text-button"
                                  onClick={() => handleToggleComment(itemKey)}
                                >
                                  {isCommenting ? 'Fechar' : 'Comentar'}
                                </button>
                              )}
                            </div>

                            {isDelivered && isCommenting && (
                              <form
                                onSubmit={e =>
                                  handleReviewSubmit(e, item.productId, itemKey)
                                }
                                style={{
                                  padding: 10,
                                  borderRadius: 8,
                                  background: '#faf7f5',
                                  border: '1px solid #dfd3c8',
                                  display: 'grid',
                                  gap: 8,
                                }}
                              >
                                <label
                                  style={{
                                    display: 'grid',
                                    gap: 4,
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    color: '#3b5e4d',
                                  }}
                                >
                                  Nota
                                  <select
                                    value={rating}
                                    onChange={e =>
                                      setRating(Number(e.target.value))
                                    }
                                    style={{
                                      padding: '6px 8px',
                                      borderRadius: 6,
                                      border: '1px solid #c8b8ab',
                                      background: '#ffffff',
                                      color: '#2b211e',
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
                                    display: 'grid',
                                    gap: 4,
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    color: '#3b5e4d',
                                  }}
                                >
                                  Comentário
                                  <textarea
                                    rows={2}
                                    value={commentText}
                                    onChange={e =>
                                      setCommentText(e.target.value)
                                    }
                                    placeholder="Escreva seu comentário sobre a peça..."
                                    required
                                    style={{
                                      padding: '6px 8px',
                                      borderRadius: 6,
                                      border: '1px solid #c8b8ab',
                                      background: '#ffffff',
                                      color: '#2b211e',
                                      resize: 'vertical',
                                    }}
                                  />
                                </label>

                                <div style={{ display: 'flex', gap: 8 }}>
                                  <button
                                    type="submit"
                                    style={{
                                      padding: '6px 12px',
                                      borderRadius: 6,
                                      border: 'none',
                                      background: '#c86d51',
                                      color: '#ffffff',
                                      fontSize: 11.5,
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Enviar comentário
                                  </button>

                                  <button
                                    type="button"
                                    className="auth-text-button"
                                    onClick={() => handleToggleComment(itemKey)}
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

                    <div className="account-order-bottom">
                      <span>
                        {order.items.reduce((sum, item) => sum + item.qty, 0)}
                        {' '}item(ns)
                      </span>
                      <strong>{brl(order.total)}</strong>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginTop: 10,
                      }}
                    >
                      <button
                        type="button"
                        className="auth-text-button"
                        disabled={isDeleting}
                        onClick={() =>
                          handleDeleteOrder(order.id, order.code)
                        }
                        style={{ color: '#c86d51', fontWeight: 600 }}
                      >
                        {isDeleting ? 'Excluindo...' : 'Excluir pedido'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}