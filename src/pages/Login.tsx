import React, { useState } from 'react'
import { BrainCircuit, Loader2, Mail, Lock, Info, User as UserIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'

type Mode = 'login' | 'signup'

const Login: React.FC = () => {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    if (!email.trim() || !password) {
      setError('Informe e-mail e senha.')
      return
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Informe seu nome.')
      return
    }

    setSubmitting(true)
    if (mode === 'login') {
      const { error: err } = await signIn(email.trim(), password)
      if (err) setError(err)
    } else {
      const { error: err, needsConfirmation } = await signUp(email.trim(), password, name.trim())
      if (err) {
        setError(err)
      } else if (needsConfirmation) {
        setNotice('Cadastro criado! Confirme seu e-mail na caixa de entrada e faça login.')
        setMode('login')
      }
    }
    setSubmitting(false)
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-violet-50 via-white to-violet-100 px-4 py-10">
      <div className="w-full max-w-md">
        {/* Marca */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 shadow-lg shadow-violet-300/50">
            <BrainCircuit className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Cérebro Agents</h1>
          <p className="mt-1 text-sm text-gray-500">
            Plataforma MultiAgente de atendimento inteligente
          </p>
          <Badge variant="outline" className="mt-3 border-violet-200 bg-violet-50 text-violet-700">
            Demonstração
          </Badge>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xl shadow-violet-100/60 sm:p-8">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
                setNotice(null)
              }}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                mode === 'login'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError(null)
                setNotice(null)
              }}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
                mode === 'signup'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label htmlFor="login-name">Nome completo</Label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="login-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Seu nome"
                    className="pl-9"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="login-email">E-mail</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@empresa.com.br"
                  className="pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">Senha</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="login-password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
            {notice && (
              <p
                role="status"
                className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
              >
                {notice}
              </p>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-violet-600 hover:bg-violet-700 focus-visible:ring-violet-600"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === 'login' ? (
                'Entrar na plataforma'
              ) : (
                'Criar minha conta'
              )}
            </Button>
          </form>

          <div className="mt-6 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2.5 text-xs text-violet-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              Ambiente de demonstração com persistência real dos dados (agentes, conhecimento,
              conversas e leads). Respostas de IA e envio de mensagens permanecem simulados.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          Cérebro Agents · versão 0.0.13 · dados compartilhados do workspace de demonstração
        </p>
      </div>
    </div>
  )
}

export default Login
