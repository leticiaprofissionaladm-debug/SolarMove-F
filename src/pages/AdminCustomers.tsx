import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'
import { brl } from '../store-helpers'
import React from 'react'

interface CustomerOrder {
  id: number | string
  total: number
  status: string
  createdAt: string
}

interface Customer {
  id: number | string
  name: string
  email: string
  phone?: string | null
  createdAt: string
  orders?: CustomerOrder[]
}

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Customer | null>(null)
  const [search, setSearch] = useState('')

  // CADASTRO DE NOVA CLIENTE PELO ADMIN
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  // EDIÇÃO DE CLIENTE EXISTENTE
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadCustomers() {
      try {
        setLoading(true)
        setError('')
        const data = await apiRequest('/users', {}, 'admin')
        if (!active) return
        const list = Array.isArray(data) ? data : data?.data || []
        setCustomers(list)
      } catch (err) {
        if (!active) return
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar as clientes.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadCustomers()

    return () => {
      active = false
    }
  }, [])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    const digitsOnly = search.replace(/\D/g, '')

    if (!query) return customers

    return customers.filter(customer => {
      const name = (customer.name || '').toLowerCase()
      const email = (customer.email || '').toLowerCase()
      const phoneText = (customer.phone || '').toLowerCase()
      const phoneDigits = (customer.phone || '').replace(/\D/g, '')

      const matchesText =
        name.includes(query) ||
        email.includes(query) ||
        phoneText.includes(query)

      const matchesPhoneDigits =
        digitsOnly.length > 0 && phoneDigits.includes(digitsOnly)

      return matchesText || matchesPhoneDigits
    })
  }, [customers, search])

  const openCreateForm = () => {
    cancelEditing()
    setShowCreateForm(true)
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setNewPassword('')
    setCreateError('')
    setFeedbackMessage('')
  }

  const cancelCreateForm = () => {
    setShowCreateForm(false)
    setNewName('')
    setNewEmail('')
    setNewPhone('')
    setNewPassword('')
    setCreateError('')
  }

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault()

    const cleanName = newName.trim()
    const cleanEmail = newEmail.trim().toLowerCase()
    const cleanPhone = newPhone.trim()
    const cleanPassword = newPassword

    if (!cleanName) {
      setCreateError('Informe o nome da cliente.')
      return
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setCreateError('Informe um e-mail válido.')
      return
    }

    if (cleanPassword.length < 8) {
      setCreateError('A senha inicial precisa ter pelo menos 8 caracteres.')
      return
    }

    setCreating(true)
    setCreateError('')
    setFeedbackMessage('')

    try {
      const createdResponse = await apiRequest(
        '/users',
        {
          method: 'POST',
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone || null,
            password: cleanPassword,
            role: 'CUSTOMER',
          }),
        },
        'admin'
      )

      const createdUser =
        createdResponse?.data && typeof createdResponse.data === 'object'
          ? createdResponse.data
          : createdResponse

      const newEntry: Customer = {
        id: createdUser?.id ?? `tmp-${Date.now()}`,
        name: createdUser?.name ?? cleanName,
        email: createdUser?.email ?? cleanEmail,
        phone:
          createdUser?.phone !== undefined
            ? createdUser.phone
            : cleanPhone || null,
        createdAt: createdUser?.createdAt ?? new Date().toISOString(),
        orders: createdUser?.orders ?? [],
      }

      setCustomers(prev => [newEntry, ...prev])
      setFeedbackMessage('Cliente cadastrada com sucesso!')
      cancelCreateForm()
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : 'Não foi possível cadastrar a cliente.'
      )
    } finally {
      setCreating(false)
    }
  }

  const startEditing = (customer: Customer) => {
    cancelCreateForm()
    setEditingCustomer(customer)
    setEditName(customer.name || '')
    setEditEmail(customer.email || '')
    setEditPhone(customer.phone || '')
    setEditError('')
    setFeedbackMessage('')
  }

  const cancelEditing = () => {
    setEditingCustomer(null)
    setEditName('')
    setEditEmail('')
    setEditPhone('')
    setEditError('')
  }

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return

    const cleanName = editName.trim()
    const cleanEmail = editEmail.trim().toLowerCase()
    const cleanPhone = editPhone.trim()

    if (!cleanName) {
      setEditError('Informe o nome da cliente.')
      return
    }

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setEditError('Informe um e-mail válido.')
      return
    }

    setSavingEdit(true)
    setEditError('')
    setFeedbackMessage('')

    try {
      const updatedResponse = await apiRequest(
        `/users/${editingCustomer.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone || null,
          }),
        },
        'admin'
      )

      const updatedUser =
        updatedResponse?.data && typeof updatedResponse.data === 'object'
          ? updatedResponse.data
          : updatedResponse

      setCustomers(prev =>
        prev.map(item =>
          String(item.id) === String(editingCustomer.id)
            ? {
                ...item,
                name: updatedUser?.name ?? cleanName,
                email: updatedUser?.email ?? cleanEmail,
                phone:
                  updatedUser?.phone !== undefined
                    ? updatedUser.phone
                    : cleanPhone || null,
              }
            : item
        )
      )

      if (selected && String(selected.id) === String(editingCustomer.id)) {
        setSelected(prev =>
          prev
            ? {
                ...prev,
                name: updatedUser?.name ?? cleanName,
                email: updatedUser?.email ?? cleanEmail,
                phone:
                  updatedUser?.phone !== undefined
                    ? updatedUser.phone
                    : cleanPhone || null,
              }
            : null
        )
      }

      setFeedbackMessage('Dados da cliente atualizados com sucesso!')
      cancelEditing()
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar os dados da cliente.'
      )
    } finally {
      setSavingEdit(false)
    }
  }

  if (loading) {
    return (
      <div className="admin-content-card">
        <div className="admin-empty-state">Carregando clientes...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="admin-content-card">
        <div className="admin-empty-state">{error}</div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="admin-page-heading">
        <div>
          <span className="solar-highlight">SOLAR MOVE</span>
          <h2>Clientes</h2>
          <p>
            {search.trim()
              ? `${filteredCustomers.length} de ${customers.length} ${
                  customers.length === 1
                    ? 'cliente cadastrada'
                    : 'clientes cadastradas'
                }`
              : `${customers.length} ${
                  customers.length === 1
                    ? 'cliente cadastrada'
                    : 'clientes cadastradas'
                }`}
          </p>
        </div>

        <button
          type="button"
          className="solar-button"
          onClick={openCreateForm}
          disabled={creating}
        >
          + Cadastrar cliente
        </button>
      </div>

      {feedbackMessage && (
        <div className="admin-content-card">
          <div className="admin-finance-positive">{feedbackMessage}</div>
        </div>
      )}

      {showCreateForm && (
        <div className="admin-content-card">
          <div className="admin-section-heading">
            <h3>Nova cliente</h3>
            <button
              type="button"
              className="ghost"
              onClick={cancelCreateForm}
              disabled={creating}
            >
              Cancelar
            </button>
          </div>

          <form
            onSubmit={handleCreateCustomer}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              marginTop: 14,
              alignItems: 'end',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Nome</label>
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="Nome completo"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>E-mail</label>
              <input
                type="email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                placeholder="cliente@email.com"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Telefone</label>
              <input
                type="text"
                value={newPhone}
                onChange={e => setNewPhone(e.target.value)}
                placeholder="(21) 99999-9999"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Senha inicial
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="submit"
                className="solar-button"
                disabled={creating}
                style={{ minHeight: 42 }}
              >
                {creating ? 'Cadastrando...' : 'Salvar cliente'}
              </button>
            </div>
          </form>

          {createError && (
            <p
              className="admin-finance-negative"
              style={{ marginTop: 12, marginBottom: 0 }}
            >
              {createError}
            </p>
          )}
        </div>
      )}

      {editingCustomer && (
        <div className="admin-content-card">
          <div className="admin-section-heading">
            <h3>Editar cadastro — {editingCustomer.name}</h3>
            <button
              type="button"
              className="ghost"
              onClick={cancelEditing}
              disabled={savingEdit}
            >
              Cancelar
            </button>
          </div>

          <form
            onSubmit={handleSaveCustomer}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              marginTop: 14,
              alignItems: 'end',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Nome</label>
              <input
                type="text"
                value={editName}
                onChange={e => setEditName(e.target.value)}
                placeholder="Nome completo"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>E-mail</label>
              <input
                type="email"
                value={editEmail}
                onChange={e => setEditEmail(e.target.value)}
                placeholder="cliente@email.com"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Telefone</label>
              <input
                type="text"
                value={editPhone}
                onChange={e => setEditPhone(e.target.value)}
                placeholder="(21) 99999-9999"
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="submit"
                className="solar-button"
                disabled={savingEdit}
                style={{ minHeight: 42 }}
              >
                {savingEdit ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </form>

          {editError && (
            <p
              className="admin-finance-negative"
              style={{ marginTop: 12, marginBottom: 0 }}
            >
              {editError}
            </p>
          )}
        </div>
      )}

      {customers.length === 0 ? (
        <div className="admin-content-card">
          <div className="admin-empty-state">
            Nenhuma cliente cadastrada até o momento.
          </div>
        </div>
      ) : (
        <div className="admin-content-card">
          <div
            style={{
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <input
              type="search"
              style={{ flex: '1 1 260px', maxWidth: 420 }}
              placeholder="Buscar por nome, e-mail ou telefone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                className="ghost"
                onClick={() => setSearch('')}
              >
                Limpar filtro
              </button>
            )}
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="admin-empty-state">
              Nenhuma cliente encontrada para &ldquo;{search}&rdquo;.
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Telefone</th>
                    <th>Cadastro</th>
                    <th>Pedidos</th>
                    <th>Total gasto</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map(customer => {
                    const ordersList = customer.orders ?? []
                    const totalSpent = ordersList.reduce(
                      (sum, order) => sum + Number(order.total || 0),
                      0
                    )

                    return (
                      <tr key={customer.id}>
                        <td>
                          <div>
                            <strong>{customer.name}</strong>
                          </div>
                          <small>{customer.email}</small>
                        </td>
                        <td>{customer.phone || '—'}</td>
                        <td>
                          {customer.createdAt
                            ? new Date(customer.createdAt).toLocaleDateString(
                                'pt-BR'
                              )
                            : '—'}
                        </td>
                        <td>{ordersList.length}</td>
                        <td>
                          <strong>{brl(totalSpent)}</strong>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="ghost"
                              onClick={() => startEditing(customer)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="ghost"
                              onClick={() => setSelected(customer)}
                            >
                              Ver pedidos
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selected && (
        <div className="admin-content-card">
          <div className="admin-section-heading">
            <h3>Histórico de compras — {selected.name}</h3>
            <button
              type="button"
              className="ghost"
              onClick={() => setSelected(null)}
            >
              Fechar
            </button>
          </div>

          {(selected.orders ?? []).length === 0 ? (
            <div className="admin-empty-state">
              Esta cliente ainda não realizou pedidos.
            </div>
          ) : (
            <div className="admin-finance-list">
              {(selected.orders ?? []).map(order => (
                <div className="admin-finance-row" key={order.id}>
                  <span>
                    <strong>Pedido #{order.id}</strong> ·{' '}
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('pt-BR')
                      : '—'}{' '}
                    ({order.status})
                  </span>
                  <strong>{brl(Number(order.total || 0))}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}