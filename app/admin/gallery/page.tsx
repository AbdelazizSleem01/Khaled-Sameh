'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  FaImages,
  FaCloudUploadAlt,
  FaCheck,
  FaEdit,
  FaTrash,
  FaExclamationTriangle,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

const gallerySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  image: z.any().optional(),
})

type GalleryItem = {
  _id?: string
  title: string
  imageUrl: string
  cloudinaryId: string
}

type FormDataType = {
  title: string
  image?: FileList
}

export default function GalleryManager() {
  const { status } = useSession()
  const router = useRouter()
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [imageError, setImageError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormDataType>({
    resolver: zodResolver(gallerySchema),
  })

  const watchImage = watch('image')

  useEffect(() => {
    if (watchImage && watchImage.length > 0) {
      const file = watchImage[0]
      const objectUrl = URL.createObjectURL(file)
      setPreviewImage(objectUrl)
      setImageError('')
      return () => URL.revokeObjectURL(objectUrl)
    }
  }, [watchImage])

  const fetchGallery = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/gallery')
      if (!response.ok) throw new Error('Failed to fetch gallery')
      const data = await response.json()
      setGallery(data)
    } catch (error) {
      console.error('Error fetching gallery:', error)
      Swal.fire('Error!', 'Failed to fetch gallery items', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchGallery()
    }
  }, [status, router, fetchGallery])

  const openAddModal = () => {
    setEditingItem(null)
    setPreviewImage(null)
    setImageError('')
    reset({ title: '', image: undefined })
    if (fileInputRef.current) fileInputRef.current.value = ''
    setModalOpen(true)
  }

  const openEditModal = (item: GalleryItem) => {
    setEditingItem(item)
    setPreviewImage(item.imageUrl)
    setImageError('')
    reset({ title: item.title, image: undefined })
    if (fileInputRef.current) fileInputRef.current.value = ''
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingItem(null)
    setPreviewImage(null)
    setImageError('')
    reset()
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = async (data: FormDataType) => {
    if (!editingItem && (!data.image || data.image.length === 0)) {
      setImageError('Image is required')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('title', data.title)
      if (data.image && data.image[0]) {
        formData.append('image', data.image[0])
      }

      const url = editingItem?._id ? `/api/gallery/${editingItem._id}` : '/api/gallery'
      const method = editingItem?._id ? 'PUT' : 'POST'

      const response = await fetch(url, { method, body: formData })
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.error || 'Failed to save image')
      }

      Swal.fire({
        title: 'Success!',
        text: `Image ${editingItem ? 'updated' : 'uploaded'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      closeModal()
      fetchGallery()
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to save image',
        icon: 'error',
        confirmButtonColor: '#d33',
      })
    } finally {
      setUploading(false)
    }
  }

  const deleteImage = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#6F4E37',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
    })

    if (result.isConfirmed) {
      try {
        const response = await fetch(`/api/gallery/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete image')
        Swal.fire({
          title: 'Deleted!',
          text: 'Image has been deleted.',
          icon: 'success',
          confirmButtonColor: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchGallery()
      } catch {
        Swal.fire({ title: 'Error!', text: 'Failed to delete image', icon: 'error' })
      }
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Gallery Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Gallery"
          subtitle="Upload and organize your portfolio photos"
          icon={<FaImages className="text-base sm:text-lg" />}
          count={gallery.length}
          addLabel="Add Photo"
          onAdd={openAddModal}
        />

        {gallery.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaImages className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No photos yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Upload your first photo to showcase your coffee craft.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Upload First Photo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gallery.map((item) => (
              <div
                key={item._id}
                className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl overflow-hidden"
              >
                <figure className="relative h-48 bg-coffee-light/30">
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </figure>
                <div className="card-body p-4 flex flex-col justify-between gap-3">
                  <h3 className="font-bold text-coffee-dark text-sm sm:text-base truncate">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                    >
                      <FaEdit className="text-xs" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => item._id && deleteImage(item._id)}
                      title="Delete image"
                      className="btn btn-sm bg-red-500 hover:bg-red-600 text-white border-none"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AdminModal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingItem ? 'Edit Photo' : 'Add New Photo'}
        subtitle="Upload an image (JPG, PNG, WEBP, max 10MB)"
        icon={<FaImages />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Image Title *
            </label>
            <input
              type="text"
              {...register('title')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.title ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., Signature Rosetta Latte Art"
            />
            {errors.title && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Image File {editingItem ? '(Optional - leave empty to keep current)' : '*'}
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                imageError
                  ? 'border-red-300 bg-red-50'
                  : 'border-coffee-medium/50 bg-coffee-light/20 hover:border-coffee-brown'
              }`}
            >
              <input
                type="file"
                accept="image/*"
                {...register('image')}
                ref={(e) => {
                  register('image').ref(e)
                  if (e) fileInputRef.current = e
                }}
                className="hidden"
              />
              <div className="w-11 h-11 rounded-xl bg-coffee-brown text-white flex items-center justify-center mx-auto mb-2">
                <FaCloudUploadAlt className="text-xl" />
              </div>
              <p className="text-sm font-semibold text-coffee-dark">Click to select an image</p>
              <p className="text-xs text-coffee-medium mt-0.5">PNG, JPG, WEBP up to 10MB</p>
            </div>
            {imageError && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {imageError}
              </p>
            )}
          </div>

          {previewImage && (
            <div className="relative h-44 rounded-xl overflow-hidden border border-coffee-light bg-coffee-light/20">
              <Image
                src={previewImage}
                alt="Preview"
                fill
                className="object-cover"
                sizes="(max-width: 640px) 100vw, 500px"
              />
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="btn w-full sm:w-auto btn-ghost border border-coffee-light text-coffee-dark hover:bg-coffee-light rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white rounded-xl"
            >
              {uploading ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  {editingItem ? 'Updating...' : 'Uploading...'}
                </>
              ) : (
                <>
                  <FaCheck className="mr-1.5" />
                  {editingItem ? 'Update Photo' : 'Upload Photo'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}