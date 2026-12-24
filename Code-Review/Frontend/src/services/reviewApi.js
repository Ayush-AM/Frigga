import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

function normalizeApiError(err, fallbackMessage) {
  if (err.code === 'ERR_NETWORK') {
    const networkErr = new Error(
      `Cannot reach backend at ${API_BASE_URL}. Start your Express + MongoDB server (npx nodemon in Code-Review/BackEnd).`,
      { cause: err }
    )
    networkErr.status = 0
    return networkErr
  }

  const message =
    typeof err.response?.data === 'string'
      ? err.response.data
      : err.response?.data?.error || err.message || fallbackMessage

  const wrapped = new Error(message, { cause: err })
  wrapped.status = err.response?.status || 500
  return wrapped
}

export async function registerUser({ name, email, password }) {
  try {
    const { data } = await apiClient.post('/auth/register', {
      name,
      email,
      password,
    })
    return data.user
  } catch (err) {
    throw normalizeApiError(err, 'Unable to create account.')
  }
}

export async function loginUser({ email, password }) {
  try {
    const { data } = await apiClient.post('/auth/login', {
      email,
      password,
    })
    return data.user
  } catch (err) {
    throw normalizeApiError(err, 'Unable to sign in.')
  }
}

export async function logoutUser() {
  try {
    await apiClient.post('/auth/logout')
  } catch (err) {
    throw normalizeApiError(err, 'Unable to sign out.')
  }
}

export async function fetchCurrentUser() {
  try {
    const { data } = await apiClient.get('/auth/me')
    return data.user
  } catch (err) {
    if (err.response?.status === 401) {
      return null
    }
    throw normalizeApiError(err, 'Unable to verify session.')
  }
}

export async function saveUserWorkspace({ language, code }) {
  try {
    const { data } = await apiClient.patch('/auth/workspace', {
      language,
      code,
    })
    return data.lastWorkspace
  } catch {
    return null
  }
}

export async function requestCodeReview({ code, language }) {
  try {
    const { data } = await apiClient.post('/ai/get-review', {
      code,
      language,
    })
    const text = typeof data === 'string' ? data : data?.response

    if (!text) {
      throw new Error('The AI service returned an empty review response.')
    }

    return {
      text,
      reviewDoc: data?.review || null,
    }
  } catch (err) {
    throw normalizeApiError(err, 'Failed to generate code review.')
  }
}

export async function fetchUserReviews() {
  try {
    const { data } = await apiClient.get('/ai/reviews')
    return data.reviews || []
  } catch (err) {
    throw normalizeApiError(err, 'Failed to load saved reviews from MongoDB.')
  }
}

export async function deleteUserReview(reviewId) {
  try {
    await apiClient.delete(`/ai/reviews/${reviewId}`)
  } catch (err) {
    throw normalizeApiError(err, 'Failed to delete review.')
  }
}

export async function clearUserReviews() {
  try {
    await apiClient.delete('/ai/reviews')
  } catch (err) {
    throw normalizeApiError(err, 'Failed to clear reviews.')
  }
}

export async function checkBackendHealth() {
  try {
    const { data } = await apiClient.get('/health', { timeout: 3500 })
    return {
      apiOnline: true,
      dbConnected: data?.database === 'connected',
    }
  } catch {
    return {
      apiOnline: false,
      dbConnected: false,
    }
  }
}

export { API_BASE_URL }
