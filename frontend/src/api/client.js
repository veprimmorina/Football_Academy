import axios from 'axios'

const devDefaultHost = 'http://localhost:5123'
const prodDefaultHost = 'https://footballacademy-aha8gydwdsdhhfab.southcentralus-01.azurewebsites.net'
const fallbackHost = window.location.hostname === 'localhost' ? devDefaultHost : prodDefaultHost

// Axios instance uses environment-provided API host.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || fallbackHost,
})

// Attach JWT from storage on every request.
client.interceptors.request.use((config) => {
  // Keep endpoint files clean (`/auth`, `/players`, ...) by normalizing to `/api/*`.
  if (config.url?.startsWith('/') && !config.url.startsWith('/api/')) {
    config.url = `/api${config.url}`
  }

  const token = localStorage.getItem('kfm_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401, clear the session and bounce to login.
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !location.pathname.startsWith('/login')) {
      localStorage.removeItem('kfm_token')
      localStorage.removeItem('kfm_user')
      if (!location.pathname.startsWith('/apliko') && location.pathname !== '/')
        location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Pull a human-friendly message out of an API error.
export const apiError = (err) =>
  err?.response?.data?.error ||
  err?.response?.data?.title ||
  (typeof err?.response?.data === 'string' ? err.response.data : null) ||
  err?.message ||
  'Ndodhi një gabim.'

export default client
