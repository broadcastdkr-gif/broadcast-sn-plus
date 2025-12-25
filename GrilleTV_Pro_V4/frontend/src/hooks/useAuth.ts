import { useState, useEffect } from 'react'
import { onAuthChange, logoutUser as firebaseLogout } from '../legacy/lib/firebase'
import axios from 'axios'

interface User {
  email?: string
  displayName?: string
  role?: 'ADMIN' | 'PROGRAMMER' | 'PRODUCTION' | 'COMMERCIAL' | 'DIRECTION'
  id?: string
}

// Fonction pour charger l'utilisateur local depuis localStorage
function loadLocalUser(): User | null {
  try {
    const localUserStr = localStorage.getItem('localUser')
    const token = localStorage.getItem('token')
    
    if (localUserStr && token) {
      const localUser = JSON.parse(localUserStr)
      // Décoder le JWT pour obtenir le rôle
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        return {
          email: localUser.email,
          displayName: localUser.displayName,
          role: payload.role || localUser.role || 'PROGRAMMER',
          id: localUser.uid || localUser.id,
        }
      } catch {
        return {
          email: localUser.email,
          displayName: localUser.displayName,
          role: localUser.role || 'PROGRAMMER',
          id: localUser.uid || localUser.id,
        }
      }
    }
  } catch (error) {
    console.error('Erreur chargement utilisateur local:', error)
  }
  return null
}

// Fonction de déconnexion qui gère Firebase et local
function logoutUser() {
  console.log('🔴 Déconnexion en cours...')
  
  try {
    // Déconnexion locale
    localStorage.removeItem('localUser')
    localStorage.removeItem('token')
    console.log('✅ Token et utilisateur supprimés du localStorage')
    
    // Déconnexion Firebase si disponible (non bloquant)
    firebaseLogout().catch(() => {
      // Firebase peut ne pas être configuré, ce n'est pas grave
      console.log('⚠️ Firebase non configuré')
    })
    
    // Rediriger vers la page de connexion avec le base path
    const basePath = import.meta.env.BASE_URL || '/'
    console.log('📍 Base path:', basePath)
    
    // Utiliser window.location.href pour forcer le rechargement complet
    const redirectPath = basePath === '/' || basePath === '' ? '/' : basePath
    console.log('🔄 Redirection vers:', redirectPath)
    
    // Forcer le rechargement complet de la page immédiatement
    window.location.href = redirectPath
  } catch (error) {
    console.error('❌ Erreur lors de la déconnexion:', error)
    // Forcer la déconnexion même en cas d'erreur
    localStorage.removeItem('localUser')
    localStorage.removeItem('token')
    const basePath = import.meta.env.BASE_URL || '/'
    window.location.href = basePath === '/' ? '/' : basePath
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Vérifier d'abord l'utilisateur local
    const localUser = loadLocalUser()
    if (localUser) {
      setUser(localUser)
      setLoading(false)
      return
    }

    // Sinon, utiliser Firebase
    let unsub: () => void = () => {}

    ;(async () => {
      try {
        unsub = await onAuthChange(async (firebaseUser: any) => {
          if (firebaseUser) {
            // Récupérer le rôle depuis le backend
            try {
              const token = localStorage.getItem('token')
              if (token) {
                // Décoder le JWT pour obtenir le rôle
                const payload = JSON.parse(atob(token.split('.')[1]))
                const userWithRole: User = {
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  role: payload.role || 'PROGRAMMER', // Par défaut
                  id: firebaseUser.uid,
                }
                setUser(userWithRole)
              } else {
                setUser({
                  email: firebaseUser.email,
                  displayName: firebaseUser.displayName,
                  role: 'PROGRAMMER', // Par défaut
                  id: firebaseUser.uid,
                })
              }
            } catch (error) {
              // Fallback si pas de token
              setUser({
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                role: 'PROGRAMMER',
                id: firebaseUser.uid,
              })
            }
          } else {
            setUser(null)
          }
          setLoading(false)
        })
      } catch (error) {
        // Firebase peut ne pas être configuré
        setLoading(false)
      }
    })()

    // Écouter les événements d'authentification locale
    const handleLocalAuth = (event: CustomEvent) => {
      const localUser = event.detail
      setUser({
        email: localUser.email,
        displayName: localUser.displayName,
        role: localUser.role || 'PROGRAMMER',
        id: localUser.uid || localUser.id,
      })
      setLoading(false)
    }

    window.addEventListener('localAuth', handleLocalAuth as EventListener)

    return () => {
      unsub()
      window.removeEventListener('localAuth', handleLocalAuth as EventListener)
    }
  }, [])

  const hasRole = (roles: string[]) => {
    if (!user) return false
    return roles.includes(user.role || '')
  }

  const isAdmin = () => hasRole(['ADMIN'])
  const canProgram = () => hasRole(['ADMIN', 'PROGRAMMER'])
  const canProduce = () => hasRole(['ADMIN', 'PRODUCTION'])
  const canCommercial = () => hasRole(['ADMIN', 'COMMERCIAL'])
  const canView = () => hasRole(['ADMIN', 'PROGRAMMER', 'PRODUCTION', 'COMMERCIAL', 'DIRECTION'])

  return {
    user,
    loading,
    userRole: user?.role,
    hasRole,
    isAdmin,
    canProgram,
    canProduce,
    canCommercial,
    canView,
    logout: logoutUser,
  }
}

export { logoutUser }

