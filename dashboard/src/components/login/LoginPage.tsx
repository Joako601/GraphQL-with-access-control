import { Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { BrandLogo } from '@/components/ui/BrandLogo'
import type { Session } from '@/lib/session'
import { LoginForm } from './LoginForm'
import './login.css'

interface LoginPageProps {
  notice: string | null
  onLogin: (session: Session) => void
}

export function LoginPage({ notice, onLogin }: LoginPageProps) {
  return (
    <main className="finmetrics-login grid min-h-svh bg-background lg:grid-cols-[minmax(25rem,0.86fr)_1.14fr]">
      <section className="grid min-w-0 place-items-center px-6 py-10 sm:px-10 lg:px-12" aria-labelledby="login-title">
        <div className="finmetrics-reveal w-full max-w-sm">
          <BrandLogo className="mb-9 h-auto w-52 max-w-full lg:hidden" />
          <h1 id="login-title" className="mb-6 text-3xl font-semibold tracking-tight">Inicia sesión</h1>
          {notice && (
            <Alert className="mb-4">
              <Info />
              <AlertDescription className="text-foreground/90">{notice}</AlertDescription>
            </Alert>
          )}
          <LoginForm onLogin={onLogin} />
        </div>
      </section>
      <div className="login-brand-panel relative m-3 hidden min-w-0 place-items-center overflow-hidden rounded-lg border border-border px-12 lg:grid">
        <div className="login-brand-grid" aria-hidden="true" />
        <BrandLogo className="finmetrics-reveal relative h-auto w-full max-w-[35rem]" />
      </div>
    </main>
  )
}
