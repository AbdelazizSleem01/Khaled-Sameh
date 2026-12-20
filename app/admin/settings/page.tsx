'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaUserCog,
  FaEnvelope,
  FaLock,
  FaKey,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSave,
  FaShieldAlt,
  FaCalendarAlt,
  FaUser,
  FaEye,
  FaEyeSlash,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'

export default function AdminSettings() {
  const { data: session, status, update } = useSession()
  const router = useRouter()

  const [formData, setFormData] = useState({
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.email) {
      setFormData((prev) => ({ ...prev, email: session.user.email || '' }))
    }
  }, [status, session, router])

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (notification) setNotification(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setNotification(null)

    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      setNotification({ type: 'error', message: 'New passwords do not match' })
      setLoading(false)
      return
    }

    if (formData.newPassword && formData.newPassword.length < 6) {
      setNotification({
        type: 'error',
        message: 'New password must be at least 6 characters long',
      })
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword || undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong')
      }

      setNotification({ type: 'success', message: 'Profile updated successfully!' })
      setFormData((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }))

      if (formData.email !== session?.user?.email) {
        await update({ email: formData.email })
      }
    } catch (error) {
      setNotification({
        type: 'error',
        message: error instanceof Error ? error.message : 'Something went wrong',
      })
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Settings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeader
          title="Admin Settings"
          subtitle="Manage your account email and password security"
          icon={<FaUserCog className="text-base sm:text-lg" />}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="card bg-white/90 border border-coffee-light shadow-coffee rounded-2xl order-2 lg:order-1">
            <div className="card-body p-5 sm:p-6">
              <div className="text-center mb-5">
                <div className="w-16 h-16 rounded-full bg-coffee-brown text-white text-2xl font-bold flex items-center justify-center mx-auto mb-3">
                  {session?.user?.name?.charAt(0) || 'A'}
                </div>
                <h3 className="text-lg font-bold text-coffee-dark truncate">
                  {session?.user?.name || 'Admin User'}
                </h3>
                <p className="text-coffee-medium text-xs sm:text-sm truncate">
                  {session?.user?.email}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-coffee-light/40 rounded-xl">
                  <FaShieldAlt className="text-coffee-brown shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-coffee-dark text-sm">Admin Access</p>
                    <p className="text-coffee-medium text-xs">Full system permissions</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-coffee-light/40 rounded-xl">
                  <FaCalendarAlt className="text-coffee-brown shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-coffee-dark text-sm">Email OTP</p>
                    <p className="text-coffee-medium text-xs">
                      Use a real inbox you can access to receive login codes
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card bg-white/90 border border-coffee-light shadow-coffee rounded-2xl lg:col-span-2 order-1 lg:order-2">
            <div className="card-body p-5 sm:p-6">
              <h2 className="text-lg sm:text-xl font-bold text-coffee-dark mb-1 flex items-center gap-2">
                <FaLock className="text-coffee-brown" />
                Account &amp; Security
              </h2>
              <p className="text-coffee-medium text-xs sm:text-sm mb-5">
                Update your admin email address and password
              </p>

              {notification && (
                <div
                  className={`alert border mb-5 rounded-xl text-sm ${
                    notification.type === 'success'
                      ? 'bg-green-50 border-green-300 text-green-800'
                      : 'bg-red-50 border-red-300 text-red-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {notification.type === 'success' ? (
                      <FaCheckCircle className="text-green-600 shrink-0" />
                    ) : (
                      <FaExclamationTriangle className="text-red-600 shrink-0" />
                    )}
                    <span className="font-medium">{notification.message}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-coffee-dark font-semibold text-sm flex items-center gap-1.5">
                      <FaEnvelope className="text-coffee-brown text-xs" />
                      Email Address *
                    </span>
                  </label>
                  <div className="relative">
                    <FaUser className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className="input input-bordered w-full pl-10 bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-coffee-dark font-semibold text-sm">
                      Current Password *
                    </span>
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={formData.currentPassword}
                      onChange={(e) => handleChange('currentPassword', e.target.value)}
                      className="input input-bordered w-full pl-10 pr-10 bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
                      placeholder="Enter your current password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword((v) => !v)}
                      aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-medium hover:text-coffee-dark p-1"
                    >
                      {showCurrentPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  <p className="text-xs text-coffee-medium mt-1">Required to save any changes</p>
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-coffee-dark font-semibold text-sm">
                      New Password
                    </span>
                  </label>
                  <div className="relative">
                    <FaKey className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={formData.newPassword}
                      onChange={(e) => handleChange('newPassword', e.target.value)}
                      className="input input-bordered w-full pl-10 pr-10 bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
                      placeholder="Leave blank to keep current password"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-medium hover:text-coffee-dark p-1"
                    >
                      {showNewPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                <div className="form-control">
                  <label className="label py-1">
                    <span className="label-text text-coffee-dark font-semibold text-sm">
                      Confirm New Password {formData.newPassword ? '*' : ''}
                    </span>
                  </label>
                  <div className="relative">
                    <FaCheckCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={formData.confirmPassword}
                      onChange={(e) => handleChange('confirmPassword', e.target.value)}
                      className="input input-bordered w-full pl-10 pr-10 bg-coffee-light/30 border-coffee-medium/50 text-coffee-dark rounded-xl"
                      placeholder="Confirm your new password"
                      required={Boolean(formData.newPassword)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-medium hover:text-coffee-dark p-1"
                    >
                      {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                {formData.newPassword && (
                  <div className="bg-coffee-light/40 p-3 rounded-xl border border-coffee-light">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-coffee-dark">Password Strength</span>
                      <span className="text-coffee-medium">
                        {formData.newPassword.length >= 8
                          ? 'Strong'
                          : formData.newPassword.length >= 6
                          ? 'Medium'
                          : 'Weak'}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          formData.newPassword.length >= 8
                            ? 'bg-green-500'
                            : formData.newPassword.length >= 6
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{
                          width: `${Math.min((formData.newPassword.length / 12) * 100, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn w-full bg-coffee-brown hover:bg-coffee-dark border-none text-white rounded-xl mt-2"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="loading loading-spinner loading-sm" />
                      Saving Changes...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FaSave />
                      Save Changes
                    </span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}