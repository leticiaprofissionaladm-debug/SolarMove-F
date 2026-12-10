import React, { useEffect, useRef, useState } from 'react'
import { WHATSAPP } from '../store'
import { useStore, brl } from '../store-helpers'
import {
  quoteShipping,
  type ShippingMethod,
  type ShippingOption,
} from '../services/orders'
import './CartDrawer.css'

type PicPayMethod = 'Pix' | 'Cartão de crédito' | 'Cartão de débito'

const PIX_KEY = '21970477166'

function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

function isValidCpf(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false
  }

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i)
  }
  let check1 = (sum * 10) % 11
  if (check1 === 10) check1 = 0
  if (check1 !== Number(digits[9])) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i)
  }
  let check2 = (sum * 10) % 11
  if (check2 === 10) check2 = 0
  return check2 === Number(digits[10])
}

function cleanColor(color: string): string {
  return color.split(/[;:#]/)[0].trim()
}

export default function CartDrawer({
  open,
  onClose,
  onOpen,
}: {
  open: boolean
  onClose: () => void
  onOpen?: () => void
}) {
  const {
    cart,
    products,
    setQty,
    clearCart,
    placeOrder,
    currentCustomer,
  } = useStore()

  const [customer, setCustomer] = useState({
    name: currentCustomer?.name ?? '',
    cpf: (currentCustomer as { cpf?: string } | null)?.cpf ?? '',
    phone: currentCustomer?.phone ?? '',
    cep: '',
    address: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    reference: '',
  })

  const [paymentMethod, setPaymentMethod] = useState<PicPayMethod>('Pix')
  const [installments, setInstallments] = useState('1x')
  const [cepStatus, setCepStatus] = useState('')
  const [loadingCep, setLoadingCep] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([])
  const [selectedShippingMethod, setSelectedShippingMethod] =
    useState<ShippingMethod | null>(null)
  const [shippingWeightKg, setShippingWeightKg] = useState<number | null>(null)
  const [shippingError, setShippingError] = useState('')
  const [loadingShipping, setLoadingShipping] = useState(false)

  const wasOpenRef = useRef(false)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const cpfInputRef = useRef<HTMLInputElement>(null)
  const phoneInputRef = useRef<HTMLInputElement>(null)
  const cepInputRef = useRef<HTMLInputElement>(null)
  const addressInputRef = useRef<HTMLInputElement>(null)
  const numberInputRef = useRef<HTMLInputElement>(null)
  const neighborhoodInputRef = useRef<HTMLInputElement>(null)
  const cityInputRef = useRef<HTMLInputElement>(null)
  const stateInputRef = useRef<HTMLInputElement>(null)

  const safeCart = cart ?? []
  const safeProducts = products ?? []

  useEffect(() => {
    const handleOpenCheckout = () => {
      if (onOpen) {
        onOpen()
      } else {
        window.dispatchEvent(new CustomEvent('solar-drawer-open'))
      }
    }

    window.addEventListener('solar-open-checkout', handleOpenCheckout)
    return () => {
      window.removeEventListener('solar-open-checkout', handleOpenCheckout)
    }
  }, [onOpen])

  useEffect(() => {
    if (!currentCustomer) return

    const customerCpf =
      (currentCustomer as { cpf?: string } | null)?.cpf ?? ''

    setCustomer(prev => ({
      ...prev,
      name: prev.name || currentCustomer.name || '',
      cpf: prev.cpf || formatCpf(customerCpf),
      phone: prev.phone || currentCustomer.phone || '',
    }))
  }, [currentCustomer])

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      return
    }

    const justOpened = !wasOpenRef.current
    wasOpenRef.current = true

    let previousFocus: HTMLElement | null = null
    if (justOpened) {
      setSubmitAttempted(false)
      previousFocus = document.activeElement as HTMLElement | null
      closeBtnRef.current?.focus()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (justOpened) {
        previousFocus?.focus()
      }
    }
  }, [open, onClose])

  const lines = safeCart.flatMap((c, idx) => {
    const p = safeProducts.find(x => x.id === c.productId)
    if (!p) return []

    const thumbSrc = (
      (p.images ?? []).find(
        (img): img is string =>
          typeof img === 'string' && img.trim().length > 0
      ) ||
      p.image ||
      ''
    ).trim()

    return [{ ...c, idx, p, thumbSrc }]
  })

  const itemsTotal = lines.reduce(
    (sum, item) => sum + item.p.price * item.qty,
    0
  )

  const selectedShippingOption =
    shippingOptions.find(opt => opt.id === selectedShippingMethod) ?? null

  const shippingPrice = selectedShippingOption?.price ?? 0
  const grandTotal = itemsTotal + shippingPrice

  const cepDigits = customer.cep.replace(/\D/g, '')
  const cartSignature = safeCart
    .map(i => `${i.productId}:${i.color}:${i.size}:${i.qty}`)
    .join('|')

  useEffect(() => {
    if (cepDigits.length !== 8 || lines.length === 0) {
      setShippingOptions([])
      setSelectedShippingMethod(null)
      setShippingWeightKg(null)
      setShippingError('')
      setLoadingShipping(false)
      return
    }

    let active = true
    setLoadingShipping(true)
    setShippingError('')

    quoteShipping({
      cep: cepDigits,
      items: lines.map(item => ({
        quantity: item.qty,
      })),
    })
      .then(quote => {
        if (!active) return
        const options = quote.options ?? []
        setShippingOptions(options)
        setShippingWeightKg(
          typeof quote.totalWeightKg === 'number' ? quote.totalWeightKg : null
        )

        if (options.length === 0) {
          setSelectedShippingMethod(null)
          setShippingError('Nenhuma opção de entrega disponível para este CEP.')
          return
        }

        setSelectedShippingMethod(prev =>
          prev && options.some(opt => opt.id === prev) ? prev : options[0].id
        )
      })
      .catch(error => {
        if (!active) return
        setShippingOptions([])
        setSelectedShippingMethod(null)
        setShippingWeightKg(null)
        setShippingError(
          error instanceof Error
            ? error.message
            : 'Não foi possível calcular o frete para este CEP.'
        )
      })
      .finally(() => {
        if (active) {
          setLoadingShipping(false)
        }
      })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cepDigits, lines.length, cartSignature])

  const updateCustomer = (
    field: keyof typeof customer,
    value: string
  ) => {
    setCustomer(prev => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleCepChange = async (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 8)
    const formattedCep = digits.replace(/^(\d{5})(\d)/, '$1-$2')

    updateCustomer('cep', formattedCep)
    setCepStatus('')

    if (digits.length !== 8) {
      setLoadingCep(false)
      return
    }

    setLoadingCep(true)
    setCepStatus('Buscando endereço...')

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${digits}/json/`
      )

      if (!response.ok) {
        throw new Error('Erro na consulta do CEP')
      }

      const data = await response.json()

      if (data.erro) {
        setCepStatus('CEP não encontrado. Confira os números.')
        return
      }

      setCustomer(prev => ({
        ...prev,
        address: data.logradouro || prev.address,
        neighborhood: data.bairro || prev.neighborhood,
        city: data.localidade || prev.city,
        state: data.uf || prev.state,
      }))

      setCepStatus('Endereço encontrado com sucesso!')
    } catch {
      setCepStatus(
        'Não foi possível consultar o CEP. Preencha o endereço manualmente.'
      )
    } finally {
      setLoadingCep(false)
    }
  }

  const cpfDigits = customer.cpf.replace(/\D/g, '')
  const cpfHasError = cpfDigits.length === 11 && !isValidCpf(customer.cpf)

  const missingChecks: Array<{
    label: string
    missing: boolean
    ref?: React.RefObject<HTMLInputElement | null>
  }> = [
    {
      label: 'Nome completo',
      missing: customer.name.trim() === '',
      ref: nameInputRef,
    },
    {
      label: 'CPF válido',
      missing: !isValidCpf(customer.cpf),
      ref: cpfInputRef,
    },
    {
      label: 'WhatsApp',
      missing: customer.phone.trim() === '',
      ref: phoneInputRef,
    },
    {
      label: 'CEP (8 dígitos)',
      missing: cepDigits.length !== 8,
      ref: cepInputRef,
    },
    {
      label: 'Rua ou avenida',
      missing: customer.address.trim() === '',
      ref: addressInputRef,
    },
    {
      label: 'Número',
      missing: customer.number.trim() === '',
      ref: numberInputRef,
    },
    {
      label: 'Bairro',
      missing: customer.neighborhood.trim() === '',
      ref: neighborhoodInputRef,
    },
    {
      label: 'Cidade',
      missing: customer.city.trim() === '',
      ref: cityInputRef,
    },
    {
      label: 'Estado (UF)',
      missing: customer.state.trim() === '',
      ref: stateInputRef,
    },
    {
      label: 'Opção de entrega',
      missing: shippingOptions.length > 0 && !selectedShippingMethod,
    },
  ]

  const missingFields = missingChecks
    .filter(item => item.missing)
    .map(item => item.label)

  const formIsValid =
    missingFields.length === 0 &&
    !loadingShipping &&
    (shippingOptions.length === 0 || Boolean(selectedShippingMethod))

  const buildWhatsappUrl = (orderCode: string) => {
    const paymentText =
      paymentMethod === 'Cartão de crédito'
        ? `PicPay (Cartão de crédito - ${installments})`
        : `PicPay (${paymentMethod})`

    const shippingText = selectedShippingOption
      ? `${selectedShippingOption.label} — ${brl(selectedShippingOption.price)} (${selectedShippingOption.deliveryDays})`
      : 'A confirmar'

    const text =
      'Olá! Vim pelo site da Solar Move e gostaria de finalizar meu pedido.\n\n' +
      `*CÓDIGO DO PEDIDO: ${orderCode}*\n\n` +
      '*DADOS DA CLIENTE*\n' +
      `Nome: ${customer.name}\n` +
      `CPF: ${customer.cpf}\n` +
      `Telefone: ${customer.phone}\n\n` +
      '*ENDEREÇO DE ENTREGA*\n' +
      `CEP: ${customer.cep}\n` +
      `Rua: ${customer.address}, ${customer.number}\n` +
      `Complemento: ${customer.complement || 'Não informado'}\n` +
      `Bairro: ${customer.neighborhood}\n` +
      `Cidade: ${customer.city} - ${customer.state}\n` +
      `Referência: ${customer.reference || 'Não informada'}\n\n` +
      '*RESUMO DO PEDIDO*\n\n' +
      lines
        .map(
          item =>
            `• ${item.qty}x ${item.p.name}\n` +
            `  Cor: ${cleanColor(item.color)}\n` +
            `  Tamanho: ${item.size}\n` +
            `  Subtotal: ${brl(item.p.price * item.qty)}`
        )
        .join('\n\n') +
      `\n\n*Produtos: ${brl(itemsTotal)}*\n` +
      `*Frete: ${shippingText}*\n` +
      `*Total estimado: ${brl(grandTotal)}*\n` +
      `*Pagamento: ${paymentText}*\n` +
      `Chave Pix da loja: ${PIX_KEY}\n\n` +
      'Gostaria de confirmar a disponibilidade, o frete e receber as instruções para pagar pelo PicPay.'

    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitAttempted(true)

    if (lines.length === 0 || loadingCep || loadingShipping || submitting) {
      return
    }

    const firstMissing = missingChecks.find(item => item.missing)
    if (firstMissing) {
      firstMissing.ref?.current?.focus()
      return
    }

    if (!formIsValid) {
      return
    }

    setSubmitting(true)

    try {
      const order = await placeOrder(
        {
          ...customer,
          cpf: cpfDigits,
        },
        selectedShippingMethod ?? undefined
      )

      if (!order) {
        return
      }

      const whatsappUrl = buildWhatsappUrl(order.code || order.id)
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer')

      setSubmitAttempted(false)
      clearCart()
      onClose()
    } catch (error) {
      console.error('Erro ao finalizar pedido:', error)
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar o pedido no servidor. Entre na sua conta de cliente e tente novamente.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) {
    return null
  }

  return (
    <>
      <div className="overlay" onClick={onClose} aria-hidden="true" />

      <aside
        className="drawer open"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <header>
          <h3 id="cart-drawer-title">Sua sacola</h3>

          <button
            ref={closeBtnRef}
            type="button"
            className="x"
            onClick={onClose}
            aria-label="Fechar sacola"
          >
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <p className="empty">Sua sacola está vazia.</p>
        ) : (
          <>
            <div className="d-list">
              {lines.map(item => (
                <div className="d-line" key={item.idx}>
                  <div
                    className="d-thumb"
                    style={{
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#eceae2',
                    }}
                  >
                    {item.thumbSrc ? (
                      <img
                        src={item.thumbSrc}
                        alt={item.p.name}
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : null}
                  </div>

                  <div>
                    <b>{item.p.name}</b>

                    <small>
                      {cleanColor(item.color)} · {item.size}
                    </small>

                    <div className="qty">
                      <button
                        type="button"
                        onClick={() => setQty(item.idx, item.qty - 1)}
                        aria-label={`Diminuir quantidade de ${item.p.name}`}
                      >
                        −
                      </button>

                      <span>{item.qty}</span>

                      <button
                        type="button"
                        onClick={() => setQty(item.idx, item.qty + 1)}
                        aria-label={`Aumentar quantidade de ${item.p.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <span>{brl(item.p.price * item.qty)}</span>
                </div>
              ))}
            </div>

            <div className="d-total">
              <span>Produtos</span>
              <b>{brl(itemsTotal)}</b>
            </div>

            {selectedShippingOption && (
              <div className="d-total">
                <span>
                  Frete (
                  {selectedShippingOption.id === 'motoboy' ? 'Motoboy' : 'SEDEX'})
                </span>
                <b>{brl(shippingPrice)}</b>
              </div>
            )}

            <div className="d-total">
              <span>Total estimado</span>
              <b>{brl(grandTotal)}</b>
            </div>

            <div className="checkout-info">
              <strong>Finalize seu pedido</strong>

              <p>
                Seu pedido será salvo no sistema e enviado à Solar Move pelo
                WhatsApp.
              </p>
            </div>

            <form className="checkout-form" onSubmit={handleSubmit} noValidate>
              <h4>Seus dados</h4>

              <label>
                Nome completo *
                <input
                  ref={nameInputRef}
                  type="text"
                  value={customer.name}
                  onChange={e => updateCustomer('name', e.target.value)}
                  placeholder="Digite seu nome"
                  autoComplete="name"
                />
              </label>

              <label>
                CPF *
                <input
                  ref={cpfInputRef}
                  type="text"
                  value={customer.cpf}
                  onChange={e =>
                    updateCustomer('cpf', formatCpf(e.target.value))
                  }
                  placeholder="000.000.000-00"
                  inputMode="numeric"
                  maxLength={14}
                  aria-invalid={cpfHasError || (submitAttempted && !isValidCpf(customer.cpf))}
                  aria-describedby={cpfHasError ? 'cpf-error' : undefined}
                />
              </label>

              {cpfHasError && (
                <p id="cpf-error" className="cep-status error" aria-live="polite">
                  CPF inválido. Confira os números digitados.
                </p>
              )}

              <label>
                WhatsApp *
                <input
                  ref={phoneInputRef}
                  type="tel"
                  value={customer.phone}
                  onChange={e => updateCustomer('phone', e.target.value)}
                  placeholder="(21) 99999-9999"
                  autoComplete="tel"
                />
              </label>

              <h4>Endereço de entrega</h4>

              <label>
                CEP *
                <input
                  ref={cepInputRef}
                  type="text"
                  value={customer.cep}
                  onChange={e => handleCepChange(e.target.value)}
                  placeholder="00000-000"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={9}
                />
              </label>

              {cepStatus && (
                <p
                  className={`cep-status ${
                    cepStatus.includes('sucesso')
                      ? 'success'
                      : cepStatus.includes('Buscando')
                        ? 'loading'
                        : 'error'
                  }`}
                  aria-live="polite"
                >
                  {loadingCep && '⌛ '}
                  {cepStatus}
                </p>
              )}

              {loadingShipping && (
                <p className="cep-status loading" aria-live="polite">
                  ⌛ Calculando opções de frete...
                </p>
              )}

              {shippingError && !loadingShipping && (
                <p className="cep-status error" aria-live="polite">
                  {shippingError}
                </p>
              )}

              {shippingOptions.length > 0 && (
                <div className="shipping-options">
                  <h4>
                    Opções de entrega
                    {shippingWeightKg !== null
                      ? ` (${shippingWeightKg} kg)`
                      : ''}
                  </h4>

                  {shippingOptions.map(option => {
                    const checked = selectedShippingMethod === option.id
                    return (
                      <label
                        key={option.id}
                        className={`shipping-option ${checked ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="shippingMethod"
                          value={option.id}
                          checked={checked}
                          onChange={() => setSelectedShippingMethod(option.id)}
                        />
                        <div>
                          <b>
                            {option.label} — {brl(option.price)}
                          </b>
                          <small>{option.deliveryDays}</small>
                          {option.note && <p>{option.note}</p>}
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}

              <label>
                Rua ou avenida *
                <input
                  ref={addressInputRef}
                  type="text"
                  value={customer.address}
                  onChange={e => updateCustomer('address', e.target.value)}
                  placeholder="Nome da rua ou avenida"
                  autoComplete="street-address"
                />
              </label>

              <div className="checkout-grid">
                <label>
                  Número *
                  <input
                    ref={numberInputRef}
                    type="text"
                    value={customer.number}
                    onChange={e => updateCustomer('number', e.target.value)}
                    placeholder="Nº"
                  />
                </label>

                <label>
                  Complemento
                  <input
                    type="text"
                    value={customer.complement}
                    onChange={e => updateCustomer('complement', e.target.value)}
                    placeholder="Apto, bloco..."
                  />
                </label>
              </div>

              <label>
                Bairro *
                <input
                  ref={neighborhoodInputRef}
                  type="text"
                  value={customer.neighborhood}
                  onChange={e =>
                    updateCustomer('neighborhood', e.target.value)
                  }
                  placeholder="Seu bairro"
                  autoComplete="address-level3"
                />
              </label>

              <label>
                Cidade *
                <input
                  ref={cityInputRef}
                  type="text"
                  value={customer.city}
                  onChange={e => updateCustomer('city', e.target.value)}
                  placeholder="Sua cidade"
                  autoComplete="address-level2"
                />
              </label>

              <label>
                Estado *
                <input
                  ref={stateInputRef}
                  type="text"
                  value={customer.state}
                  onChange={e =>
                    updateCustomer('state', e.target.value.toUpperCase())
                  }
                  placeholder="UF"
                  maxLength={2}
                  autoComplete="address-level1"
                />
              </label>

              <label>
                Ponto de referência
                <input
                  type="text"
                  value={customer.reference}
                  onChange={e => updateCustomer('reference', e.target.value)}
                  placeholder="Próximo a..."
                />
              </label>

              <div className="checkout-payment">
                <strong>Pagamento via PicPay</strong>

                <label>
                  Como prefere pagar no PicPay?
                  <select
                    value={paymentMethod}
                    onChange={e =>
                      setPaymentMethod(e.target.value as PicPayMethod)
                    }
                  >
                    <option value="Pix">Pix (pelo banco ou PicPay)</option>
                    <option value="Cartão de crédito">Cartão de crédito</option>
                    <option value="Cartão de débito">Cartão de débito</option>
                  </select>
                </label>

                {paymentMethod === 'Cartão de crédito' && (
                  <label>
                    Parcelamento (a confirmar na cobrança do PicPay)
                    <select
                      value={installments}
                      onChange={e => setInstallments(e.target.value)}
                    >
                      <option value="1x">1x (à vista)</option>
                      <option value="2x">2x</option>
                      <option value="3x">3x</option>
                    </select>
                  </label>
                )}

                <p>
                  Chave Pix da loja: <strong>{PIX_KEY}</strong>. Ao enviar
                  pelo WhatsApp, a loja confirma a disponibilidade e o frete
                  e envia as instruções de pagamento via PicPay (você pode
                  pagar usando seu banco ou PicPay).
                </p>
              </div>

              <button
                type="submit"
                className="solar-button"
                disabled={
                  loadingCep ||
                  loadingShipping ||
                  lines.length === 0 ||
                  submitting
                }
              >
                {submitting
                  ? 'Registrando pedido...'
                  : 'Enviar pedido pelo WhatsApp'}
              </button>

              {submitAttempted && missingFields.length > 0 && (
                <div
                  className="cep-status error"
                  role="alert"
                  aria-live="polite"
                >
                  <strong>Preencha antes de enviar:</strong>{' '}
                  {missingFields.join(', ')}.
                </div>
              )}
            </form>

            <button type="button" className="link" onClick={clearCart}>
              Esvaziar sacola
            </button>
          </>
        )}
      </aside>
    </>
  )
}