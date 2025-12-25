import React, { useState } from 'react'
import Button from './Button'
import axios from 'axios'

// ----------------------
// 🔐 Composant principal
// ----------------------

const Login: React.FC = () => {
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [err, setErr] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    setLoading(true)
    
    try {
      // Essayer d'abord l'authentification locale
      try {
        const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
        const response = await axios.post(`${apiBase}/v3/auth/local-login`, {
          email,
          password,
        })
        
        if (response.data.token) {
          // Stocker le token
          localStorage.setItem('token', response.data.token)
          
          // Créer un objet utilisateur local pour simuler Firebase
          const localUser = {
            email: response.data.user.email,
            displayName: response.data.user.displayName,
            uid: response.data.user.id,
            role: response.data.user.role,
          }
          
          // Stocker l'utilisateur local
          localStorage.setItem('localUser', JSON.stringify(localUser))
          
          // Déclencher un événement pour notifier le changement d'authentification
          window.dispatchEvent(new CustomEvent('localAuth', { detail: localUser }))
          
          // Recharger la page pour mettre à jour l'état
          window.location.reload()
          return
        }
      } catch (localError: any) {
        // Si l'authentification locale échoue, essayer Firebase
        console.log('Authentification locale échouée, tentative Firebase...')
      }
      
      // Essayer Firebase Auth
      const m = await import('./lib/firebase.js')
      await m.loginUser(email, password)
    } catch (error: any) {
      setErr(error.response?.data?.error || 'Email ou mot de passe invalide.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setErr('')
    setLoading(true)
    
    try {
      const m = await import('./lib/firebase.js')
      const result = await m.loginWithGoogle()
      
      if (!result || !result.user || !result.idToken) {
        throw new Error('Échec de la connexion avec Google')
      }

      // Obtenir un token JWT du backend avec le token Firebase
      try {
        const apiBase = import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/' ? `${import.meta.env.BASE_URL}api` : '/api'
        const response = await axios.post(`${apiBase}/v3/auth/firebase-login`, {
          idToken: result.idToken,
          email: result.user.email,
          displayName: result.user.displayName,
          uid: result.user.uid,
        })
        
        if (response.data.token) {
          // Stocker le token JWT du backend
          localStorage.setItem('token', response.data.token)
          
          // Créer un objet utilisateur local
          const localUser = {
            email: response.data.user?.email || result.user.email,
            displayName: response.data.user?.displayName || result.user.displayName,
            uid: response.data.user?.id || result.user.uid,
            role: response.data.user?.role || 'PROGRAMMER',
          }
          
          // Stocker l'utilisateur local
          localStorage.setItem('localUser', JSON.stringify(localUser))
          
          // Déclencher un événement pour notifier le changement d'authentification
          window.dispatchEvent(new CustomEvent('localAuth', { detail: localUser }))
          
          // Recharger la page pour mettre à jour l'état
          window.location.reload()
          return
        }
      } catch (apiError: any) {
        console.error('Erreur lors de l\'authentification avec le backend:', apiError)
        // Si le backend n'a pas d'endpoint Firebase, continuer avec Firebase uniquement
        if (apiError.response?.status === 404) {
          console.log('Endpoint Firebase non disponible, utilisation de Firebase uniquement')
          // L'utilisateur est déjà connecté via Firebase, on peut continuer
          window.location.reload()
          return
        }
        throw new Error(apiError.response?.data?.error || 'Erreur lors de la connexion avec le backend')
      }
    } catch (error: any) {
      console.error('Erreur connexion Google:', error)
      setErr(error.message || 'Échec de la connexion avec Google.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: 'var(--bg)', color: 'var(--fg)' }}>
      {/* Logo et titre */}
      <div className="mb-6 text-center">
        <img src={`${import.meta.env.BASE_URL || '/'}logo.png`} alt="logo" className="mx-auto w-16 h-16 mb-2" />
        <h1 className="text-2xl font-bold tracking-wide">
          GESTIONNAIRE DE PROGRAMME
        </h1>
      </div>

      {/* Formulaire */}
      <form
        onSubmit={submit}
        className="bg-white p-6 rounded-2xl border border-slate-200 w-full max-w-md shadow-lg"
        autoComplete="on"
      >
        {err && <div className="mb-3 text-red-600 text-sm">{err}</div>}
        <input
          className="input w-full mb-3"
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />
        <input
          className="input w-full mb-4"
          placeholder="Mot de passe"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <Button
          type="submit"
          variant="sky"
          size="md"
          className="w-full mb-3"
          disabled={loading}
        >
          {loading ? 'Connexion...' : 'Se connecter'}
        </Button>

        <Button
          type="button"
          variant="danger"
          size="md"
          className="w-full flex items-center justify-center gap-2"
          onClick={handleGoogle}
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt=""
            className="w-5 h-5"
          />
          Se connecter avec Google
        </Button>
      </form>

      {/* Footer */}
      <footer className="mt-8 text-sm text-slate-500">
        © 2025 Broadcast SN — Tous droits réservés
      </footer>
    </div>
  )
}

export default Login