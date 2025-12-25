/**
 * Configuration axios avec support du base path /grille/
 */
import axios from 'axios'

// Déterminer le baseURL en fonction de l'environnement
export const getApiBaseURL = () => {
  // En production avec base path /grille/, utiliser /grille/api
  if (import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/') {
    // Utiliser directement /api pour le proxy Vite (ignore BASE_URL pour les API)
    return '/api'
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

// Fonction helper pour retry avec backoff exponentiel
const retryRequest = async (config: any, retries = 3, delay = 1000): Promise<any> => {
  try {
    return await axios(config)
  } catch (error: any) {
    if (error.response?.status === 429 && retries > 0) {
      // Attendre avec backoff exponentiel
      const retryDelay = delay * Math.pow(2, 3 - retries)
      console.log(`⏳ Rate limit atteint, retry dans ${retryDelay}ms...`)
      await new Promise(resolve => setTimeout(resolve, retryDelay))
      return retryRequest(config, retries - 1, delay)
    }
    throw error
  }
}

// Intercepteur pour gérer les erreurs
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expiré ou invalide
      localStorage.removeItem('token')
      localStorage.removeItem('localUser')
      window.location.reload()
    }
    
    // Gestion des erreurs 429 (Too Many Requests) avec retry
    if (error.response?.status === 429) {
      const retryAfter = error.response.headers['retry-after']
      const delay = retryAfter ? parseInt(retryAfter) * 1000 : 2000
      
      console.log(`⏳ Rate limit atteint, attente de ${delay}ms avant retry...`)
      
      // Retry automatique après le délai
      try {
        await new Promise(resolve => setTimeout(resolve, delay))
        return await axios(error.config)
      } catch (retryError) {
        // Si le retry échoue aussi, on affiche un message à l'utilisateur
        console.error('❌ Retry échoué après rate limit:', retryError)
        return Promise.reject(error)
      }
    }
    
    return Promise.reject(error)
  }
)

export default apiClient

