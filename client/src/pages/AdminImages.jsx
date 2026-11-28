import { useEffect, useState } from 'react'
import {
  deleteImage,
  getAdminImages,
  getAdminSession,
  loginAdmin,
  logoutAdmin,
  updateImage,
  uploadImage,
} from '../api.js'

const EMPTY_FORM = { title: '', category: '', file: null }

function useImagePreview(file) {
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (!file) {
      setPreview('')
      return undefined
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  return preview
}

function ImageFields({ form, setForm, preview, currentImage }) {
  return (
    <>
      <label>
        Title
        <input
          required
          maxLength="120"
          value={form.title}
          onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))}
        />
      </label>
      <label>
        Category
        <input
          required
          maxLength="40"
          pattern="[A-Za-z0-9][A-Za-z0-9 _-]*"
          value={form.category}
          onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}
        />
      </label>
      <label>
        Image (JPEG, PNG, or WebP; up to 5 MB)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={!currentImage}
          onChange={(event) =>
            setForm((value) => ({ ...value, file: event.target.files?.[0] || null }))
          }
        />
      </label>
      {(preview || currentImage?.img) && (
        <img
          className="image-preview"
          src={preview || currentImage.img}
          alt={form.title || 'Image preview'}
        />
      )}
    </>
  )
}

export default function AdminImages() {
  const [admin, setAdmin] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [images, setImages] = useState([])
  const [createForm, setCreateForm] = useState(EMPTY_FORM)
  const [editingImage, setEditingImage] = useState(null)
  const [editForm, setEditForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const createPreview = useImagePreview(createForm.file)
  const editPreview = useImagePreview(editForm.file)

  const refreshImages = async () => {
    const result = await getAdminImages()
    setImages(result.images)
  }

  useEffect(() => {
    let active = true
    getAdminSession()
      .then(async (result) => {
        if (!active) return
        setAdmin(result.admin)
        const imagesResult = await getAdminImages()
        if (active) setImages(imagesResult.images)
      })
      .catch((requestError) => {
        if (active && requestError.status !== 401) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const result = await loginAdmin({ email, password })
      setAdmin(result.admin)
      setPassword('')
      await refreshImages()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpload = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      await uploadImage(createForm)
      setCreateForm(EMPTY_FORM)
      await refreshImages()
      setMessage('Image uploaded and added to the public gallery.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const startEditing = (image) => {
    setEditingImage(image)
    setEditForm({ title: image.title, category: image.category, file: null })
    setError('')
    setMessage('')
  }

  const cancelEditing = () => {
    setEditingImage(null)
    setEditForm(EMPTY_FORM)
  }

  const handleUpdate = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      const result = await updateImage(editingImage.id, editForm)
      await refreshImages()
      cancelEditing()
      setMessage(result.warning || 'Image updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (image) => {
    if (!window.confirm(`Delete "${image.title}" from the gallery?`)) return
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      const result = await deleteImage(image.id)
      await refreshImages()
      setMessage(result.warning || 'Image deleted.')
      if (editingImage?.id === image.id) cancelEditing()
    } catch (requestError) {
      setError(requestError.message)
      try {
        await refreshImages()
      } catch (refreshError) {
        setError(`${requestError.message} Could not refresh the gallery: ${refreshError.message}`)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    setSubmitting(true)
    setError('')
    try {
      await logoutAdmin()
      setAdmin(null)
      setImages([])
      cancelEditing()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="admin-images-page">
      <div className="container">
        <section className="admin-images-heading">
          <div>
            <h1>Gallery image manager</h1>
            <p>Upload, preview, replace, and remove images shown in the public gallery.</p>
          </div>
          {admin && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleLogout}
              disabled={submitting}
            >
              Sign out
            </button>
          )}
        </section>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="form-success" role="status">
            {message}
          </p>
        )}
        {loading && <p role="status">Checking administrator session…</p>}

        {!loading && !admin && (
          <section className="admin-panel">
            <h2>Administrator sign in</h2>
            <form className="admin-image-form" onSubmit={handleLogin}>
              <label>
                Email
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>
              <button className="btn btn-dark" type="submit" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </section>
        )}

        {!loading && admin && (
          <>
            <p className="admin-image-user">
              Signed in as {admin.email} ({admin.role})
            </p>
            <section className="admin-panel">
              <h2>Upload a gallery image</h2>
              <form className="admin-image-form" onSubmit={handleUpload}>
                <ImageFields form={createForm} setForm={setCreateForm} preview={createPreview} />
                <button
                  className="btn btn-dark"
                  type="submit"
                  disabled={submitting || !createForm.file}
                >
                  {submitting ? 'Uploading…' : 'Upload image'}
                </button>
              </form>
            </section>

            {editingImage && (
              <section className="admin-panel">
                <h2>Edit image</h2>
                <form className="admin-image-form" onSubmit={handleUpdate}>
                  <ImageFields
                    form={editForm}
                    setForm={setEditForm}
                    preview={editPreview}
                    currentImage={editingImage}
                  />
                  <div className="admin-image-actions">
                    <button className="btn btn-dark" type="submit" disabled={submitting}>
                      {submitting ? 'Saving…' : 'Save changes'}
                    </button>
                    <button className="btn btn-outline" type="button" onClick={cancelEditing}>
                      Cancel
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="admin-panel">
              <h2>Gallery images ({images.length})</h2>
              {images.length === 0 && <p>No gallery images yet. Upload one to get started.</p>}
              <div className="admin-image-grid">
                {images.map((image) => (
                  <article className="admin-image-card" key={image.id}>
                    <img src={image.img} alt={image.title} />
                    <div className="admin-image-card-content">
                      <h3>{image.title}</h3>
                      <p>{image.category}</p>
                      <div className="admin-image-actions">
                        <button
                          className="btn btn-outline"
                          type="button"
                          onClick={() => startEditing(image)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline admin-delete-button"
                          type="button"
                          onClick={() => handleDelete(image)}
                          disabled={submitting}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  )
}
