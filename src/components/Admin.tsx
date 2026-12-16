import { useEffect, useMemo, useState } from 'react'
import React from 'react'
import { useStore, brl, stockKey } from '../store-helpers'
import type { Product, Color, OrderStatus } from '../store'
import AdminCustomers from '../pages/AdminCustomers'
import HeroLooksManager from '../components/HeroLooksManager'
import {
  getCategories,
  createCategory,
  deleteCategory,
} from '../services/categories'
import type { Category } from '../services/categories'
import { adminLogin } from '../services/auth'
import { uploadProductImage } from '../services/products'
import {
  createFinancialEntry,
  deleteFinancialEntry,
  getFinancialEntries,
  type FinanceCategory,
  type FinanceType,
  type FinancialEntry,
} from '../services/finance'
import '../Catalog.css'
import './Admin.css'

const LOGO_SRC = '/logo.webp'

const empty = {
  id: '',
  name: '',
  price: '',
  description: '',
  category: '',
  image: '',
  images: [] as string[],
  sizeGuide: '',
  colors: '',
  sizes: 'P, M, G',
  stock: {} as Record<string, string>,
}

const MAX_IMAGES = 5

type AdminTab =
  | 'visao-geral'
  | 'financeiro'
  | 'pedidos'
  | 'produtos'
  | 'arara-inicial'
  | 'clientes'
  | 'relatorios'

type AdminProps = {
  onBackToStore?: () => void
}

const statusLabels: Record<OrderStatus, string> = {
  aguardando_confirmacao: 'Aguardando confirmação',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_preparacao: 'Em preparação',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

const financeCategoryLabels: Record<FinanceCategory, string> = {
  venda: 'Venda avulsa',
  mercadoria: 'Compra de mercadorias',
  embalagem: 'Embalagens',
  frete: 'Fretes',
  outros: 'Outras despesas',
}

const todayISO = () => new Date().toISOString().slice(0, 10)

function getProductStockTotal(product: Product): number {
  return Object.values(product.stock ?? {}).reduce(
    (sum, quantity) => sum + Number(quantity || 0),
    0
  )
}

function parseColors(value: string): Color[] {
  return value
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => {
      const [name, hex] = s.split(':')

      return {
        name: name.trim(),
        hex: (hex || '#999999').trim(),
      }
    })
}

export default function Admin({ onBackToStore }: AdminProps) {
  const {
    products,
    saveProduct,
    removeProduct,
    orders,
    loadAllOrders,
    updateOrderStatus,
    removeOrder,
    isAdminAuthenticated,
    setAdminSession,
    logoutAdmin,
  } = useStore()

  // CATEGORIAS DA API
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoaded, setCategoriesLoaded] = useState(false)
  const [newCategoryOpen, setNewCategoryOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState(false)

  // LOGIN
  const [ok, setOk] = useState(
    () =>
      isAdminAuthenticated ||
      Boolean(sessionStorage.getItem('sm-admin-token'))
  )
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')

  useEffect(() => {
    if (
      isAdminAuthenticated ||
      sessionStorage.getItem('sm-admin-token')
    ) {
      setOk(true)
    }
  }, [isAdminAuthenticated])

  useEffect(() => {
    const hasAdminToken = Boolean(sessionStorage.getItem('sm-admin-token'))
    if ((!ok && !isAdminAuthenticated && !hasAdminToken) || categoriesLoaded) {
      return
    }

    let active = true
    getCategories()
      .then(data => {
        if (!active) return
        setCategories(Array.isArray(data) ? data : [])
        setCategoriesLoaded(true)
      })
      .catch(error => {
        if (active) console.error('Erro ao carregar categorias:', error)
      })

    return () => {
      active = false
    }
  }, [ok, isAdminAuthenticated, categoriesLoaded])

  const handleCreateCategory = async () => {
    const cleanName = newCategoryName.trim()
    if (!cleanName) {
      alert('Digite o nome da nova categoria.')
      return
    }

    const existing = categories.find(
      c => c.name.toLowerCase() === cleanName.toLowerCase()
    )
    if (existing) {
      setF(current => ({ ...current, category: existing.id }))
      setNewCategoryName('')
      setNewCategoryOpen(false)
      return
    }

    setCreatingCategory(true)
    try {
      const created = await createCategory(cleanName)
      setCategories(prev => [...prev, created])
      setF(current => ({ ...current, category: created.id }))
      setNewCategoryName('')
      setNewCategoryOpen(false)
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível criar a categoria.'
      )
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleDeleteCategory = async (categoryId: string) => {
    const target = categories.find(c => c.id === categoryId)
    if (!target) return

    const hasProductsInCategory = products.some(
      p => p.category.toLowerCase() === target.name.toLowerCase()
    )
    if (hasProductsInCategory) {
      alert(
        `Existem produtos cadastrados na categoria "${target.name}". Altere ou remova esses produtos antes de apagar.`
      )
      return
    }

    if (!confirm(`Deseja apagar a categoria "${target.name}"?`)) {
      return
    }

    setDeletingCategory(true)
    try {
      await deleteCategory(categoryId)
      setCategories(prev => prev.filter(c => c.id !== categoryId))
      setF(current => ({
        ...current,
        category: current.category === categoryId ? '' : current.category,
      }))
      alert('Categoria apagada com sucesso!')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível apagar a categoria.'
      )
    } finally {
      setDeletingCategory(false)
    }
  }

  const [f, setF] = useState(empty)
  const [formOpen, setFormOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<AdminTab>('visao-geral')
  const [uploading, setUploading] = useState(false)

  // FINANCEIRO (MYSQL VIA API)
  const [financeEntries, setFinanceEntries] = useState<FinancialEntry[]>([])
  const [financeLoading, setFinanceLoading] = useState(false)
  const [financeSubmitting, setFinanceSubmitting] = useState(false)
  const [financeError, setFinanceError] = useState('')
  const [entryType, setEntryType] = useState<FinanceType>('saida')
  const [entryCategory, setEntryCategory] =
    useState<FinanceCategory>('mercadoria')
  const [entryDescription, setEntryDescription] = useState('')
  const [entryAmount, setEntryAmount] = useState('')
  const [entryDate, setEntryDate] = useState(todayISO)
  const [financeFilter, setFinanceFilter] = useState<'todos' | FinanceType>(
    'todos'
  )

  const [ordersLoaded, setOrdersLoaded] = useState(false)
  const [financeLoaded, setFinanceLoaded] = useState(false)

  const loadFinanceEntries = async () => {
    setFinanceLoading(true)
    setFinanceError('')
    try {
      const data = await getFinancialEntries()
      setFinanceEntries(Array.isArray(data) ? data : [])
      setFinanceLoaded(true)
    } catch (error) {
      setFinanceError(
        error instanceof Error
          ? error.message
          : 'Erro ao carregar movimentações financeiras.'
      )
    } finally {
      setFinanceLoading(false)
    }
  }

  // CARREGAR PEDIDOS E FINANCEIRO DO BACKEND (SEM DUPLICAR A CADA TROCA DE ABA)
  useEffect(() => {
    const hasAdminToken = Boolean(sessionStorage.getItem('sm-admin-token'))
    if (!ok && !isAdminAuthenticated && !hasAdminToken) return

    const needsOrders =
      activeTab === 'pedidos' ||
      activeTab === 'visao-geral' ||
      activeTab === 'financeiro' ||
      activeTab === 'relatorios'

    if (needsOrders && !ordersLoaded) {
      loadAllOrders()
        .then(() => setOrdersLoaded(true))
        .catch(error => {
          console.error('Erro ao carregar pedidos:', error)
        })
    }

    const needsFinance =
      activeTab === 'financeiro' || activeTab === 'relatorios'

    if (needsFinance && !financeLoaded) {
      loadFinanceEntries()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, isAdminAuthenticated, activeTab, ordersLoaded, financeLoaded])

  // FILTROS
  const [productSearch, setProductSearch] = useState('')
  const [onlyLowStock, setOnlyLowStock] = useState(false)
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    'todos' | OrderStatus
  >('todos')

  const parsedColors = useMemo(() => parseColors(f.colors), [f.colors])

  const parsedSizes = useMemo(
    () =>
      f.sizes
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    [f.sizes]
  )

  const galleryImages =
    f.images.length > 0 ? f.images : f.image ? [f.image] : []

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [orders]
  )

  // INDICADORES DA LOJA
  const paidOrders = useMemo(
    () =>
      orders.filter(order =>
        ['pago', 'em_preparacao', 'enviado', 'entregue'].includes(
          order.status
        )
      ),
    [orders]
  )

  const confirmedRevenue = useMemo(
    () =>
      paidOrders.reduce(
        (total, order) => total + Number(order.total || 0),
        0
      ),
    [paidOrders]
  )

  const manualIncome = useMemo(
    () =>
      financeEntries
        .filter(item => item.type === 'entrada')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [financeEntries]
  )

  const manualExpenses = useMemo(
    () =>
      financeEntries
        .filter(item => item.type === 'saida')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [financeEntries]
  )

  const totalFinanceIncome = confirmedRevenue + manualIncome
  const netFinanceBalance = totalFinanceIncome - manualExpenses

  const expensesByCategory = useMemo(() => {
    const totals: Record<FinanceCategory, number> = {
      venda: 0,
      mercadoria: 0,
      embalagem: 0,
      frete: 0,
      outros: 0,
    }

    for (const item of financeEntries) {
      if (item.type === 'saida') {
        totals[item.category] =
          (totals[item.category] || 0) + Number(item.amount || 0)
      }
    }

    return (Object.keys(totals) as FinanceCategory[])
      .map(category => ({
        category,
        label: financeCategoryLabels[category],
        amount: totals[category],
      }))
      .filter(entry => entry.amount > 0)
      .sort((a, b) => b.amount - a.amount)
  }, [financeEntries])

  const stockChartItems = useMemo(() => {
    return products
      .map(product => ({
        id: product.id,
        name: product.name,
        category: product.category || 'Sem categoria',
        qty: getProductStockTotal(product),
      }))
      .sort((a, b) => a.qty - b.qty)
  }, [products])

  const maxStockItem = useMemo(() => {
    return Math.max(1, ...stockChartItems.map(item => item.qty))
  }, [stockChartItems])

  const maxCashflowValue = useMemo(() => {
    return Math.max(
      1,
      totalFinanceIncome,
      manualExpenses,
      Math.abs(netFinanceBalance)
    )
  }, [totalFinanceIncome, manualExpenses, netFinanceBalance])

  const filteredFinanceEntries = useMemo(() => {
    if (financeFilter === 'todos') return financeEntries
    return financeEntries.filter(item => item.type === financeFilter)
  }, [financeEntries, financeFilter])

  const averageTicket = useMemo(
    () =>
      paidOrders.length > 0 ? confirmedRevenue / paidOrders.length : 0,
    [confirmedRevenue, paidOrders.length]
  )

  const pendingOrders = useMemo(
    () =>
      orders.filter(order =>
        ['aguardando_confirmacao', 'aguardando_pagamento'].includes(
          order.status
        )
      ),
    [orders]
  )

  const totalStock = useMemo(
    () => products.reduce((total, p) => total + getProductStockTotal(p), 0),
    [products]
  )

  const lowStockProducts = useMemo(
    () => products.filter(p => getProductStockTotal(p) <= 5),
    [products]
  )

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase()

    return products.filter(p => {
      const matchesQuery =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)

      const matchesStock = !onlyLowStock || getProductStockTotal(p) <= 5

      return matchesQuery && matchesStock
    })
  }, [products, productSearch, onlyLowStock])

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase()

    return sortedOrders.filter(order => {
      const matchesStatus =
        orderStatusFilter === 'todos' || order.status === orderStatusFilter

      const orderCode = (order.code || order.id).toLowerCase()

      const matchesQuery =
        !query ||
        orderCode.includes(query) ||
        order.id.toLowerCase().includes(query) ||
        (order.customer?.name ?? '').toLowerCase().includes(query) ||
        (order.customer?.phone ?? '').toLowerCase().includes(query)

      return matchesStatus && matchesQuery
    })
  }, [sortedOrders, orderSearch, orderStatusFilter])

  const recentOrders = sortedOrders.slice(0, 5)

  const handleBackToStore = () => {
    if (onBackToStore) {
      onBackToStore()
    } else {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      )
    }
  }

  const handleAdminLogout = () => {
    logoutAdmin()
    setOk(false)
    setOrdersLoaded(false)
    setFinanceLoaded(false)
    setEmail('')
    setPw('')
    handleBackToStore()
  }

  const handleLogin = async () => {
    if (!email.trim() || !pw.trim()) {
      alert('Informe seu e-mail e sua senha.')
      return
    }

    try {
      await adminLogin(email.trim(), pw)
      setAdminSession(true)
      setOk(true)
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível realizar o login.'
      )
    }
  }

  const handleCreateFinanceEntry = async (e: React.FormEvent) => {
    e.preventDefault()

    const parsedAmount = Number(entryAmount.replace(',', '.'))

    if (!entryDescription.trim()) {
      alert('Informe a descrição da movimentação.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      alert('Informe um valor válido maior que zero.')
      return
    }

    setFinanceSubmitting(true)
    try {
      const created = await createFinancialEntry({
        type: entryType,
        category: entryCategory,
        description: entryDescription.trim(),
        amount: parsedAmount,
        date: entryDate || todayISO(),
      })

      setFinanceEntries(prev => [created, ...prev])
      setEntryDescription('')
      setEntryAmount('')
      setEntryDate(todayISO())
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar a movimentação.'
      )
    } finally {
      setFinanceSubmitting(false)
    }
  }

  const handleDeleteFinanceEntry = async (entry: FinancialEntry) => {
    if (
      !confirm(
        `Excluir "${entry.description}" (${brl(Number(entry.amount || 0))})?`
      )
    ) {
      return
    }

    try {
      await deleteFinancialEntry(entry.id)
      setFinanceEntries(prev => prev.filter(item => item.id !== entry.id))
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir a movimentação.'
      )
    }
  }

  // TELA DE LOGIN
  if (!ok) {
    return (
      <div className="admin-login-wrapper">
        <div className="admin-login-box">
          <div className="admin-logo-wrap">
            <img src={LOGO_SRC} alt="Solar Move Moda Fitness" />
          </div>

          <span className="solar-highlight">SOLAR MOVE</span>

          <h2>Área administrativa</h2>

          <p>Entre com seu e-mail e senha de administrador.</p>

          <input
            type="email"
            placeholder="Digite seu e-mail"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleLogin()
            }}
          />

          <input
            type="password"
            placeholder="Digite sua senha"
            value={pw}
            onChange={e => setPw(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleLogin()
            }}
          />

          <button
            type="button"
            className="solar-button"
            onClick={handleLogin}
          >
            Entrar no painel
          </button>

          <button
            type="button"
            className="link"
            onClick={handleBackToStore}
          >
            ← Voltar à loja
          </button>
        </div>
      </div>
    )
  }

  // EDITAR PRODUTO
  const edit = (p: Product) => {
    const images = p.images?.length
      ? p.images
      : p.image
        ? [p.image]
        : []

    setF({
      id: p.id,
      name: p.name,
      price: String(p.price),
      description: p.description,
      category:
        categories.find(category => category.name === p.category)?.id ?? '',
      image: p.image,
      images,
      sizeGuide: p.sizeGuide ?? '',
      colors: p.colors.map(c => `${c.name}:${c.hex}`).join(', '),
      sizes: p.sizes.join(', '),
      stock: Object.fromEntries(
        Object.entries(p.stock ?? {}).map(([key, quantity]) => [
          key,
          String(quantity),
        ])
      ),
    })

    setNewCategoryOpen(false)
    setNewCategoryName('')
    setFormOpen(true)
    setActiveTab('produtos')

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // ATUALIZAR ESTOQUE
  const updateStock = (key: string, value: string) => {
    setF(current => ({
      ...current,
      stock: {
        ...current.stock,
        [key]: value,
      },
    }))
  }

  // REMOVER FOTO
  const removeImage = (index: number) => {
    const updatedImages = galleryImages.filter((_, i) => i !== index)

    setF(current => ({
      ...current,
      images: updatedImages,
      image: updatedImages[0] ?? '',
    }))
  }

  // CADASTRAR OU ATUALIZAR PRODUTO PELA API
  const submit = async () => {
    const price = Number(f.price.replace(',', '.'))

    if (!f.name.trim() || !Number.isFinite(price) || price <= 0) {
      alert('Informe um nome e um preço válido.')
      return
    }

    if (!f.category) {
      alert('Selecione uma categoria.')
      return
    }

    const selectedCategory = categories.find(
      category => category.id === f.category
    )

    if (!selectedCategory) {
      alert('A categoria selecionada não foi encontrada.')
      return
    }

    const finalImages = galleryImages.filter(Boolean)

    if (finalImages.length === 0) {
      alert('Adicione pelo menos uma foto do produto.')
      return
    }

    if (parsedColors.length === 0 || parsedSizes.length === 0) {
      alert('Informe pelo menos uma cor e um tamanho.')
      return
    }

    const stock: Record<string, number> = {}

    for (const color of parsedColors) {
      for (const size of parsedSizes) {
        const key = stockKey(color.name, size)
        const rawValue = f.stock[key] ?? '0'
        const quantity = Number(rawValue)

        if (
          rawValue.trim() === '' ||
          !Number.isInteger(quantity) ||
          quantity < 0
        ) {
          alert(`Informe um estoque válido para ${color.name} / ${size}.`)
          return
        }

        stock[key] = quantity
      }
    }

    const old = products.find(p => p.id === f.id)

    try {
      const saved = await saveProduct(
        {
          id: f.id || `p${Date.now()}`,
          name: f.name.trim(),
          price,
          description: f.description.trim(),
          category: selectedCategory.name,
          image: finalImages[0],
          images: finalImages,
          sizeGuide: f.sizeGuide.trim(),
          reviews: old?.reviews ?? [],
          sizes: parsedSizes,
          colors: parsedColors,
          stock,
        },
        selectedCategory.id
      )

      if (!saved) return

      setF(empty)
      setFormOpen(false)

      alert(
        old
          ? 'Produto atualizado com sucesso!'
          : 'Produto adicionado à loja!'
      )
    } catch (error) {
      console.error('Erro ao salvar produto:', error)

      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o produto.'
      )
    }
  }

  // COMPRIMIR IMAGEM
  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Selecione apenas arquivos de imagem.'))
        return
      }

      const reader = new FileReader()

      reader.onload = () => {
        const img = new Image()

        img.onload = () => {
          const canvas = document.createElement('canvas')

          const maxWidth = 700
          const maxHeight = 900

          const scale = Math.min(
            maxWidth / img.width,
            maxHeight / img.height,
            1
          )

          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)

          const ctx = canvas.getContext('2d')

          if (!ctx) {
            reject(new Error('Não foi possível processar a imagem.'))
            return
          }

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

          canvas.toBlob(
            blob => {
              if (!blob) {
                reject(new Error('Não foi possível comprimir a imagem.'))
                return
              }

              const compressedFile = new File(
                [blob],
                `${file.name.replace(/\.[^/.]+$/, '')}.jpg`,
                { type: 'image/jpeg' }
              )

              resolve(compressedFile)
            },
            'image/jpeg',
            0.75
          )
        }

        img.onerror = () => {
          reject(new Error('Não foi possível carregar uma das imagens.'))
        }

        img.src = String(reader.result)
      }

      reader.onerror = () => {
        reject(new Error('Erro ao ler uma das imagens.'))
      }

      reader.readAsDataURL(file)
    })
  }

  // ENVIAR VÁRIAS FOTOS PARA O CLOUDINARY
  const uploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    const availableSlots = MAX_IMAGES - galleryImages.length

    if (availableSlots <= 0) {
      alert(
        `Você pode adicionar no máximo ${MAX_IMAGES} fotos por produto.`
      )
      return
    }

    const selectedFiles = Array.from(files).slice(0, availableSlots)

    if (files.length > availableSlots) {
      alert(
        `Foram selecionadas mais fotos do que o permitido. Serão adicionadas apenas ${availableSlots}.`
      )
    }

    setUploading(true)

    try {
      const uploadedUrls: string[] = []

      for (const file of selectedFiles) {
        const compressedFile = await compressImage(file)
        const imageUrl = await uploadProductImage(compressedFile)
        uploadedUrls.push(imageUrl)
      }

      setF(current => {
        const currentImages =
          current.images.length > 0
            ? current.images
            : current.image
              ? [current.image]
              : []

        const updatedImages = [...currentImages, ...uploadedUrls].slice(
          0,
          MAX_IMAGES
        )

        return {
          ...current,
          images: updatedImages,
          image: updatedImages[0] ?? '',
        }
      })

      alert('Fotos enviadas com sucesso!')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível enviar as imagens.'
      )
    } finally {
      setUploading(false)
    }
  }

  // ATUALIZAR STATUS DO PEDIDO
  const changeStatus = async (id: string, status: OrderStatus) => {
    const updated = await updateOrderStatus(id, status)

    if (!updated) {
      alert('Não foi possível atualizar o pedido. Verifique o estoque.')
    }
  }

  // EXCLUIR PEDIDO
  const deleteOrder = async (id: string, label?: string) => {
    if (!confirm(`Deseja excluir o pedido ${label || id}?`)) {
      return
    }

    try {
      const removed = await removeOrder(id)

      if (removed === false) {
        alert('Não foi possível excluir o pedido.')
        return
      }

      await loadAllOrders()
      setOrdersLoaded(true)
      alert('Pedido excluído com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir pedido:', error)
      alert(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir o pedido.'
      )
    }
  }

  // MENU ADMINISTRATIVO
  const menuItems: {
    id: AdminTab
    label: string
    count?: number
  }[] = [
    { id: 'visao-geral', label: 'Visão geral' },
    { id: 'financeiro', label: 'Financeiro' },
    {
      id: 'pedidos',
      label: 'Pedidos',
      count: orders.length,
    },
    {
      id: 'produtos',
      label: 'Produtos e estoque',
      count: products.length,
    },
    { id: 'arara-inicial', label: 'Arara inicial' },
    { id: 'clientes', label: 'Clientes' },
    { id: 'relatorios', label: 'Relatórios' },
  ]

  const totalCombinations = parsedColors.length * parsedSizes.length

  return (
    <main className="admin wide">
      <div className="admin-shell">
        {/* MENU LATERAL */}
        <aside className="admin-sidebar">
          <div className="admin-sidebar-brand">
            <div className="admin-logo-wrap">
              <img src={LOGO_SRC} alt="Solar Move Moda Fitness" />
            </div>

            <div>
              <strong>SOLAR MOVE</strong>
              <small>MODA FITNESS</small>
            </div>
          </div>

          <span className="admin-sidebar-label">Gerenciamento</span>

          <nav className="admin-sidebar-nav">
            {menuItems.map(item => (
              <button
                type="button"
                key={item.id}
                className={activeTab === item.id ? 'active' : ''}
                onClick={() => {
                  setActiveTab(item.id)
                  setFormOpen(false)
                  setF(empty)
                }}
              >
                <span>{item.label}</span>

                {item.count !== undefined && <small>{item.count}</small>}
              </button>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <button
              type="button"
              className="ghost"
              onClick={handleBackToStore}
            >
              ← Voltar para a loja
            </button>

            <button
              type="button"
              className="ghost"
              onClick={handleAdminLogout}
            >
              Sair do painel
            </button>
          </div>
        </aside>

        {/* CONTEÚDO PRINCIPAL */}
        <section className="admin-main">
          {/* VISÃO GERAL */}
          {activeTab === 'visao-geral' && (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>

                  <h2>Visão geral</h2>

                  <p>
                    Acompanhe os principais números e pendências da loja.
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    className="solar-button"
                    onClick={() => {
                      setActiveTab('produtos')
                      setF(empty)
                      setFormOpen(true)
                    }}
                  >
                    + Novo produto
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    onClick={handleBackToStore}
                  >
                    Ver loja →
                  </button>
                </div>
              </div>

              <div className="admin-metric-grid">
                <article className="admin-metric-card">
                  <span>Faturamento confirmado</span>
                  <strong>{brl(confirmedRevenue)}</strong>
                  <small>
                    {paidOrders.length} pedido(s) pago(s) ou concluído(s)
                  </small>
                </article>

                <article className="admin-metric-card">
                  <span>Ticket médio</span>
                  <strong>{brl(averageTicket)}</strong>
                  <small>Média por pedido confirmado</small>
                </article>

                <article className="admin-metric-card">
                  <span>Aguardando atendimento</span>
                  <strong>{pendingOrders.length}</strong>
                  <small>De {orders.length} pedido(s) no total</small>
                </article>

                <article className="admin-metric-card">
                  <span>Produtos e estoque</span>
                  <strong>{products.length}</strong>
                  <small>{totalStock} unidade(s) disponíveis</small>
                </article>
              </div>

              <div className="admin-content-card">
                <div className="admin-section-heading">
                  <h3>Pedidos recentes</h3>

                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setActiveTab('pedidos')}
                  >
                    Ver todos ({orders.length})
                  </button>
                </div>

                {recentOrders.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhum pedido registrado até o momento.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Pedido</th>
                          <th>Cliente</th>
                          <th>Data</th>
                          <th>Valor</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentOrders.map(order => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.code || order.id}</strong>
                            </td>
                            <td>{order.customer?.name || 'Cliente'}</td>
                            <td>
                              {new Date(order.createdAt).toLocaleDateString(
                                'pt-BR'
                              )}
                            </td>
                            <td>
                              <strong>{brl(Number(order.total || 0))}</strong>
                            </td>
                            <td>
                              <span className="admin-status-badge">
                                {statusLabels[order.status]}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-content-card">
                <div className="admin-section-heading">
                  <h3>Atenção ao estoque (≤ 5 unidades)</h3>

                  <button
                    type="button"
                    className="ghost"
                    onClick={() => {
                      setActiveTab('produtos')
                      setOnlyLowStock(true)
                    }}
                  >
                    Ver produtos com estoque baixo
                  </button>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhum produto com estoque baixo no momento.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Produto</th>
                          <th>Categoria</th>
                          <th>Estoque total</th>
                          <th>Ação</th>
                        </tr>
                      </thead>

                      <tbody>
                        {lowStockProducts.map(product => (
                          <tr key={product.id}>
                            <td>
                              <strong>{product.name}</strong>
                            </td>
                            <td>{product.category || 'Sem categoria'}</td>
                            <td>{getProductStockTotal(product)}</td>
                            <td>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() => edit(product)}
                              >
                                Editar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* FINANCEIRO */}
          {activeTab === 'financeiro' && (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Financeiro</h2>
                  <p>
                    Controle entradas, saídas, faturamento de pedidos e saldo líquido.
                  </p>
                </div>

                <button
                  type="button"
                  className="ghost"
                  onClick={() => loadFinanceEntries()}
                  disabled={financeLoading}
                >
                  {financeLoading ? 'Atualizando...' : 'Atualizar'}
                </button>
              </div>

              <div className="admin-metric-grid">
                <article className="admin-metric-card">
                  <span>Entradas totais</span>
                  <strong>{brl(totalFinanceIncome)}</strong>
                  <small>
                    Pedidos ({brl(confirmedRevenue)}) + Avulsas ({brl(manualIncome)})
                  </small>
                </article>

                <article className="admin-metric-card">
                  <span>Saídas registradas</span>
                  <strong>{brl(manualExpenses)}</strong>
                  <small>Despesas e compras cadastradas</small>
                </article>

                <article className="admin-metric-card">
                  <span>Saldo líquido</span>
                  <strong>{brl(netFinanceBalance)}</strong>
                  <small>Entradas menos saídas</small>
                </article>

                <article className="admin-metric-card">
                  <span>Movimentações</span>
                  <strong>{financeEntries.length}</strong>
                  <small>Registros manuais no financeiro</small>
                </article>
              </div>

              <div className="admin-content-card">
                <h3>Nova movimentação</h3>

                <form
                  onSubmit={handleCreateFinanceEntry}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                    marginTop: 12,
                  }}
                >
                  <select
                    value={entryType}
                    onChange={e => setEntryType(e.target.value as FinanceType)}
                  >
                    <option value="entrada">Entrada</option>
                    <option value="saida">Saída</option>
                  </select>

                  <select
                    value={entryCategory}
                    onChange={e =>
                      setEntryCategory(e.target.value as FinanceCategory)
                    }
                  >
                    {(Object.keys(financeCategoryLabels) as FinanceCategory[]).map(
                      cat => (
                        <option key={cat} value={cat}>
                          {financeCategoryLabels[cat]}
                        </option>
                      )
                    )}
                  </select>

                  <input
                    type="text"
                    placeholder="Descrição"
                    value={entryDescription}
                    onChange={e => setEntryDescription(e.target.value)}
                  />

                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Valor (ex: 120,00)"
                    value={entryAmount}
                    onChange={e => setEntryAmount(e.target.value)}
                  />

                  <input
                    type="date"
                    value={entryDate}
                    onChange={e => setEntryDate(e.target.value)}
                  />

                  <button
                    type="submit"
                    className="solar-button"
                    disabled={financeSubmitting}
                  >
                    {financeSubmitting ? 'Salvando...' : 'Registrar'}
                  </button>
                </form>
              </div>

              <div className="admin-content-card">
                <div className="admin-section-heading">
                  <h3>Histórico de movimentações</h3>

                  <div style={{ display: 'flex', gap: 8 }}>
                    {(['todos', 'entrada', 'saida'] as const).map(filter => (
                      <button
                        key={filter}
                        type="button"
                        className={financeFilter === filter ? 'solar-button' : 'ghost'}
                        onClick={() => setFinanceFilter(filter)}
                      >
                        {filter === 'todos'
                          ? 'Todos'
                          : filter === 'entrada'
                            ? 'Entradas'
                            : 'Saídas'}
                      </button>
                    ))}
                  </div>
                </div>

                {financeError ? (
                  <div className="admin-empty-state">{financeError}</div>
                ) : financeLoading ? (
                  <div className="admin-empty-state">
                    Carregando movimentações...
                  </div>
                ) : filteredFinanceEntries.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhuma movimentação encontrada.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Data</th>
                          <th>Tipo</th>
                          <th>Categoria</th>
                          <th>Descrição</th>
                          <th>Valor</th>
                          <th>Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFinanceEntries.map(entry => (
                          <tr key={entry.id}>
                            <td>
                              {new Date(entry.date).toLocaleDateString('pt-BR')}
                            </td>
                            <td>
                              {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                            </td>
                            <td>
                              {financeCategoryLabels[entry.category] ??
                                entry.category}
                            </td>
                            <td>{entry.description}</td>
                            <td>
                              <strong>{brl(Number(entry.amount || 0))}</strong>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() => handleDeleteFinanceEntry(entry)}
                              >
                                Excluir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* PEDIDOS */}
          {activeTab === 'pedidos' && (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Pedidos</h2>
                  <p>Gerencie status e acompanhe os pedidos da loja.</p>
                </div>

                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    loadAllOrders()
                      .then(() => setOrdersLoaded(true))
                      .catch(error => {
                        console.error('Erro ao atualizar pedidos:', error)
                      })
                  }}
                >
                  Atualizar pedidos
                </button>
              </div>

              <div className="admin-content-card">
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginBottom: 16,
                  }}
                >
                  <input
                    type="text"
                    placeholder="Buscar por código, cliente ou telefone..."
                    value={orderSearch}
                    onChange={e => setOrderSearch(e.target.value)}
                  />

                  <select
                    value={orderStatusFilter}
                    onChange={e =>
                      setOrderStatusFilter(
                        e.target.value as 'todos' | OrderStatus
                      )
                    }
                  >
                    <option value="todos">Todos os status</option>
                    {(Object.keys(statusLabels) as OrderStatus[]).map(st => (
                      <option key={st} value={st}>
                        {statusLabels[st]}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhum pedido encontrado para o filtro selecionado.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Pedido</th>
                          <th>Cliente</th>
                          <th>Data</th>
                          <th>Total</th>
                          <th>Status</th>
                          <th>Ações</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredOrders.map(order => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.code || order.id}</strong>
                            </td>
                            <td>
                              <div>{order.customer?.name || 'Cliente'}</div>
                              <small>{order.customer?.phone || ''}</small>
                            </td>
                            <td>
                              {new Date(order.createdAt).toLocaleDateString(
                                'pt-BR'
                              )}
                            </td>
                            <td>
                              <strong>{brl(Number(order.total || 0))}</strong>
                            </td>
                            <td>
                              <select
                                value={order.status}
                                onChange={e =>
                                  changeStatus(
                                    order.id,
                                    e.target.value as OrderStatus
                                  )
                                }
                              >
                                {(Object.keys(statusLabels) as OrderStatus[]).map(
                                  st => (
                                    <option key={st} value={st}>
                                      {statusLabels[st]}
                                    </option>
                                  )
                                )}
                              </select>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() =>
                                  deleteOrder(order.id, order.code || order.id)
                                }
                              >
                                Excluir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* PRODUTOS E ESTOQUE */}
          {activeTab === 'produtos' && (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Produtos e estoque</h2>
                  <p>Cadastre, edite produtos, categorias e quantidades.</p>
                </div>

                <button
                  type="button"
                  className="solar-button"
                  onClick={() => {
                    setF(empty)
                    setFormOpen(prev => !prev)
                  }}
                >
                  {formOpen ? 'Fechar formulário' : '+ Novo produto'}
                </button>
              </div>

              {formOpen && (
                <div className="admin-content-card">
                  <h3>{f.id ? 'Editar produto' : 'Novo produto'}</h3>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 12,
                      marginTop: 12,
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Nome do produto"
                      value={f.name}
                      onChange={e => setF({ ...f, name: e.target.value })}
                    />

                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Preço (ex: 129.90)"
                      value={f.price}
                      onChange={e => setF({ ...f, price: e.target.value })}
                    />

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        value={f.category}
                        onChange={e =>
                          setF({ ...f, category: e.target.value })
                        }
                        style={{ flex: 1 }}
                      >
                        <option value="">Selecione uma categoria</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="ghost"
                        onClick={() => setNewCategoryOpen(prev => !prev)}
                      >
                        + Cat.
                      </button>

                      {f.category && (
                        <button
                          type="button"
                          className="ghost"
                          disabled={deletingCategory}
                          onClick={() => handleDeleteCategory(f.category)}
                        >
                          Excluir cat.
                        </button>
                      )}
                    </div>

                    {newCategoryOpen && (
                      <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
                        <input
                          type="text"
                          placeholder="Nome da nova categoria"
                          value={newCategoryName}
                          onChange={e => setNewCategoryName(e.target.value)}
                        />
                        <button
                          type="button"
                          className="solar-button"
                          disabled={creatingCategory}
                          onClick={handleCreateCategory}
                        >
                          {creatingCategory ? 'Criando...' : 'Salvar categoria'}
                        </button>
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder="Cores (ex: Preto:#111111, Terracota:#C86D51)"
                      value={f.colors}
                      onChange={e => setF({ ...f, colors: e.target.value })}
                    />

                    <input
                      type="text"
                      placeholder="Tamanhos (ex: P, M, G)"
                      value={f.sizes}
                      onChange={e => setF({ ...f, sizes: e.target.value })}
                    />

                    <input
                      type="text"
                      placeholder="Guia de medidas (opcional)"
                      value={f.sizeGuide}
                      onChange={e =>
                        setF({ ...f, sizeGuide: e.target.value })
                      }
                    />
                  </div>

                  <textarea
                    placeholder="Descrição do produto"
                    value={f.description}
                    onChange={e =>
                      setF({ ...f, description: e.target.value })
                    }
                    rows={3}
                    style={{ width: '100%', marginTop: 12 }}
                  />

                  <div style={{ marginTop: 12 }}>
                    <label>
                      Fotos do produto (até {MAX_IMAGES}):{' '}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploading}
                        onChange={e => uploadImages(e.target.files)}
                      />
                    </label>

                    {galleryImages.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 10,
                          flexWrap: 'wrap',
                          marginTop: 10,
                        }}
                      >
                        {galleryImages.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <img
                              src={url}
                              alt={`Foto ${idx + 1}`}
                              style={{
                                width: 64,
                                height: 80,
                                objectFit: 'cover',
                                borderRadius: 6,
                              }}
                            />
                            <button
                              type="button"
                              className="ghost"
                              onClick={() => removeImage(idx)}
                            >
                              Remover
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {totalCombinations > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <h4>
                        Estoque por variação ({totalCombinations}{' '}
                        combinações)
                      </h4>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fit, minmax(160px, 1fr))',
                          gap: 10,
                          marginTop: 8,
                        }}
                      >
                        {parsedColors.map(color =>
                          parsedSizes.map(size => {
                            const key = stockKey(color.name, size)
                            return (
                              <label key={key}>
                                {color.name} / {size}
                                <input
                                  type="number"
                                  min={0}
                                  value={f.stock[key] ?? '0'}
                                  onChange={e =>
                                    updateStock(key, e.target.value)
                                  }
                                />
                              </label>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="solar-button"
                      disabled={uploading}
                      onClick={submit}
                    >
                      {f.id ? 'Salvar alterações' : 'Cadastrar produto'}
                    </button>

                    <button
                      type="button"
                      className="ghost"
                      onClick={() => {
                        setF(empty)
                        setFormOpen(false)
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <div className="admin-content-card">
                <div className="admin-products-toolbar">
                  <input
                    type="text"
                    placeholder="Buscar produto ou categoria..."
                    value={productSearch}
                    onChange={e => setProductSearch(e.target.value)}
                  />

                  <div
                    className="admin-filter-pills"
                    role="group"
                    aria-label="Filtrar estoque"
                  >
                    <button
                      type="button"
                      className={`admin-filter-pill ${!onlyLowStock ? 'active' : ''}`}
                      onClick={() => setOnlyLowStock(false)}
                    >
                      Todos ({products.length})
                    </button>

                    <button
                      type="button"
                      className={`admin-filter-pill ${onlyLowStock ? 'active' : ''}`}
                      onClick={() => setOnlyLowStock(true)}
                    >
                      Estoque baixo · até 5 un. ({lowStockProducts.length})
                    </button>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhum produto encontrado.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Produto</th>
                          <th>Categoria</th>
                          <th>Preço</th>
                          <th>Estoque</th>
                          <th>Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map(product => (
                          <tr key={product.id}>
                            <td>
                              <strong>{product.name}</strong>
                            </td>
                            <td>{product.category || 'Sem categoria'}</td>
                            <td>{brl(Number(product.price || 0))}</td>
                            <td>{getProductStockTotal(product)}</td>
                            <td style={{ display: 'flex', gap: 8 }}>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() => edit(product)}
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() => removeProduct(product.id)}
                              >
                                Excluir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ARARA INICIAL */}
          {activeTab === 'arara-inicial' && (
            <div className="admin-content-card">
              <div className="admin-section-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Arara inicial</h2>
                  <p>
                    Adicione, edite ou remova os looks exibidos no banner inicial da loja.
                  </p>
                </div>
              </div>

              <HeroLooksManager />
            </div>
          )}

          {/* CLIENTES */}
          {activeTab === 'clientes' && (
            <div className="admin-content-card">
              <div className="admin-section-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Clientes</h2>
                  <p>Consulte os clientes cadastrados e o histórico de compras.</p>
                </div>
              </div>

              <AdminCustomers />
            </div>
          )}

          {/* RELATÓRIOS */}
          {activeTab === 'relatorios' && (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="solar-highlight">SOLAR MOVE</span>
                  <h2>Relatórios</h2>
                  <p>
                    Resumo de fluxo de caixa, despesas por categoria e estoque atual.
                  </p>
                </div>
              </div>

              <div className="admin-content-card">
                <h3>Fluxo de caixa</h3>
                <div className="admin-metric-grid" style={{ marginTop: 12 }}>
                  <article className="admin-metric-card">
                    <span>Entradas totais</span>
                    <strong>{brl(totalFinanceIncome)}</strong>
                    <small>
                      {Math.round(
                        (totalFinanceIncome / maxCashflowValue) * 100
                      )}
                      % da escala
                    </small>
                  </article>
                  <article className="admin-metric-card">
                    <span>Saídas totais</span>
                    <strong>{brl(manualExpenses)}</strong>
                    <small>
                      {Math.round((manualExpenses / maxCashflowValue) * 100)}%
                      da escala
                    </small>
                  </article>
                  <article className="admin-metric-card">
                    <span>Saldo líquido</span>
                    <strong>{brl(netFinanceBalance)}</strong>
                    <small>
                      {Math.round(
                        (Math.abs(netFinanceBalance) / maxCashflowValue) * 100
                      )}
                      % da escala
                    </small>
                  </article>
                </div>
              </div>

              <div className="admin-content-card">
                <h3>Saídas por categoria</h3>
                {expensesByCategory.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhuma saída registrada até o momento.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Categoria</th>
                          <th>Total gasto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expensesByCategory.map(item => (
                          <tr key={item.category}>
                            <td>{item.label}</td>
                            <td>
                              <strong>{brl(item.amount)}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-content-card">
                <h3>Estoque por produto</h3>
                {stockChartItems.length === 0 ? (
                  <div className="admin-empty-state">
                    Nenhum produto cadastrado.
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Produto</th>
                          <th>Categoria</th>
                          <th>Unidades</th>
                          <th>Nível relativo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stockChartItems.map(item => (
                          <tr key={item.id}>
                            <td>
                              <strong>{item.name}</strong>
                            </td>
                            <td>{item.category}</td>
                            <td>{item.qty}</td>
                            <td>
                              {Math.round((item.qty / maxStockItem) * 100)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
