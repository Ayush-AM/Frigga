import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export async function requestCodeReview(code) {
  try {
    const response = await apiClient.post('/ai/get-review', { code })
    const payload = response.data
    const text = typeof payload === 'string' ? payload : payload?.response

    if (!text) {
      throw new Error('The AI service returned an empty review response.')
    }

    return text
  } catch (err) {
    if (err.code === 'ERR_NETWORK') {
      throw new Error(
        `Cannot reach backend at ${API_BASE_URL}. Make sure your Express server is running (npx nodemon in BackEnd).`,
        { cause: err }
      )
    }
    const serverMessage =
      typeof err.response?.data === 'string'
        ? err.response.data
        : err.response?.data?.error || err.message
    throw new Error(serverMessage || 'Failed to generate code review.', {
      cause: err,
    })
  }
}

export async function checkBackendHealth() {
  try {
    await apiClient.get('/', { timeout: 3500 })
    return true
  } catch {
    return false
  }
}

export { API_BASE_URL }
