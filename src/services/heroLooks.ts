import { apiRequest } from './api'

export type HeroLookItem = {
  id?: string
  name: string
  piece: string
  image: string
  color: string
  position?: number
}

type ApiHeroLook = {
  id: string
  name: string
  piece: string
  imageUrl: string
  color: string
  position: number
}

function optimizeLookImageUrl(url: string | undefined | null, width = 480): string {
  if (!url) return ''

  try {
    const parsed = new URL(url)
    if (!parsed.hostname.endsWith('res.cloudinary.com')) {
      return url
    }

    const uploadMarker = '/image/upload/'
    const markerIndex = parsed.pathname.indexOf(uploadMarker)
    if (markerIndex === -1) {
      return url
    }

    const afterUpload = parsed.pathname.slice(markerIndex + uploadMarker.length)
    const firstSegment = afterUpload.split('/')[0] || ''
    if (
      firstSegment.includes('f_auto') ||
      firstSegment.includes('q_auto') ||
      /(?:^|,)w_\d+/.test(firstSegment)
    ) {
      return url
    }

    const transformation = `f_auto,q_auto,w_${width},c_limit`
    parsed.pathname =
      parsed.pathname.slice(0, markerIndex + uploadMarker.length) +
      `${transformation}/` +
      afterUpload

    return parsed.toString()
  } catch {
    return url
  }
}

function mapApiHeroLook(item: ApiHeroLook): HeroLookItem {
  return {
    id: item.id,
    name: item.name,
    piece: item.piece,
    image: optimizeLookImageUrl(item.imageUrl, 480),
    color: item.color || '#9BAA70',
    position: item.position,
  }
}

export async function getHeroLooks(): Promise<HeroLookItem[]> {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 2500)

  try {
    const list = (await apiRequest('/hero-looks', {
      signal: controller.signal,
    })) as ApiHeroLook[] | null

    return Array.isArray(list) ? list.map(mapApiHeroLook) : []
  } catch {
    return []
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export async function createHeroLook(payload: {
  name: string
  piece: string
  imageUrl: string
  color: string
  position?: number
}): Promise<HeroLookItem> {
  const created = (await apiRequest('/hero-looks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })) as ApiHeroLook

  return mapApiHeroLook(created)
}

export async function updateHeroLook(
  id: string,
  payload: Partial<{
    name: string
    piece: string
    imageUrl: string
    color: string
    position: number
  }>,
): Promise<HeroLookItem> {
  const updated = (await apiRequest(`/hero-looks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })) as ApiHeroLook

  return mapApiHeroLook(updated)
}

export async function deleteHeroLook(id: string) {
  return apiRequest(`/hero-looks/${id}`, {
    method: 'DELETE',
  })
}