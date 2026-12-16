import React, { lazy, Suspense, useEffect, useState } from 'react'
import './App.css'

import LooksBanner from './components/LooksBanner'
import Catalog from './components/Catalog'
import Login from './components/auth/Login'
import {
  confirmPasswordReset,
  requestPasswordReset,
} from './services/auth'

import { StoreProvider, WHATSAPP, INSTAGRAM } from './store'
import { useStore } from './store-helpers'

const CartDrawer = lazy(() => import('./components/CartDrawer'))
const CustomerOrdersModal = lazy(
  () => import('./components/CustomerOrdersModal')
)
const Admin = lazy(() => import('./components/Admin'))
const Institutional = lazy(() => import('./components/Institutional'))
const Register = lazy(() => import('./components/auth/Register'))
const ForgotPassword = lazy(() => import('./components/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('./components/auth/ResetPassword'))
const AccessibilityWidget = lazy(
  () => import('./components/AccessibilityWidget')
)

const CURRENT_YEAR = new Date().getFullYear()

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

function isResetRouteActive(): boolean {
  return Boolean(
    getResetTokenFromUrl() || window.location.pathname === '/reset-password'
  )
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
    currentCustomer,
    isAdminAuthenticated,
    loginUserAccount,
    registerCustomer,
    registerAdmin,
    logoutCustomer,
  } = useStore()

  const [authPage, setAuthPage] = useState<
    'login' | 'register' | 'forgot' | 'reset' | null
  >(() => (isResetRouteActive() ? 'reset' : null))

  const [resetToken] = useState<string>(() => getResetTokenFromUrl())
  const [registerRole] = useState<'CUSTOMER' | 'ADMIN'>('CUSTOMER')

  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [onlyFavs, setOnlyFavs] = useState(false)
  const [viewingStore, setViewingStore] = useState(false)

  const [admin, setAdmin] = useState(
    () => !isResetRouteActive() && window.location.hash === '#admin'
  )

  const close = () => setMenuOpen(false)

  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  const myOrdersCount = currentCustomer ? orders.length : 0

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    'Olá! Vim pelo site da Solar Move.'
  )}`

  useEffect(() => {
    if (!currentCustomer) return

    loadMyOrders().catch(() => {
      // Falha silenciosa no arranque para evitar ruído no console
    })
  }, [currentCustomer, loadMyOrders])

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
      window.removeEventListener('solar-open-checkout', handleOpenCheckout)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const applyAuthResult = (result: {
    success: boolean
    message: string
    role?: 'ADMIN' | 'CUSTOMER'
  }) => {
    if (!result.success) {
      if (result.message) {
        alert(result.message)
      }
      return
    }

    setAuthPage(null)

    if (result.role === 'ADMIN') {
      setViewingStore(false)
      window.location.hash = '#admin'
      setAdmin(true)
      return
    }

    setViewingStore(false)
    clearHashCleanly()
    setAdmin(false)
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

  const handleBackToLoginFromReset = () => {
    clearResetUrlCleanly()
    setAuthPage('login')
  }

  const handleBackToStoreFromReset = () => {
    clearResetUrlCleanly()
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
    setOrdersOpen(true)
    if (currentCustomer) {
      loadMyOrders().catch(() => {
        // Falha silenciosa
      })
    }
  }

  const showAdminPanel =
    (admin || (isAdminAuthenticated && window.location.hash === '#admin')) &&
    !viewingStore

  if (showAdminPanel) {
    return (
      <Suspense fallback={null}>
        <Admin onBackToStore={handleExitAdmin} />
      </Suspense>
    )
  }

  if (authPage === 'login') {
    return (
      <Login
        onLogin={handleLogin}
        onRegister={() => setAuthPage('register')}
        onForgotPassword={() => setAuthPage('forgot')}
        onBack={() => setAuthPage(null)}
      />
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
          onSubmitEmail={requestPasswordReset}
        />
      </Suspense>
    )
  }

  if (authPage === 'reset') {
    return (
      <Suspense fallback={null}>
        <ResetPassword
          token={resetToken}
          onSubmitReset={confirmPasswordReset}
          onLogin={handleBackToLoginFromReset}
          onBack={handleBackToStoreFromReset}
        />
      </Suspense>
    )
  }

  return (
    <>
      <header className="solar-header">
        <a href="#inicio" className="solar-brand" aria-label="Solar Move — Início">
          <img src="/logo-otimizado.webp" alt="Solar Move, moda fitness" />
        </a>

        <nav
          aria-label="Navegação principal"
          className={menuOpen ? 'nav-menu active' : 'nav-menu'}
        >
          <a href="#inicio" style={{ whiteSpace: 'nowrap' }} onClick={close}>Início</a>
          <a href="#colecao" style={{ whiteSpace: 'nowrap' }} onClick={close}>Coleção</a>
          <a href="#sobre" style={{ whiteSpace: 'nowrap' }} onClick={close}>Sobre nós</a>
          <a href="#contato" style={{ whiteSpace: 'nowrap' }} onClick={close}>Contato</a>
        </nav>

        <div className="header-actions">
          <a
            href="#colecao"
            className="icon-btn"
            aria-label={`Favoritos (${favs.length} itens)`}
            onClick={() => setOnlyFavs(true)}
          >
            <svg
              className="btn-icon"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span className="btn-label">Favoritos</span>
            <b>{favs.length}</b>
          </a>

          <button
            type="button"
            className="icon-btn"
            aria-label={`Abrir sacola (${count} itens)`}
            onClick={() => setCartOpen(true)}
          >
            <svg
              className="btn-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="btn-label">Sacola</span>
            <b>{count}</b>
          </button>

          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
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
              <svg
                className="btn-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span className="btn-label">Painel Admin</span>
            </button>
          ) : currentCustomer ? (
            <>
              <button
                className="icon-btn"
                type="button"
                onClick={handleOpenMyOrders}
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                <span className="btn-label">Pedidos</span>
                <b>{myOrdersCount}</b>
              </button>

              <button
                className="icon-btn"
                type="button"
                onClick={() => {
                  setOrdersOpen(false)
                  logoutCustomer()
                }}
                title="Sair da conta"
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="btn-label">Sair ({currentCustomer.name.split(' ')[0]})</span>
              </button>
            </>
          ) : (
            <button
              className="icon-btn"
              type="button"
              aria-label="Minha conta"
              onClick={() => setAuthPage('login')}
            >
              <svg
                className="btn-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span className="btn-label">Minha conta</span>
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
              rel="noopener noreferrer"
            >
              Fale pelo WhatsApp
            </a>

            <a
              className="ghost"
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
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
              <img src="/logo-otimizado.webp" alt="Solar Move" />
            </a>

            <p>Movimente-se com estilo.</p>

            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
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
            <a href={wa} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </div>
        </div>

        <div className="sm-footer-bottom">
          <span>
            © {CURRENT_YEAR} Solar Move. Todos os direitos reservados.
          </span>

          <a href="#inicio">Voltar ao início ↑</a>
        </div>
      </footer>

      <a
        className="wa-float"
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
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
        <Suspense fallback={null}>
          <CustomerOrdersModal
            open={ordersOpen}
            onClose={() => setOrdersOpen(false)}
          />
        </Suspense>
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