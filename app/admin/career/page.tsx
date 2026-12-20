'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaBriefcase,
  FaCalendarAlt,
  FaClock,
  FaEdit,
  FaTrash,
  FaCheck,
  FaCheckCircle,
  FaPlayCircle,
  FaExclamationTriangle,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

const careerSchema = z.object({
  workplace: z.string().min(1, 'Workplace is required'),
  position: z.string().min(1, 'Position is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().optional(),
  isCurrent: z.boolean(),
})

type CareerFormData = z.infer<typeof careerSchema>
type CareerItem = CareerFormData & { _id?: string }

function toDateInputValue(iso?: string): string {
  if (!iso) return ''
  return iso.slice(0, 10)
}

export default function CareerManager() {
  const { status } = useSession()
  const router = useRouter()
  const [career, setCareer] = useState<CareerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<CareerItem | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CareerFormData>({
    resolver: zodResolver(careerSchema),
    defaultValues: {
      workplace: '',
      position: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
    },
  })

  const isCurrent = watch('isCurrent')

  useEffect(() => {
    if (isCurrent) {
      setValue('endDate', '')
    }
  }, [isCurrent, setValue])

  const fetchCareer = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/career')
      if (!response.ok) throw new Error('Failed to fetch career')
      const data = await response.json()
      const sortedData = data.sort(
        (a: CareerItem, b: CareerItem) =>
          new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      )
      setCareer(sortedData)
    } catch (error) {
      console.error('Error fetching career:', error)
      Swal.fire({ title: 'Error!', text: 'Failed to fetch career items', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchCareer()
    }
  }, [status, router, fetchCareer])

  const openAddModal = () => {
    setEditingItem(null)
    reset({
      workplace: '',
      position: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
    })
    setModalOpen(true)
  }

  const openEditModal = (item: CareerItem) => {
    setEditingItem(item)
    reset({
      workplace: item.workplace,
      position: item.position,
      startDate: toDateInputValue(item.startDate),
      endDate: item.isCurrent ? '' : toDateInputValue(item.endDate),
      isCurrent: Boolean(item.isCurrent),
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingItem(null)
    reset()
  }

  const onSubmit = async (data: CareerFormData) => {
    try {
      setIsSubmitting(true)
      const submitData = {
        ...data,
        endDate: data.isCurrent ? undefined : data.endDate || undefined,
      }

      const isEdit = Boolean(editingItem?._id)
      const response = await fetch(
        isEdit ? `/api/career/${editingItem!._id}` : '/api/career',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submitData),
        }
      )

      if (!response.ok) throw new Error('Failed to save career item')

      Swal.fire({
        title: isEdit ? 'Updated!' : 'Created!',
        text: `Career item ${isEdit ? 'updated' : 'created'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      closeModal()
      fetchCareer()
    } catch {
      Swal.fire({
        title: 'Error!',
        text: 'Failed to save career item',
        icon: 'error',
        confirmButtonColor: '#d33',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteCareerItem = async (id: string) => {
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
        const response = await fetch(`/api/career/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete')
        Swal.fire({
          title: 'Deleted!',
          text: 'Career item has been deleted.',
          icon: 'success',
          confirmButtonColor: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchCareer()
      } catch {
        Swal.fire({ title: 'Error!', text: 'Failed to delete career item', icon: 'error' })
      }
    }
  }

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
    })

  const calculateDuration = (startDate: string, endDate?: string, current?: boolean) => {
    const start = new Date(startDate)
    const end = current ? new Date() : new Date(endDate || '')
    let totalMonths =
      (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
    if (!Number.isFinite(totalMonths) || totalMonths < 0) totalMonths = 0
    const yrs = Math.floor(totalMonths / 12)
    const mos = totalMonths % 12
    if (yrs === 0 && mos === 0) return 'Less than 1 month'
    const parts: string[] = []
    if (yrs > 0) parts.push(`${yrs} yr${yrs > 1 ? 's' : ''}`)
    if (mos > 0) parts.push(`${mos} mo${mos > 1 ? 's' : ''}`)
    return parts.join(' ')
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Career Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Career Timeline"
          subtitle="Manage your work experience and career milestones"
          icon={<FaBriefcase className="text-base sm:text-lg" />}
          count={career.length}
          addLabel="Add Role"
          onAdd={openAddModal}
        />

        {career.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaBriefcase className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No career items yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Add your first role to start building your career timeline.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Add First Role
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {career.map((item) => (
              <div
                key={item._id}
                className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl"
              >
                <div className="card-body p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-coffee-dark text-base sm:text-lg truncate">
                          {item.position}
                        </h3>
                        <span
                          className={`badge badge-sm border ${
                            item.isCurrent
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : 'bg-coffee-light text-coffee-dark border-coffee-medium/40'
                          }`}
                        >
                          {item.isCurrent ? (
                            <FaPlayCircle className="mr-1 text-[10px]" />
                          ) : (
                            <FaCheckCircle className="mr-1 text-[10px]" />
                          )}
                          {item.isCurrent ? 'Current' : 'Completed'}
                        </span>
                      </div>
                      <p className="text-coffee-brown font-semibold text-sm truncate">
                        {item.workplace}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-coffee-medium">
                        <span className="flex items-center gap-1.5">
                          <FaCalendarAlt className="text-coffee-brown text-xs" />
                          {formatDate(item.startDate)} -{' '}
                          {item.isCurrent ? 'Present' : item.endDate ? formatDate(item.endDate) : 'N/A'}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <FaClock className="text-coffee-brown text-xs" />
                          {calculateDuration(item.startDate, item.endDate, item.isCurrent)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-coffee-light/60 shrink-0">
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
                        onClick={() => item._id && deleteCareerItem(item._id)}
                        title="Delete"
                        className="btn btn-sm bg-red-500 hover:bg-red-600 text-white border-none"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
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
        title={editingItem ? 'Edit Career Item' : 'Add Career Item'}
        subtitle="Enter workplace, position, and dates"
        icon={<FaBriefcase />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Workplace *
            </label>
            <input
              type="text"
              {...register('workplace')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.workplace ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., Specialty Coffee House"
            />
            {errors.workplace && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.workplace.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Position *
            </label>
            <input
              type="text"
              {...register('position')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.position ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., Head Barista & Trainer"
            />
            {errors.position && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.position.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
                Start Date *
              </label>
              <input
                type="date"
                {...register('startDate')}
                className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                  errors.startDate ? 'input-error' : 'border-coffee-medium/50'
                }`}
              />
              {errors.startDate && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <FaExclamationTriangle /> {errors.startDate.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
                End Date
              </label>
              <input
                type="date"
                {...register('endDate')}
                disabled={isCurrent}
                className="input input-bordered w-full bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl disabled:bg-gray-100 disabled:text-gray-400"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 bg-coffee-light/35 rounded-xl border border-coffee-light cursor-pointer">
            <input
              type="checkbox"
              {...register('isCurrent')}
              className="checkbox checkbox-sm bg-white border-coffee-medium checked:bg-coffee-brown checked:border-coffee-brown mt-0.5"
            />
            <div>
              <span className="block text-sm font-semibold text-coffee-dark">
                I currently work here
              </span>
              <span className="text-xs text-coffee-medium">
                Leave end date empty if this is your current role
              </span>
            </div>
          </label>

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
              disabled={isSubmitting}
              className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white rounded-xl"
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  {editingItem ? 'Updating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <FaCheck className="mr-1.5" />
                  {editingItem ? 'Update Role' : 'Add Role'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}