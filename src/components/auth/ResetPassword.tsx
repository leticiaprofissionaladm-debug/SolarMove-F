import { useState } from 'react'
import React from 'react'
import './Auth.css'

type ResetPasswordProps = {
  token: string
  onSubmitReset?: (token: string, newPassword: string) => Promise<void> | void
  onLogin?: () => void
  onBack?: () => void
}

export default function ResetPassword({
  token,
  onSubmitReset,
  onLogin,
  onBack,
}: ResetPasswordProps) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (!token) {
      setError('Token de recuperação ausente ou inválido.')
      return
    }

    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('As senhas não conferem.')
      return
    }

    try {
      setLoading(true)
      await onSubmitReset?.(token, newPassword)
      setDone(true)
    } catch (err: any) {
      setError(
        err?.message || 'Não foi possível redefinir sua senha.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-image">
        <img src="/logo.webp" alt="Solar Move" />

        <div className="auth-image-content">
          <span>SOLAR MOVE</span>
          <h1>Nova senha,<br />novo ritmo.</h1>
          <p>
            Defina uma nova senha segura para acessar sua conta.
          </p>
        </div>
      </section>

      <section className="auth-content">
        <div className="auth-form-container">
          <button
            type="button"
            className="auth-back"
            onClick={onBack}
          >
            ← Voltar para a loja
          </button>

          <span className="auth-eyebrow">REDEFINIR SENHA</span>
          <h2>Crie sua nova senha</h2>

          {!done ? (
            <>
              <p className="auth-description">
                Digite a nova senha que você deseja usar na Solar Move.
              </p>

              <form onSubmit={handleSubmit} className="auth-form">
                <label htmlFor="reset-password">Nova senha</label>
                <div className="auth-password-field">
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Digite sua nova senha"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>

                <label htmlFor="reset-password-confirm">
                  Confirmar nova senha
                </label>
                <input
                  id="reset-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  required
                />

                {error && (
                  <p className="auth-error" role="alert">{error}</p>
                )}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={loading}
                >
                  {loading ? 'Salvando...' : 'Salvar nova senha'}
                </button>
              </form>
            </>
          ) : (
            <div className="auth-success" role="status">
              <div className="auth-success-icon">✓</div>
              <h3>Senha redefinida!</h3>
              <p>
                Sua senha foi atualizada com sucesso. Agora você já pode
                fazer login com a nova senha.
              </p>
              <button
                type="button"
                className="auth-submit"
                onClick={onLogin}
              >
                Ir para o login
              </button>
            </div>
          )}

          <p className="auth-register" style={{ marginTop: 30 }}>
            Lembrou sua senha?
            <button type="button" onClick={onLogin}>
              Fazer login
            </button>
          </p>

          <p className="auth-terms">
            Sua segurança é importante para nós.
          </p>
        </div>
      </section>
    </main>
  )
}