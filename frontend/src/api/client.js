import axios from 'axios'

// Axios instance pointed at the .NET API (proxied via Vite in dev).
const client = axios.create({ baseURL: '/api' })

// Attach JWT from storage on every request.
client.interceptors.request.use((config) => {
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
