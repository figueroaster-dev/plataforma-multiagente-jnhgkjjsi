/* Main App Component - Handles routing (using react-router-dom) with Cérebro Agents prototype pages */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { AppProvider } from '@/context/AppContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import { Loader2 } from 'lucide-react'

// Pages
import Index from './pages/Index'
import Agentes from './pages/Agentes'
import NovoAgente from './pages/NovoAgente'

import Conhecimento from './pages/Conhecimento'
import Conversas from './pages/Conversas'
import Leads from './pages/Leads'
import Canais from './pages/Canais'
import Integracoes from './pages/Integracoes'
import Relatorios from './pages/Relatorios'
import Configuracoes from './pages/Configuracoes'

function ProtectedShell() {
  const { user, initializing } = useAuth()

  if (initializing) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
          <p className="text-sm text-muted-foreground">Carregando Cérebro Agents...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Login />
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Index />} />
        <Route path="/agentes" element={<Agentes />} />
        <Route path="/agentes/novo" element={<NovoAgente />} />
        <Route path="/agentes/:id/configuracao" element={<NovoAgente />} />
        <Route path="/conhecimento" element={<Conhecimento />} />
        <Route path="/conversas" element={<Conversas />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/canais" element={<Canais />} />
        <Route path="/integracoes" element={<Integracoes />} />
        <Route path="/relatorios" element={<Relatorios />} />
        <Route path="/configuracoes" element={<Configuracoes />} />
      </Route>
      {/* Unknown routes redirect to / as per specification */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ProtectedShell />
        </TooltipProvider>
      </AppProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
