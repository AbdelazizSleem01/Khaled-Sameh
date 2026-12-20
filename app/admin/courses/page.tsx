'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaGraduationCap,
  FaBook,
  FaChalkboardTeacher,
  FaEdit,
  FaTrash,
  FaSave,
  FaCheckCircle,
  FaExclamationTriangle,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

const courseSchema = z.object({
  name: z.string().min(1, 'Course name is required'),
  description: z.string().min(1, 'Description is required'),
})

type CourseFormData = z.infer<typeof courseSchema>
type Course = CourseFormData & { _id?: string }

export default function CoursesManager() {
  const { status } = useSession()
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
  })

  const fetchCourses = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/courses')
      if (!response.ok) throw new Error('Failed to fetch courses')
      const data = await response.json()
      setCourses(data)
    } catch (error) {
      console.error('Error fetching courses:', error)
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Failed to fetch courses',
        background: '#FAF3E4',
        color: '#6F4E37',
      })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchCourses()
    }
  }, [status, router, fetchCourses])

  const openAddModal = () => {
    setEditingCourse(null)
    reset({ name: '', description: '' })
    setModalOpen(true)
  }

  const openEditModal = (course: Course) => {
    setEditingCourse(course)
    reset({ name: course.name, description: course.description })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingCourse(null)
    reset()
  }

  const onSubmit = async (data: CourseFormData) => {
    try {
      const isEdit = Boolean(editingCourse?._id)
      const response = await fetch(
        isEdit ? `/api/courses/${editingCourse!._id}` : '/api/courses',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )
      if (!response.ok) throw new Error('Failed to save course')

      Swal.fire({
        icon: 'success',
        title: isEdit ? 'Updated!' : 'Created!',
        text: `Course ${isEdit ? 'updated' : 'created'} successfully`,
        background: '#FAF3E4',
        color: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      closeModal()
      fetchCourses()
    } catch {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Failed to save course',
        background: '#FAF3E4',
        color: '#6F4E37',
      })
    }
  }

  const deleteCourse = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#6F4E37',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
      background: '#FAF3E4',
      color: '#6F4E37',
    })

    if (result.isConfirmed) {
      try {
        const response = await fetch(`/api/courses/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete course')
        Swal.fire({
          icon: 'success',
          title: 'Deleted!',
          text: 'Course has been deleted.',
          background: '#FAF3E4',
          color: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchCourses()
      } catch {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Failed to delete course',
          background: '#FAF3E4',
          color: '#6F4E37',
        })
      }
    }
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Courses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Courses"
          subtitle="Manage your coffee courses and workshops"
          icon={<FaGraduationCap className="text-base sm:text-lg" />}
          count={courses.length}
          addLabel="Add Course"
          onAdd={openAddModal}
        />

        {courses.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaGraduationCap className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No courses yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Add your first coffee course or workshop.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Add First Course
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => (
              <div
                key={course._id}
                className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl"
              >
                <div className="card-body p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <FaCheckCircle className="text-green-500 mt-1 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-coffee-dark text-base sm:text-lg truncate">
                          {course.name}
                        </h3>
                        <p className="text-coffee-medium text-xs sm:text-sm line-clamp-2 mt-0.5">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-coffee-light/60 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(course)}
                        className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                      >
                        <FaEdit className="text-xs" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => course._id && deleteCourse(course._id)}
                        title="Delete course"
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
        title={editingCourse ? 'Edit Course' : 'Add New Course'}
        subtitle="Enter course title and description"
        icon={<FaGraduationCap />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm flex items-center gap-1.5">
              <FaBook className="text-coffee-brown text-xs" />
              Course Name *
            </label>
            <input
              type="text"
              {...register('name')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.name ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., Latte Art Masterclass"
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm flex items-center gap-1.5">
              <FaChalkboardTeacher className="text-coffee-brown text-xs" />
              Course Description *
            </label>
            <textarea
              {...register('description')}
              rows={4}
              className={`textarea textarea-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl resize-none ${
                errors.description ? 'textarea-error' : 'border-coffee-medium/50'
              }`}
              placeholder="Describe the course content and what students will learn..."
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.description.message}
              </p>
            )}
          </div>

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
                  Saving...
                </>
              ) : (
                <>
                  <FaSave className="mr-1.5" />
                  {editingCourse ? 'Update Course' : 'Add Course'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}