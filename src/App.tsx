import { lazy, Suspense, useEffect, useState } from 'react'
import React from 'react'
import './App.css'

import LooksBanner from './components/LooksBanner'
import Catalog from './components/Catalog'

import {
  StoreProvider,
  useStore,
  brl,
  WHATSAPP,
  INSTAGRAM,
} from './store'
import type { OrderStatus } from './store'

const CartDrawer = lazy(() => import('./components/CartDrawer'))
const Admin = lazy(() => import('./components/Admin'))
const Institutional = lazy(() => import('./components/Institutional'))
const Login = lazy(() => import('./components/auth/Login'))
const Register = lazy(() => import('./components/auth/Register'))
const ForgotPassword = lazy(() => import('./components/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./components/auth/ResetPassword'))
const AccessibilityWidget = lazy(
  () => import('./components/AccessibilityWidget')
)

const customerOrderStatusLabels: Record<OrderStatus, string> = {
  aguardando_confirmacao: 'Aguardando confirmação',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_preparacao: 'Em preparação',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

function cleanColorName(color: string): string {
  return color.split(/[;:#]/)[0].trim()
}

function getApiBaseUrl() {
  const raw = (
    import.meta.env.VITE_API_URL || 'https://solarmove-b.onrender.com'
  ).replace(/\/+$/, '')

  return raw.endsWith('/api') ? raw : `${raw}/api`
}

function getResetTokenFromUrl(): string {
  const params = new URLSearchParams(window.location.search)
  const tokenFromQuery = params.get('token')
  if (tokenFromQuery) return tokenFromQuery

  const hashParts = window.location.hash.split('?')
  if (hashParts.length > 1) {
    const hashParams = new URLSearchParams(hashParts[1])
    return hashParams.get('token') || ''
  }

  return ''
}

function clearHashCleanly() {
  window.history.replaceState(
    null,
    '',
    window.location.pathname + window.location.search
  )
}

function clearResetUrlCleanly() {
  window.history.replaceState(null, '', window.location.pathname)
}

function Shell() {
  const {
    cart,
    favs,
    orders,
    loadMyOrders,
    removeOrder,
    addReview,
    currentCustomer,
    isAdminAuthenticated,
    loginUserAccount,
    registerCustomer,
    registerAdmin,
    logoutCustomer,
  } = useStore()

  const [authPage, setAuthPage] = useState<
    'login' | 'register' | 'forgot' | 'reset' | null
  >(() => {
    const token = getResetTokenFromUrl()
    return token || window.location.pathname === '/reset-password'
      ? 'reset'
      : null
  })

  const [resetToken, setResetToken] = useState<string>(() =>
    getResetTokenFromUrl()
  )

  const [registerRole, setRegisterRole] = useState<'CUSTOMER' | 'ADMIN'>(
    'CUSTOMER'
  )

  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [onlyFavs, setOnlyFavs] = useState(false)
  const [viewingStore, setViewingStore] = useState(false)

  const [commentingKey, setCommentingKey] = useState<string | null>(null)
  const [rating, setRating] = useState<number>(5)
  const [commentText, setCommentText] = useState<string>('')
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null)
  const [ordersFeedback, setOrdersFeedback] = useState<string | null>(null)

  const [admin, setAdmin] = useState(
    () => window.location.hash === '#admin'
  )

  const close = () => setMenuOpen(false)

  const count = cart.reduce((sum, item) => sum + item.qty, 0)

  const myOrders = currentCustomer
    ? [...orders].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
    : []

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    'Olá! Vim pelo site da Solar Move.'
  )}`

  useEffect(() => {
    const token = getResetTokenFromUrl()
    if (token || window.location.pathname === '/reset-password') {
      setResetToken(token)
      setAuthPage('reset')
      setAdmin(false)
    }
  }, [])

  useEffect(() => {
    if (!currentCustomer) return

    loadMyOrders().catch(() => {
      // Falha silenciosa no arranque para evitar ruído no console
    })
  }, [currentCustomer])

  useEffect(() => {
    if (
      isAdminAuthenticated &&
      window.location.hash === '#admin' &&
      !viewingStore
    ) {
      setAdmin(true)
      setAuthPage(null)
    }
  }, [isAdminAuthenticated, viewingStore])

  useEffect(() => {
    const handleHashChange = () => {
      const isAdminHash = window.location.hash === '#admin'
      if (isAdminHash) {
        setViewingStore(false)
        setAdmin(true)
        setAuthPage(null)
      } else {
        setAdmin(false)
      }
    }

    window.addEventListener('hashchange', handleHashChange)

    return () => {
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  useEffect(() => {
    const handleOpenCheckout = () => {
      setCartOpen(true)
    }

    window.addEventListener('solar-open-checkout', handleOpenCheckout)

    return () => {
      window.removeEventListener(
        'solar-open-checkout',
        handleOpenCheckout
      )
    }
  }, [])

  const applyAuthResult = (result: {
    success: boolean
    message: string
    role?: 'ADMIN' | 'CUSTOMER'
  }) => {
    if (!result.success) {
      alert(result.message)
      return
    }

    setAuthPage(null)

    if (result.role === 'ADMIN') {
      setViewingStore(false)
      window.location.hash = '#admin'
      setAdmin(true)
      alert(result.message)
      return
    }

    setViewingStore(false)
    clearHashCleanly()
    setAdmin(false)
    alert(result.message)
  }

  const handleLogin = async (email: string, password: string) => {
    const result = await loginUserAccount(email, password)
    applyAuthResult(result)
  }

  const handleRegister = async (data: {
    name: string
    email: string
    phone: string
    password: string
  }) => {
    const result =
      registerRole === 'ADMIN'
        ? await registerAdmin(data)
        : await registerCustomer(data)

    applyAuthResult(result)
  }

  const handleForgotPassword = async (email: string) => {
    const apiBaseUrl = getApiBaseUrl()
    const response = await fetch(`${apiBaseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const errorMessage = Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message ||
          'Não foi possível enviar o e-mail de recuperação.'
      throw new Error(errorMessage)
    }
  }

  const handleResetPassword = async (
    token: string,
    newPassword: string
  ) => {
    const apiBaseUrl = getApiBaseUrl()
    const response = await fetch(`${apiBaseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, newPassword }),
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const errorMessage = Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message ||
          'Não foi possível redefinir a senha. O link pode ser inválido ou ter expirado.'
      throw new Error(errorMessage)
    }
  }

  const handleBackToLoginFromReset = () => {
    clearResetUrlCleanly()
    setResetToken('')
    setAuthPage('login')
  }

  const handleBackToStoreFromReset = () => {
    clearResetUrlCleanly()
    setResetToken('')
    setAuthPage(null)
  }

  const handleExitAdmin = () => {
    clearHashCleanly()
    setAdmin(false)
    setViewingStore(true)
  }

  const handleOpenAdminFromStore = () => {
    setViewingStore(false)
    setAuthPage(null)
    setAdmin(true)
    if (window.location.hash !== '#admin') {
      window.location.hash = '#admin'
    }
  }

  const handleOpenMyOrders = () => {
    setOrdersFeedback(null)
    setOrdersOpen(true)
    if (currentCustomer) {
      loadMyOrders().catch(() => {
        // Falha silenciosa
      })
    }
  }

  const handleCloseMyOrders = () => {
    setOrdersOpen(false)
    setCommentingKey(null)
    setCommentText('')
    setRating(5)
    setOrdersFeedback(null)
  }

  const handleToggleComment = (itemKey: string) => {
    setOrdersFeedback(null)
    if (commentingKey === itemKey) {
      setCommentingKey(null)
      setCommentText('')
      setRating(5)
      return
    }
    setCommentingKey(itemKey)
    setCommentText('')
    setRating(5)
  }

  const handleSubmitReview = (
    event: React.FormEvent<HTMLFormElement>,
    productId: string,
    itemKey: string,
  ) => {
    event.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed) return

    addReview(productId, {
      name: currentCustomer?.name || 'Cliente',
      rating,
      text: trimmed,
      date: new Date().toLocaleDateString('pt-BR'),
    })

    setCommentText('')
    setRating(5)
    setCommentingKey(null)
    setOrdersFeedback('Comentário adicionado ao produto!')
  }

  const handleDeleteOrder = async (orderId: string, orderCode?: string) => {
    const label = orderCode || orderId
    const confirmed = window.confirm(
      `Deseja realmente excluir o pedido ${label}?`,
    )
    if (!confirmed) return

    setOrdersFeedback(null)
    setDeletingOrderId(orderId)

    const removed = await removeOrder(orderId)

    setDeletingOrderId(null)

    if (removed) {
      if (commentingKey?.startsWith(`${orderId}-`)) {
        setCommentingKey(null)
      }
      setOrdersFeedback(`Pedido ${label} excluído.`)
    }
  }

  if (admin && !viewingStore) {
    return (
      <Suspense fallback={null}>
        <Admin onBackToStore={handleExitAdmin} />
      </Suspense>
    )
  }

  if (authPage === 'login') {
    return (
      <Suspense fallback={null}>
        <Login
          onLogin={handleLogin}
          onRegister={() => {
            setRegisterRole('CUSTOMER')
            setAuthPage('register')
          }}
          onForgotPassword={() => setAuthPage('forgot')}
          onBack={() => setAuthPage(null)}
        />
      </Suspense>
    )
  }

  if (authPage === 'register') {
    return (
      <Suspense fallback={null}>
        <Register
          onRegister={handleRegister}
          onLogin={() => setAuthPage('login')}
          onBack={() => setAuthPage(null)}
        />
      </Suspense>
    )
  }

  if (authPage === 'forgot') {
    return (
      <Suspense fallback={null}>
        <ForgotPassword
          onLogin={() => setAuthPage('login')}
          onBack={() => setAuthPage('login')}
          onSubmitEmail={handleForgotPassword}
        />
      </Suspense>
    )
  }

  if (authPage === 'reset') {
    return (
      <Suspense fallback={null}>
        <ResetPassword
          token={resetToken}
          onSubmitReset={handleResetPassword}
          onLogin={handleBackToLoginFromReset}
          onBack={handleBackToStoreFromReset}
        />
      </Suspense>
    )
  }

  return (
    <>
      <header className="solar-header">
        <a href="#inicio" className="solar-brand" aria-label="Solar Move">
          <img src="/logo.jpg" alt="Solar Move, moda fitness" />
        </a>

        <nav className={menuOpen ? 'nav-menu active' : 'nav-menu'}>
          <a href="#inicio" onClick={close}>Início</a>
          <a href="#colecao" onClick={close}>Coleção</a>
          <a href="#sobre" onClick={close}>Sobre nós</a>
          <a href="#contato" onClick={close}>Contato</a>
        </nav>

        <div className="header-actions">
          <a
            href="#colecao"
            className="icon-btn"
            onClick={() => setOnlyFavs(true)}
          >
            ♥ <b>{favs.length}</b>
          </a>

          <button
            className="icon-btn"
            onClick={() => setCartOpen(true)}
          >
            Sacola <b>{count}</b>
          </button>

          <button
            className="menu-toggle"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
          >
            ☰
          </button>

          {isAdminAuthenticated ? (
            <button
              className="icon-btn"
              type="button"
              onClick={handleOpenAdminFromStore}
              title="Voltar ao painel administrativo"
            >
              Painel Admin
            </button>
          ) : currentCustomer ? (
            <>
              <button
                className="icon-btn"
                type="button"
                onClick={handleOpenMyOrders}
              >
                Meus pedidos <b>{myOrders.length}</b>
              </button>

              <button
                className="icon-btn"
                type="button"
                onClick={() => {
                  setOrdersOpen(false)
                  logoutCustomer()
                  alert('Você saiu da sua conta.')
                }}
                title="Sair da conta"
              >
                Sair ({currentCustomer.name.split(' ')[0]})
              </button>
            </>
          ) : (
            <button
              className="icon-btn"
              type="button"
              onClick={() => setAuthPage('login')}
            >
              Minha conta
            </button>
          )}
        </div>
      </header>

      <main>
        <LooksBanner />

        <Catalog
          onlyFavs={onlyFavs}
          setOnlyFavs={setOnlyFavs}
          onBuyNow={() => setCartOpen(true)}
        />

        <section id="sobre" className="about-section">
          <div className="about-inner">
            <span className="about-eyebrow">
              A ESSÊNCIA SOLAR MOVE
            </span>

            <h2>
              Movimento é <em>liberdade.</em>
            </h2>

            <p className="about-description">
              A Solar Move nasceu para acompanhar mulheres que encontram
              no movimento uma forma de expressar sua força e personalidade.
              Peças que unem conforto, estilo e confiança para você se sentir
              bem em cada momento do seu dia.
            </p>

            <div className="brand-values">
              <article className="brand-value">
                <span className="value-number">01</span>
                <h3>Conforto</h3>
                <p>Liberdade para se movimentar e aproveitar cada momento.</p>
              </article>

              <article className="brand-value">
                <span className="value-number">02</span>
                <h3>Estilo</h3>
                <p>Looks que acompanham sua personalidade e seu ritmo.</p>
              </article>

              <article className="brand-value">
                <span className="value-number">03</span>
                <h3>Confiança</h3>
                <p>Sinta-se bem com você em todos os movimentos.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="brand-cta">
          <div>
            <span>SOLAR MOVE COLLECTION</span>
            <h2>Seu movimento, seu estilo.</h2>
            <p>
              Descubra peças para acompanhar você dentro e fora dos treinos.
            </p>
          </div>

          <a href="#colecao" className="cta-button">
            Explorar coleção
          </a>
        </section>

        <Suspense fallback={null}>
          <Institutional />
        </Suspense>

        <section id="contato" className="contact-section">
          <span className="contact-eyebrow">
            ESTAMOS AQUI PARA VOCÊ
          </span>

          <h2>Vamos conversar?</h2>

          <p className="section-lead">
            Precisa de ajuda com tamanhos, cores ou informações sobre
            nossos produtos? Entre em contato com a Solar Move.
          </p>

          <div className="contact-btns">
            <a
              className="solar-button"
              href={wa}
              target="_blank"
              rel="noreferrer"
            >
              Fale pelo WhatsApp
            </a>

            <a
              className="ghost"
              href={INSTAGRAM}
              target="_blank"
              rel="noreferrer"
            >
              Conheça nosso Instagram
            </a>
          </div>
        </section>
      </main>

      <footer className="sm-footer">
        <div className="sm-footer-content">
          <div className="sm-footer-brand">
            <a href="#inicio" aria-label="Voltar ao início">
              <img src="/logo.jpg" alt="Solar Move" />
            </a>

            <p>Movimente-se com estilo.</p>

            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noreferrer"
              className="sm-footer-instagram"
            >
              @solarmovefitness
            </a>
          </div>

          <div className="sm-footer-column">
            <h3>INSTITUCIONAL</h3>
            <a href="#sobre">Sobre a Solar Move</a>
            <a href="#politica-privacidade">Política de Privacidade</a>
            <a href="#termos-de-uso">Termos de Uso</a>
            <a href="#trocas-devolucoes">Trocas e Devoluções</a>
          </div>

          <div className="sm-footer-column">
            <h3>ATENDIMENTO</h3>
            <a href="#perguntas-frequentes">Perguntas frequentes</a>
            <a href="#contato">Fale conosco</a>
            <a href={wa} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </div>

        <div className="sm-footer-bottom">
          <span>
            © {new Date().getFullYear()} Solar Move. Todos os direitos reservados.
          </span>

          <a href="#inicio">Voltar ao início ↑</a>
        </div>
      </footer>

      <a
        className="wa-float"
        href={wa}
        target="_blank"
        rel="noreferrer"
      >
        WhatsApp
      </a>

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            onOpen={() => setCartOpen(true)}
          />
        </Suspense>
      )}

      {ordersOpen && currentCustomer && (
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
          onClick={handleCloseMyOrders}
        >
          <div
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
                marginBottom: 16,
                borderBottom: '1px solid #e4e4e7',
                paddingBottom: 12,
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>Meus pedidos</h3>
                <small style={{ color: '#52525b' }}>
                  {currentCustomer.name}
                </small>
              </div>

              <button
                type="button"
                className="ghost"
                onClick={handleCloseMyOrders}
              >
                Fechar
              </button>
            </div>

            {ordersFeedback && (
              <p
                role="status"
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

            {myOrders.length === 0 ? (
              <p style={{ color: '#52525b', margin: '16px 0' }}>
                Você ainda não realizou nenhum pedido por aqui.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {myOrders.map(order => {
                  const isDelivered = order.status === 'entregue'
                  const isDeleting = deletingOrderId === order.id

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
                        <strong>{order.code || order.id}</strong>
                        <span>
                          {customerOrderStatusLabels[order.status] ??
                            order.status}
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
                                    handleSubmitReview(e, item.productId, itemKey)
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
                                      onChange={e =>
                                        setCommentText(e.target.value)
                                      }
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
                          justifyContent: 'flex-end',
                          marginTop: 12,
                          paddingTop: 10,
                          borderTop: '1px solid #f4f4f5',
                        }}
                      >
                        <button
                          type="button"
                          className="link"
                          disabled={isDeleting}
                          onClick={() =>
                            handleDeleteOrder(order.id, order.code)
                          }
                          style={{
                            color: '#c86d51',
                            fontWeight: 600,
                            fontSize: 13,
                          }}
                        >
                          {isDeleting ? 'Excluindo...' : 'Excluir pedido'}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <>
      <StoreProvider>
        <Shell />
      </StoreProvider>

      <Suspense fallback={null}>
        <AccessibilityWidget />
      </Suspense>
    </>
  )
}