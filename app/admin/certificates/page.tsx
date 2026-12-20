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
  FaCertificate,
  FaAward,
  FaCalendarAlt,
  FaEdit,
  FaTrash,
  FaExclamationTriangle,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

const certificateSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().optional(),
  image: z.any().optional(),
})

type CertificateFormData = {
  title: string
  date?: string
  image?: FileList
}

interface Certificate {
  _id?: string
  title: string
  imageUrl: string
  cloudinaryId: string
  date?: string
}

function toDateInputValue(iso?: string): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

export default function CertificatesManager() {
  const { status } = useSession()
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [imageError, setImageError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editingCertificate, setEditingCertificate] = useState<Certificate | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CertificateFormData>({
    resolver: zodResolver(certificateSchema),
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

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/certificates')
      if (!response.ok) throw new Error('Failed to fetch certificates')
      const data = await response.json()
      setCertificates(data)
    } catch (error) {
      console.error('Error fetching certificates:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to fetch certificates', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchCertificates()
    }
  }, [status, router, fetchCertificates])

  const openAddModal = () => {
    setEditingCertificate(null)
    setPreviewImage(null)
    setImageError('')
    reset({ title: '', date: '', image: undefined })
    if (fileInputRef.current) fileInputRef.current.value = ''
    setModalOpen(true)
  }

  const openEditModal = (cert: Certificate) => {
    setEditingCertificate(cert)
    setPreviewImage(cert.imageUrl)
    setImageError('')
    reset({
      title: cert.title,
      date: toDateInputValue(cert.date),
      image: undefined,
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingCertificate(null)
    setPreviewImage(null)
    setImageError('')
    reset()
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = async (data: CertificateFormData) => {
    if (!editingCertificate && (!data.image || data.image.length === 0)) {
      setImageError('Certificate image is required')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('title', data.title)
      if (data.date) formData.append('date', data.date)
      if (data.image && data.image.length > 0) {
        formData.append('image', data.image[0])
      }

      const isEdit = Boolean(editingCertificate?._id)
      const url = isEdit
        ? `/api/certificates/${editingCertificate!._id}`
        : '/api/certificates'
      const method = isEdit ? 'PUT' : 'POST'

      const response = await fetch(url, { method, body: formData })
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to save certificate')
      }

      Swal.fire({
        title: 'Success!',
        text: `Certificate ${isEdit ? 'updated' : 'uploaded'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      closeModal()
      fetchCertificates()
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to save certificate',
        icon: 'error',
        confirmButtonColor: '#d33',
      })
    } finally {
      setUploading(false)
    }
  }

  const deleteCertificate = async (id: string) => {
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
        const response = await fetch(`/api/certificates/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete certificate')
        Swal.fire({
          title: 'Deleted!',
          text: 'Certificate has been deleted.',
          icon: 'success',
          confirmButtonColor: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchCertificates()
      } catch {
        Swal.fire({ title: 'Error!', text: 'Failed to delete certificate', icon: 'error' })
      }
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Certificates Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Certificates"
          subtitle="Manage your professional certifications and awards"
          icon={<FaCertificate className="text-base sm:text-lg" />}
          count={certificates.length}
          addLabel="Add Certificate"
          onAdd={openAddModal}
        />

        {certificates.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaCertificate className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No certificates yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Upload your first certificate to highlight your qualifications.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Upload First Certificate
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert._id}
                className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl overflow-hidden"
              >
                <figure className="relative h-44 bg-white border-b border-coffee-light/60">
                  <Image
                    src={cert.imageUrl}
                    alt={cert.title}
                    fill
                    className="object-contain p-3"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </figure>
                <div className="card-body p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-coffee-dark text-sm sm:text-base line-clamp-2">
                      {cert.title}
                    </h3>
                    {cert.date && (
                      <p className="text-coffee-medium text-xs mt-1 flex items-center gap-1.5">
                        <FaCalendarAlt className="text-coffee-brown shrink-0" />
                        {new Date(cert.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      onClick={() => openEditModal(cert)}
                      className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                    >
                      <FaEdit className="text-xs" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => cert._id && deleteCertificate(cert._id)}
                      title="Delete certificate"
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
        title={editingCertificate ? 'Edit Certificate' : 'Add New Certificate'}
        subtitle="Upload certificate image and issue date"
        icon={<FaAward />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Certificate Title *
            </label>
            <input
              type="text"
              {...register('title')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.title ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., SCA Barista Skills Intermediate"
            />
            {errors.title && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Issue Date
            </label>
            <input
              type="date"
              {...register('date')}
              className="input input-bordered w-full bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
            />
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Certificate Image {editingCertificate ? '(Optional - keep current)' : '*'}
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
                <FaCertificate className="text-xl" />
              </div>
              <p className="text-sm font-semibold text-coffee-dark">
                Click to upload certificate
              </p>
              <p className="text-xs text-coffee-medium mt-0.5">PNG, JPG, WEBP up to 10MB</p>
            </div>
            {imageError && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {imageError}
              </p>
            )}
          </div>

          {previewImage && (
            <div className="relative h-44 rounded-xl overflow-hidden border border-coffee-light bg-white">
              <Image
                src={previewImage}
                alt="Certificate Preview"
                fill
                className="object-contain p-2"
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
                  {editingCertificate ? 'Updating...' : 'Uploading...'}
                </>
              ) : (
                <>
                  <FaAward className="mr-1.5" />
                  {editingCertificate ? 'Update Certificate' : 'Upload Certificate'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}