// In dev, Vite proxies /api/* to the Express server (see vite.config.js).
// In production, set VITE_API_URL to the deployed backend's base URL.

const BASE_URL = import.meta.env.VITE_API_URL || ''

async function request(path, options = {}) {
  const headers = options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }
  const res = await fetch(`${BASE_URL}/api${path}`, {
    headers,
    credentials: 'include',
    ...options,
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    // no JSON body
  }

  if (!res.ok) {
    const errors = Array.isArray(data?.errors)
      ? data.errors.map((error) => (typeof error === 'string' ? error : error.message))
      : [data?.error || 'Something went wrong. Please try again.']
    const requestError = new Error(errors.filter(Boolean).join(' '))
    requestError.status = res.status
    throw requestError
  }

  return data
}

export const getMenu = () => request('/menu')

export const getGallery = () => request('/gallery')

export const getSettings = () => request('/settings')

export const submitReservation = (payload) =>
  request('/reservations', { method: 'POST', body: JSON.stringify(payload) })

export const submitContact = (payload) =>
  request('/contact', { method: 'POST', body: JSON.stringify(payload) })

export const subscribeNewsletter = (email) =>
  request('/newsletter', { method: 'POST', body: JSON.stringify({ email }) })

export const submitOrder = (payload) =>
  request('/orders', { method: 'POST', body: JSON.stringify(payload) })

export const loginAdmin = (payload) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify(payload) })

export const getAdminSession = () => request('/auth/me')

export const logoutAdmin = () => request('/auth/logout', { method: 'POST' })

export const getAdminImages = () => request('/images')

function imageFormData({ file, title, category }) {
  const form = new FormData()
  form.append('title', title)
  form.append('category', category)
  if (file) form.append('image', file)
  return form
}

export const uploadImage = (image) =>
  request('/images', { method: 'POST', body: imageFormData(image) })

export const updateImage = (id, image) =>
  request(`/images/${encodeURIComponent(id)}`, { method: 'PUT', body: imageFormData(image) })

export const deleteImage = (id) =>
  request(`/images/${encodeURIComponent(id)}`, { method: 'DELETE' })
