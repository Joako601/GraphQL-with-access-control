import { useState, type FormEvent } from 'react'
import { ArrowRight, CircleAlert, CircleDashed, Eye, EyeOff } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { login } from '@/lib/api'
import { ApiError } from '@/lib/graphql'
import type { Session } from '@/lib/session'

const FIELD = 'h-11 rounded-md border-input bg-card px-3 text-base md:text-sm focus-visible:border-primary focus-visible:ring-primary/20'

function loginErrorMessage(err: unknown): string {
  // The backend messages are already user-facing Spanish ("Correo o contraseña incorrectos").
  return err instanceof ApiError ? err.message : 'Ocurrió un error inesperado. Intenta de nuevo.'
}

export function LoginForm({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      onLogin(await login(email.trim(), password))
    } catch (err) {
      setError(loginErrorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-busy={submitting}>
      <div className="space-y-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" type="email" autoComplete="email" required placeholder="nombre@empresa.com"
          value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <div className="relative">
          <Input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} className={`${FIELD} pr-12`} />
          <Button type="button" variant="ghost" size="icon"
            className="absolute right-0 top-1/2 size-11 -translate-y-1/2 rounded-md text-muted-foreground"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? <EyeOff /> : <Eye />}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" disabled={submitting}
        className="login-submit h-11 w-full justify-between rounded-md px-3">
        {submitting ? 'Ingresando…' : 'Entrar'}
        {submitting
          ? <CircleDashed className="motion-safe:animate-spin" aria-hidden="true" />
          : <ArrowRight className="login-submit-arrow" aria-hidden="true" />}
      </Button>
    </form>
  )
}
