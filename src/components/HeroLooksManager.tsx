import React, { useCallback, useEffect, useState } from 'react'
import {
  createHeroLook,
  deleteHeroLook,
  getHeroLooks,
  updateHeroLook,
  type HeroLookItem,
} from '../services/heroLooks'
import { uploadProductImage } from '../services/products'

const DEFAULT_LOOKS: HeroLookItem[] = [
  {
    name: 'Preto e Rosa',
    piece: 'Macaquinho',
    image: '/looks-otimizados/look-preto.webp',
    color: '#9BAA70',
  },
  {
    name: 'Marrom',
    piece: 'Short + top',
    image: '/looks-otimizados/look-marrom.webp',
    color: '#684438',
  },
  {
    name: 'Verde',
    piece: 'Top',
    image: '/looks-otimizados/look-verde.webp',
    color: '#172329',
  },
  {
    name: 'Branco',
    piece: 'Camisetas',
    image: '/looks-otimizados/look-branco.webp',
    color: '#DDA4C4',
  },
  {
    name: 'Preto e Bege',
    piece: 'Corta vento',
    image: '/looks-otimizados/look-casaco.webp',
    color: '#62B9C4',
  },
]

export default function HeroLooksManager() {
  const [looks, setLooks] = useState<HeroLookItem[]>(DEFAULT_LOOKS)
  const [usingDefaults, setUsingDefaults] = useState(true)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [piece, setPiece] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [color, setColor] = useState('#9BAA70')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingDefaultIndex, setEditingDefaultIndex] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getHeroLooks()
      if (Array.isArray(data) && data.length > 0) {
        setLooks(data)
        setUsingDefaults(false)
      } else {
        setLooks(DEFAULT_LOOKS)
        setUsingDefaults(true)
      }
    } catch {
      setLooks(DEFAULT_LOOKS)
      setUsingDefaults(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const timerId = window.setTimeout(() => {
      if (active) {
        void load()
      }
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timerId)
    }
  }, [load])

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setUploading(true)
      const url = await uploadProductImage(file)
      setImageUrl(url)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível enviar a foto.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setEditingDefaultIndex(null)
    setName('')
    setPiece('')
    setImageUrl('')
    setColor('#9BAA70')
  }

  const ensureDefaultsSaved = async (): Promise<HeroLookItem[]> => {
    if (!usingDefaults) return looks
    const savedList: HeroLookItem[] = []
    for (let i = 0; i < DEFAULT_LOOKS.length; i++) {
      const item = DEFAULT_LOOKS[i]
      const created = await createHeroLook({
        name: item.name,
        piece: item.piece,
        imageUrl: item.image,
        color: item.color,
        position: i,
      })
      savedList.push(created)
    }
    setLooks(savedList)
    setUsingDefaults(false)
    return savedList
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !piece.trim() || !imageUrl.trim()) {
      alert('Preencha o nome, a peça e tenha uma foto selecionada.')
      return
    }

    try {
      setSaving(true)
      if (editingId) {
        await updateHeroLook(editingId, {
          name,
          piece,
          imageUrl,
          color,
        })
      } else if (editingDefaultIndex !== null) {
        const savedDefaults = await ensureDefaultsSaved()
        const target = savedDefaults[editingDefaultIndex]
        if (target?.id) {
          await updateHeroLook(target.id, {
            name,
            piece,
            imageUrl,
            color,
          })
        }
      } else {
        await createHeroLook({
          name,
          piece,
          imageUrl,
          color,
          position: looks.length,
        })
      }

      resetForm()
      await load()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (item: HeroLookItem, index: number) => {
    if (item.id) {
      setEditingId(item.id)
      setEditingDefaultIndex(null)
    } else {
      setEditingId(null)
      setEditingDefaultIndex(index)
    }
    setName(item.name)
    setPiece(item.piece)
    setImageUrl(item.image)
    setColor(item.color || '#9BAA70')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (item: HeroLookItem, index: number) => {
    if (!confirm('Remover este look da arara inicial?')) return
    try {
      setSaving(true)
      if (item.id) {
        await deleteHeroLook(item.id)
      } else {
        const savedDefaults = await ensureDefaultsSaved()
        const target = savedDefaults[index]
        if (target?.id) {
          await deleteHeroLook(target.id)
        }
      }
      await load()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível remover o look.')
    } finally {
      setSaving(false)
    }
  }

  const isEditing = editingId !== null || editingDefaultIndex !== null

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gap: 12,
          padding: 16,
          border: '1px solid #e6e2d6',
          borderRadius: 10,
        }}
      >
        <strong>{isEditing ? 'Editar look da arara' : 'Novo look'}</strong>

        <label style={{ display: 'grid', gap: 4 }}>
          <small>Nome ou cor</small>
          <input
            placeholder="Ex.: Preto e Bege"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </label>

        <label style={{ display: 'grid', gap: 4 }}>
          <small>Peça</small>
          <input
            placeholder="Ex.: Corta vento"
            value={piece}
            onChange={e => setPiece(e.target.value)}
          />
        </label>

        <label style={{ display: 'grid', gap: 4 }}>
          <small>
            {isEditing ? 'Substituir foto do look' : 'Foto do look'}
          </small>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            disabled={uploading || saving}
            style={{ width: '100%', maxWidth: '100%' }}
          />
        </label>

        {uploading && <small>Enviando nova foto...</small>}

        {imageUrl && (
          <div style={{ display: 'grid', gap: 4 }}>
            <small style={{ color: '#464438' }}>Foto atual / prévia:</small>
            <img
              src={imageUrl}
              alt="Prévia do look"
              style={{ width: 84, height: 112, objectFit: 'cover', borderRadius: 8 }}
            />
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          <button
            type="submit"
            className="solar-button"
            disabled={uploading || saving}
          >
            {saving
              ? 'Salvando...'
              : isEditing
                ? 'Salvar alterações'
                : 'Adicionar look'}
          </button>
          {isEditing && (
            <button type="button" className="ghost" onClick={resetForm}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <div style={{ display: 'grid', gap: 10 }}>
        <strong>
          Looks na arara ({looks.length}){loading ? ' — atualizando...' : ''}
        </strong>

        {looks.map((item, index) => (
          <div
            key={item.id ?? `${item.name}-${index}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: 12,
              border: '1px solid #e6e2d6',
              borderRadius: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src={item.image}
                alt={item.name}
                style={{ width: 48, height: 64, objectFit: 'cover', borderRadius: 6 }}
              />
              <div>
                <div><strong>{item.name}</strong></div>
                <small style={{ color: '#464438' }}>{item.piece}</small>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="ghost"
                disabled={saving}
                onClick={() => handleEdit(item, index)}
              >
                Editar
              </button>
              <button
                type="button"
                className="ghost"
                disabled={saving}
                onClick={() => handleDelete(item, index)}
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}