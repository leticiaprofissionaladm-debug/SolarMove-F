import React, { useEffect, useRef, useState } from 'react'
import './AccessibilityWidget.css'

export type FontScale = 'normal' | 'large' | 'xlarge'
export type SiteLang = 'pt' | 'en' | 'es'

export interface AccessibilitySettings {
  fontScale: FontScale
  highContrast: boolean
  readableSpacing: boolean
  highlightLinks: boolean
  reduceMotion: boolean
  darkMode: boolean
  dyslexiaFont: boolean
  strongFocus: boolean
  lang: SiteLang
}

interface VlibrasWidgetInstance {
  new (rootPath: string): unknown
}

declare global {
  interface Window {
    VLibras?: {
      Widget: VlibrasWidgetInstance
    }
    VLibrasWidget?: {
      initBtn?: HTMLElement | null
    }
  }
}

const STORAGE_KEY = 'solar_move_accessibility_v1'
const VLIBRAS_SCRIPT_ID = 'solarmove-vlibras-plugin-js'
const VLIBRAS_ROOT_ATTR = 'data-solarmove-vlibras-root'

const DEFAULT_SETTINGS: AccessibilitySettings = {
  fontScale: 'normal',
  highContrast: false,
  readableSpacing: false,
  highlightLinks: false,
  reduceMotion: false,
  darkMode: false,
  dyslexiaFont: false,
  strongFocus: false,
  lang: 'pt',
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function ensureVlibrasMount(): HTMLElement | null {
  let root = document.querySelector<HTMLElement>('[vw]')

  if (!root) {
    root = document.createElement('div')
    root.setAttribute('vw', '')
    root.setAttribute(VLIBRAS_ROOT_ATTR, 'true')
    root.className = 'enabled'

    const accessBtn = document.createElement('div')
    accessBtn.setAttribute('vw-access-button', '')
    accessBtn.className = 'active'

    const pluginWrapper = document.createElement('div')
    pluginWrapper.setAttribute('vw-plugin-wrapper', '')

    const topWrapper = document.createElement('div')
    topWrapper.className = 'vw-plugin-top-wrapper'

    pluginWrapper.appendChild(topWrapper)
    root.appendChild(accessBtn)
    root.appendChild(pluginWrapper)
    document.body.appendChild(root)
  } else if (!root.classList.contains('enabled')) {
    root.classList.add('enabled')
  }

  return root
}

function getVlibrasTriggerElements(): HTMLElement[] {
  const found = new Set<HTMLElement>()

  if (window.VLibrasWidget?.initBtn) {
    found.add(window.VLibrasWidget.initBtn)
  }

  document
    .querySelectorAll<HTMLElement>(
      '[vw-access-button], .vw-access-button, [data-vw-access-button], .access-button'
    )
    .forEach(el => found.add(el))

  return Array.from(found)
}

function fixVlibrasImageRatio() {
  const targets = document.querySelectorAll<HTMLImageElement>(
    '#vlibras-popup, [vw-access-button] img, [vw] img[src*="vlibras"]'
  )
  targets.forEach(img => {
    img.style.setProperty('width', 'auto', 'important')
    img.style.setProperty('height', 'auto', 'important')
    img.style.setProperty('max-width', '48px', 'important')
    img.style.setProperty('max-height', '48px', 'important')
    img.style.setProperty('object-fit', 'contain', 'important')
  })
}

function syncVlibrasVisibility(librasActivated: boolean) {
  const vwRoot = document.querySelector<HTMLElement>('[vw]')

  if (!librasActivated) {
    if (vwRoot) {
      vwRoot.style.setProperty('display', 'none', 'important')
      vwRoot.style.setProperty('visibility', 'hidden', 'important')
      vwRoot.style.setProperty('opacity', '0', 'important')
      vwRoot.style.setProperty('pointer-events', 'none', 'important')
    }

    getVlibrasTriggerElements().forEach(btn => {
      btn.style.setProperty('display', 'none', 'important')
      btn.style.setProperty('visibility', 'hidden', 'important')
      btn.style.setProperty('opacity', '0', 'important')
      btn.style.setProperty('pointer-events', 'none', 'important')
    })
  } else {
    if (vwRoot) {
      vwRoot.style.removeProperty('display')
      vwRoot.style.removeProperty('visibility')
      vwRoot.style.removeProperty('opacity')
      vwRoot.style.removeProperty('pointer-events')
    }

    getVlibrasTriggerElements().forEach(btn => {
      btn.style.setProperty('display', 'block', 'important')
      btn.style.setProperty('visibility', 'visible', 'important')
      btn.style.setProperty('opacity', '1', 'important')
      btn.style.setProperty('pointer-events', 'auto', 'important')
    })
  }

  fixVlibrasImageRatio()
}

function initVlibrasWidgetIfReady(librasActivated: boolean) {
  if (window.VLibras?.Widget && !window.VLibrasWidget?.initBtn) {
    new window.VLibras.Widget('https://vlibras.gov.br/app')
  }
  syncVlibrasVisibility(librasActivated)
}

function ensureVlibrasScript(librasActivated: boolean, onReady?: () => void) {
  ensureVlibrasMount()
  syncVlibrasVisibility(librasActivated)

  if (window.VLibras?.Widget) {
    initVlibrasWidgetIfReady(librasActivated)
    onReady?.()
    return
  }

  const existingScript = document.querySelector<HTMLScriptElement>(
    `#${VLIBRAS_SCRIPT_ID}, script[src*="vlibras.gov.br/app/vlibras-plugin.js"]`
  )

  if (existingScript) {
    existingScript.addEventListener(
      'load',
      () => {
        initVlibrasWidgetIfReady(librasActivated)
        onReady?.()
      },
      { once: true }
    )
    return
  }

  const script = document.createElement('script')
  script.id = VLIBRAS_SCRIPT_ID
  script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js'
  script.async = true
  script.onload = () => {
    initVlibrasWidgetIfReady(librasActivated)
    onReady?.()
  }
  document.body.appendChild(script)
}

function applySettingsToDocument(settings: AccessibilitySettings) {
  const html = document.documentElement

  html.classList.remove('a11y-font-large', 'a11y-font-xlarge')
  if (settings.fontScale === 'large') {
    html.classList.add('a11y-font-large')
  } else if (settings.fontScale === 'xlarge') {
    html.classList.add('a11y-font-xlarge')
  }

  html.classList.toggle('a11y-high-contrast', settings.highContrast)
  html.classList.toggle('a11y-readable-spacing', settings.readableSpacing)
  html.classList.toggle('a11y-highlight-links', settings.highlightLinks)
  html.classList.toggle('a11y-reduce-motion', settings.reduceMotion)
  html.classList.toggle('a11y-dark-mode', settings.darkMode)
  html.classList.toggle('a11y-dyslexia-font', settings.dyslexiaFont)
  html.classList.toggle('a11y-strong-focus', settings.strongFocus)

  html.lang =
    settings.lang === 'en' ? 'en' : settings.lang === 'es' ? 'es' : 'pt-BR'

  window.dispatchEvent(
    new CustomEvent('solar-lang-change', { detail: { lang: settings.lang } })
  )
}

function getReadablePageText(): string {
  const selectedText = window.getSelection()?.toString().trim()
  if (selectedText) {
    return selectedText
  }

  const root = document.querySelector('main') || document.body
  const clone = root.cloneNode(true) as HTMLElement

  clone
    .querySelectorAll(
      '.a11y-widget-root, [vw], script, style, noscript, svg'
    )
    .forEach(el => el.remove())

  const text = (clone.innerText || clone.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()

  return text.slice(0, 3500)
}

interface AccessibilityWidgetProps {
  onLanguageChange?: (lang: SiteLang) => void
}

export default function AccessibilityWidget({
  onLanguageChange,
}: AccessibilityWidgetProps) {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings)
  const [announcement, setAnnouncement] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [librasActivated, setLibrasActivated] = useState(false)

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    applySettingsToDocument(settings)
    onLanguageChange?.(settings.lang)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Ignora erro de storage bloqueado
    }
  }, [settings, onLanguageChange])

  useEffect(() => {
    document.documentElement.classList.toggle('a11y-libras-active', librasActivated)
    syncVlibrasVisibility(librasActivated)
  }, [librasActivated])

  useEffect(() => {
    syncVlibrasVisibility(librasActivated)

    const observer = new MutationObserver(() => {
      syncVlibrasVisibility(librasActivated)
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    })

    return () => {
      observer.disconnect()
    }
  }, [open, librasActivated])

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Focus trap, fechar com Escape, clicar fora e devolver foco ao botão
  useEffect(() => {
    if (!open) return

    const getFocusableElements = (): HTMLElement[] => {
      if (!panelRef.current) return []
      const nodes = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      return Array.from(nodes).filter(
        el => el.offsetParent !== null || getComputedStyle(el).position === 'fixed'
      )
    }

    const focusables = getFocusableElements()
    focusables[0]?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
        return
      }

      if (event.key === 'Tab') {
        const items = getFocusableElements()
        if (items.length === 0) return

        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current?.contains(active)) {
            event.preventDefault()
            last.focus()
          }
        } else {
          if (!active || active === last || !panelRef.current?.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
      }
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open])

  const announce = (msg: string) => {
    setAnnouncement('')
    requestAnimationFrame(() => setAnnouncement(msg))
  }

  const updateToggle = (
    key: keyof Pick<
      AccessibilitySettings,
      | 'highContrast'
      | 'readableSpacing'
      | 'highlightLinks'
      | 'reduceMotion'
      | 'darkMode'
      | 'dyslexiaFont'
      | 'strongFocus'
    >,
    label: string
  ) => {
    setSettings(prev => {
      const nextValue = !prev[key]
      announce(`${label}: ${nextValue ? 'ativado' : 'desativado'}`)
      return { ...prev, [key]: nextValue }
    })
  }

  const cycleFontScale = (direction: 'increase' | 'decrease') => {
    const order: FontScale[] = ['normal', 'large', 'xlarge']
    setSettings(prev => {
      const idx = order.indexOf(prev.fontScale)
      const nextIdx =
        direction === 'increase'
          ? Math.min(order.length - 1, idx + 1)
          : Math.max(0, idx - 1)
      const nextScale = order[nextIdx]
      const labelMap: Record<FontScale, string> = {
        normal: '100% (padrão)',
        large: '112% (ampliada)',
        xlarge: '125% (grande)',
      }
      announce(`Tamanho da fonte alterado para ${labelMap[nextScale]}`)
      return { ...prev, fontScale: nextScale }
    })
  }

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) {
      announce('Leitura em voz alta não suportada neste navegador.')
      alert('Seu navegador não suporta leitura em voz alta.')
      return
    }

    if (isSpeaking || window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      announce('Leitura em voz alta interrompida.')
      return
    }

    const content = getReadablePageText()
    if (!content) {
      announce('Nenhum texto disponível para leitura.')
      return
    }

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(content)
    utterance.lang =
      settings.lang === 'en' ? 'en-US' : settings.lang === 'es' ? 'es-ES' : 'pt-BR'
    utterance.rate = 1

    utterance.onstart = () => {
      setIsSpeaking(true)
      announce('Iniciando leitura em voz alta.')
    }
    utterance.onend = () => {
      setIsSpeaking(false)
      announce('Leitura em voz alta concluída.')
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      announce('Não foi possível concluir a leitura em voz alta.')
    }

    window.speechSynthesis.speak(utterance)
  }

  const handleReset = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
    setLibrasActivated(false)
    setSettings(DEFAULT_SETTINGS)
    announce('Configurações de acessibilidade restauradas para o padrão.')
  }

  const handleTriggerLibras = () => {
    setLibrasActivated(true)

    const openVlibras = (): boolean => {
      syncVlibrasVisibility(true)
      const triggers = getVlibrasTriggerElements()
      if (triggers.length === 0) return false

      triggers.forEach(librasBtn => {
        const clickable =
          librasBtn.querySelector<HTMLElement>('button, [role="button"], img') ||
          librasBtn

        clickable.click()
        if (clickable !== librasBtn) {
          librasBtn.click()
        }
      })

      return true
    }

    ensureVlibrasScript(true, () => {
      window.setTimeout(() => {
        if (openVlibras()) {
          announce('Intérprete VLibras ativado.')
        }
      }, 250)
    })

    window.setTimeout(() => {
      if (openVlibras()) {
        announce('Ativando tradutor VLibras.')
      } else {
        announce(
          'Não foi possível abrir o VLibras agora. Tente novamente em instantes.'
        )
      }
    }, 300)
  }

  const fontScalePercent =
    settings.fontScale === 'xlarge'
      ? '125%'
      : settings.fontScale === 'large'
        ? '112%'
        : '100%'

  return (
    <div className="a11y-widget-root">
      <span className="a11y-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>

      <button
        ref={triggerRef}
        type="button"
        className="a11y-fab"
        aria-label="Abrir menu de acessibilidade"
        aria-expanded={open}
        aria-controls="a11y-drawer"
        onClick={() => setOpen(prev => !prev)}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="4.5" r="2" fill="currentColor" />
          <path
            d="M4.5 8.5C7.2 9.3 9.7 9.7 12 9.7C14.3 9.7 16.8 9.3 19.5 8.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M12 9.7V14.5M12 14.5L8.5 20.5M12 14.5L15.5 20.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="a11y-fab-label">Acessibilidade</span>
      </button>

      {open && (
        <div
          id="a11y-drawer"
          ref={panelRef}
          className="a11y-panel"
          role="dialog"
          aria-modal="false"
          aria-label="Opções de acessibilidade da Solar Move"
        >
          <div className="a11y-panel-header">
            <div>
              <span className="a11y-panel-eyebrow">SOLAR MOVE</span>
              <h3>Acessibilidade</h3>
            </div>

            <button
              type="button"
              className="a11y-close-btn"
              aria-label="Fechar menu de acessibilidade"
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus()
              }}
            >
              ✕
            </button>
          </div>

          <div className="a11y-panel-body">
            <div className="a11y-group">
              <div className="a11y-group-head">
                <span>Tamanho do texto</span>
                <strong>{fontScalePercent}</strong>
              </div>

              <div className="a11y-font-controls">
                <button
                  type="button"
                  className="a11y-step-btn"
                  disabled={settings.fontScale === 'normal'}
                  aria-label="Diminuir tamanho do texto"
                  onClick={() => cycleFontScale('decrease')}
                >
                  A−
                </button>

                <button
                  type="button"
                  className="a11y-step-btn"
                  disabled={settings.fontScale === 'xlarge'}
                  aria-label="Aumentar tamanho do texto"
                  onClick={() => cycleFontScale('increase')}
                >
                  A+
                </button>
              </div>
            </div>

            <div className="a11y-toggles">
              <button
                type="button"
                className={`a11y-toggle-btn ${isSpeaking ? 'is-active' : ''}`}
                aria-pressed={isSpeaking}
                onClick={handleToggleSpeech}
              >
                <span>Ouvir texto (leitura em voz alta)</span>
                <small>{isSpeaking ? 'Parar' : 'Ouvir'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.dyslexiaFont ? 'is-active' : ''}`}
                aria-pressed={settings.dyslexiaFont}
                onClick={() =>
                  updateToggle('dyslexiaFont', 'Fonte amigável para dislexia')
                }
              >
                <span>Fonte amigável para dislexia</span>
                <small>{settings.dyslexiaFont ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.strongFocus ? 'is-active' : ''}`}
                aria-pressed={settings.strongFocus}
                onClick={() =>
                  updateToggle('strongFocus', 'Destaque de foco')
                }
              >
                <span>Destaque de foco</span>
                <small>{settings.strongFocus ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.darkMode ? 'is-active' : ''}`}
                aria-pressed={settings.darkMode}
                onClick={() => updateToggle('darkMode', 'Modo escuro')}
              >
                <span>Modo escuro</span>
                <small>{settings.darkMode ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.highContrast ? 'is-active' : ''}`}
                aria-pressed={settings.highContrast}
                onClick={() => updateToggle('highContrast', 'Alto contraste')}
              >
                <span>Alto contraste</span>
                <small>{settings.highContrast ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.readableSpacing ? 'is-active' : ''}`}
                aria-pressed={settings.readableSpacing}
                onClick={() =>
                  updateToggle('readableSpacing', 'Espaçamento de leitura')
                }
              >
                <span>Espaçamento de leitura</span>
                <small>{settings.readableSpacing ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.highlightLinks ? 'is-active' : ''}`}
                aria-pressed={settings.highlightLinks}
                onClick={() => updateToggle('highlightLinks', 'Destacar links')}
              >
                <span>Destacar links</span>
                <small>{settings.highlightLinks ? 'Ativo' : 'Off'}</small>
              </button>

              <button
                type="button"
                className={`a11y-toggle-btn ${settings.reduceMotion ? 'is-active' : ''}`}
                aria-pressed={settings.reduceMotion}
                onClick={() =>
                  updateToggle('reduceMotion', 'Reduzir animações')
                }
              >
                <span>Reduzir animações</span>
                <small>{settings.reduceMotion ? 'Ativo' : 'Off'}</small>
              </button>
            </div>

            <button
              type="button"
              className={`a11y-libras-btn ${librasActivated ? 'is-active' : ''}`}
              aria-pressed={librasActivated}
              onClick={handleTriggerLibras}
            >
              <span>Intérprete de Libras (VLibras)</span>
              <small>{librasActivated ? 'Ativo' : 'Ativar'}</small>
            </button>
          </div>

          <div className="a11y-panel-footer">
            <button
              type="button"
              className="a11y-reset-btn"
              onClick={handleReset}
            >
              Restaurar padrão
            </button>
          </div>
        </div>
      )}
    </div>
  )
}