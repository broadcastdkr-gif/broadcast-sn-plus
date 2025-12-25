/**
 * Configuration axios avec support du base path /grille/
 */
import axios from 'axios'

// Déterminer le baseURL en fonction de l'environnement
export const getApiBaseURL = () => {
  // En production avec base path /grille/, utiliser /grille/api
  if (import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/') {
    return `${import.meta.env.BASE_URL}api`
  }
  // En développement ou sans base path, utiliser /api
  return '/api'
}

const getBaseURL = getApiBaseURL

// Instance axios configurée
export const apiClient = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 secondes de timeout
})

// Intercepteur pour ajouter le token d'authentification
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Intercepteur pour gérer les erreurs
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expiré ou invalide
      localStorage.removeItem('token')
      localStorage.removeItem('localUser')
      window.location.reload()
    }
    return Promise.reject(error)
  }
)

export default apiClient

