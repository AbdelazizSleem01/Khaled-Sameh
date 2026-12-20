'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaEdit,
  FaTrash,
  FaSave,
  FaCogs,
  FaSortNumericDown,
  FaCheckCircle,
  FaExclamationTriangle,
  FaCoffee,
  FaMugHot,
  FaSeedling,
  FaAward,
  FaFire,
  FaStar,
  FaChartLine,
  FaUsers,
  FaLightbulb,
  FaHeart,
  FaRocket,
  FaMagic,
  FaCrown,
  FaGraduationCap,
  FaBriefcase,
  FaCamera,
  FaVideo,
  FaMusic,
  FaPaintBrush,
  FaCode,
  FaMobile,
  FaLaptop,
  FaCloud,
  FaLeaf,
  FaSun,
  FaMoon,
  FaGlobe,
  FaToolbox,
  FaCog,
  FaWrench,
  FaBolt,
  FaShieldAlt,
  FaBook,
  FaCertificate,
  FaMedal,
  FaTrophy,
  FaGem,
  FaUserTie,
  FaUserGraduate,
  FaUserCog,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'

const skillSchema = z.object({
  name: z.string().min(1, 'Skill name is required'),
  order: z.number().min(0).optional(),
  icon: z.string().min(1, 'Icon is required'),
})

type SkillFormData = z.infer<typeof skillSchema>
type Skill = SkillFormData & { _id?: string }

const availableIcons = [
  { name: 'FaCoffee', component: FaCoffee, label: 'Coffee' },
  { name: 'FaMugHot', component: FaMugHot, label: 'Mug' },
  { name: 'FaSeedling', component: FaSeedling, label: 'Seedling' },
  { name: 'FaAward', component: FaAward, label: 'Award' },
  { name: 'FaFire', component: FaFire, label: 'Fire' },
  { name: 'FaStar', component: FaStar, label: 'Star' },
  { name: 'FaChartLine', component: FaChartLine, label: 'Chart' },
  { name: 'FaUsers', component: FaUsers, label: 'Users' },
  { name: 'FaLightbulb', component: FaLightbulb, label: 'Lightbulb' },
  { name: 'FaHeart', component: FaHeart, label: 'Heart' },
  { name: 'FaRocket', component: FaRocket, label: 'Rocket' },
  { name: 'FaMagic', component: FaMagic, label: 'Magic' },
  { name: 'FaCrown', component: FaCrown, label: 'Crown' },
  { name: 'FaGraduationCap', component: FaGraduationCap, label: 'Graduation' },
  { name: 'FaBriefcase', component: FaBriefcase, label: 'Briefcase' },
  { name: 'FaCamera', component: FaCamera, label: 'Camera' },
  { name: 'FaVideo', component: FaVideo, label: 'Video' },
  { name: 'FaMusic', component: FaMusic, label: 'Music' },
  { name: 'FaPaintBrush', component: FaPaintBrush, label: 'Paint' },
  { name: 'FaCode', component: FaCode, label: 'Code' },
  { name: 'FaMobile', component: FaMobile, label: 'Mobile' },
  { name: 'FaLaptop', component: FaLaptop, label: 'Laptop' },
  { name: 'FaCloud', component: FaCloud, label: 'Cloud' },
  { name: 'FaLeaf', component: FaLeaf, label: 'Leaf' },
  { name: 'FaSun', component: FaSun, label: 'Sun' },
  { name: 'FaMoon', component: FaMoon, label: 'Moon' },
  { name: 'FaGlobe', component: FaGlobe, label: 'Globe' },
  { name: 'FaToolbox', component: FaToolbox, label: 'Toolbox' },
  { name: 'FaCog', component: FaCog, label: 'Cog' },
  { name: 'FaWrench', component: FaWrench, label: 'Wrench' },
  { name: 'FaBolt', component: FaBolt, label: 'Bolt' },
  { name: 'FaShieldAlt', component: FaShieldAlt, label: 'Shield' },
  { name: 'FaBook', component: FaBook, label: 'Book' },
  { name: 'FaCertificate', component: FaCertificate, label: 'Certificate' },
  { name: 'FaMedal', component: FaMedal, label: 'Medal' },
  { name: 'FaTrophy', component: FaTrophy, label: 'Trophy' },
  { name: 'FaGem', component: FaGem, label: 'Gem' },
  { name: 'FaUserTie', component: FaUserTie, label: 'Business' },
  { name: 'FaUserGraduate', component: FaUserGraduate, label: 'Graduate' },
  { name: 'FaUserCog', component: FaUserCog, label: 'Settings' },
]

export default function SkillsManager() {
  const { status } = useSession()
  const router = useRouter()
  const [skills, setSkills] = useState<Skill[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null)
  const [selectedIcon, setSelectedIcon] = useState('FaCoffee')

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SkillFormData>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: '',
      order: 0,
      icon: 'FaCoffee',
    },
  })

  const fetchSkills = useCallback(async () => {
    try {
      setIsLoading(true)
      const response = await fetch('/api/skills')
      if (!response.ok) throw new Error('Failed to fetch skills')
      const data = await response.json()
      setSkills(data)
    } catch (error) {
      console.error('Error fetching skills:', error)
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Failed to fetch skills',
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
      fetchSkills()
    }
  }, [status, router, fetchSkills])

  const openAddModal = () => {
    setEditingSkill(null)
    setSelectedIcon('FaCoffee')
    reset({ name: '', order: 0, icon: 'FaCoffee' })
    setModalOpen(true)
  }

  const openEditModal = (skill: Skill) => {
    setEditingSkill(skill)
    const iconName = skill.icon || 'FaCoffee'
    setSelectedIcon(iconName)
    reset({
      name: skill.name,
      order: skill.order || 0,
      icon: iconName,
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingSkill(null)
    reset()
  }

  const onSubmit = async (data: SkillFormData) => {
    try {
      const isEdit = Boolean(editingSkill?._id)
      const response = await fetch(
        isEdit ? `/api/skills/${editingSkill!._id}` : '/api/skills',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      )
      if (!response.ok) throw new Error('Failed to save skill')

      Swal.fire({
        icon: 'success',
        title: isEdit ? 'Updated!' : 'Created!',
        text: `Skill ${isEdit ? 'updated' : 'created'} successfully`,
        background: '#FAF3E4',
        color: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      closeModal()
      fetchSkills()
    } catch {
      Swal.fire({
        icon: 'error',
        title: 'Error!',
        text: 'Failed to save skill',
        background: '#FAF3E4',
        color: '#6F4E37',
      })
    }
  }

  const deleteSkill = async (id: string) => {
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
        const response = await fetch(`/api/skills/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete skill')
        Swal.fire({
          icon: 'success',
          title: 'Deleted!',
          text: 'Skill has been deleted.',
          background: '#FAF3E4',
          color: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchSkills()
      } catch {
        Swal.fire({
          icon: 'error',
          title: 'Error!',
          text: 'Failed to delete skill',
          background: '#FAF3E4',
          color: '#6F4E37',
        })
      }
    }
  }

  const getIconComponent = (iconName: string) => {
    const found = availableIcons.find((ic) => ic.name === iconName)
    return found ? found.component : FaCoffee
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Skills...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-5xl mx-auto">
        <AdminPageHeader
          title="Skills"
          subtitle="Manage your professional skills and icons"
          icon={<FaCogs className="text-base sm:text-lg" />}
          count={skills.length}
          addLabel="Add Skill"
          onAdd={openAddModal}
        />

        {skills.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaCoffee className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No skills yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Add your first professional skill to display on your portfolio.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Add First Skill
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {skills.map((skill) => {
              const IconComponent = getIconComponent(skill.icon)
              return (
                <div
                  key={skill._id}
                  className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl"
                >
                  <div className="card-body p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-coffee-light flex items-center justify-center shrink-0">
                        <IconComponent className="text-coffee-brown text-xl" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <FaCheckCircle className="text-green-500 text-xs shrink-0" />
                          <h3 className="font-bold text-coffee-dark text-sm sm:text-base truncate">
                            {skill.name}
                          </h3>
                        </div>
                        <span className="badge badge-xs badge-outline border-coffee-medium text-coffee-dark mt-1">
                          Order: {skill.order || 0}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-end pt-2 border-t border-coffee-light/60">
                      <button
                        type="button"
                        onClick={() => openEditModal(skill)}
                        className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                      >
                        <FaEdit className="text-xs" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => skill._id && deleteSkill(skill._id)}
                        title="Delete skill"
                        className="btn btn-sm bg-red-500 hover:bg-red-600 text-white border-none"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AdminModal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingSkill ? 'Edit Skill' : 'Add New Skill'}
        subtitle="Set skill name, order, and icon"
        icon={<FaCogs />}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
                Skill Name *
              </label>
              <input
                type="text"
                {...register('name')}
                className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                  errors.name ? 'input-error' : 'border-coffee-medium/50'
                }`}
                placeholder="e.g., Latte Art, Espresso Extraction"
              />
              {errors.name && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <FaExclamationTriangle /> {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm flex items-center gap-1">
                <FaSortNumericDown className="text-xs text-coffee-brown" />
                Order
              </label>
              <input
                type="number"
                min={0}
                {...register('order', { valueAsNumber: true })}
                className="input input-bordered w-full bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Select Icon *
            </label>
            <input type="hidden" {...register('icon')} />
            <div className="p-3 bg-coffee-light/35 rounded-xl border border-coffee-light">
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-44 overflow-y-auto">
                {availableIcons.map((icon) => (
                  <button
                    key={icon.name}
                    type="button"
                    title={icon.label}
                    onClick={() => {
                      setSelectedIcon(icon.name)
                      setValue('icon', icon.name, { shouldValidate: true })
                    }}
                    className={`p-2.5 rounded-lg flex items-center justify-center transition-all ${
                      selectedIcon === icon.name
                        ? 'bg-coffee-brown text-white shadow-sm'
                        : 'bg-white text-coffee-dark hover:bg-coffee-medium/30'
                    }`}
                  >
                    <icon.component className="text-base" />
                  </button>
                ))}
              </div>
            </div>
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
                  {editingSkill ? 'Update Skill' : 'Add Skill'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}