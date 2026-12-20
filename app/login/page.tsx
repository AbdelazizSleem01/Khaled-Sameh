'use client'

import { useState, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaCoffee,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaKey,
  FaPaperPlane,
} from 'react-icons/fa'

type LoginTab = 'password' | 'otp'

export default function Login() {
  const { status } = useSession()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<LoginTab>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/admin/dashboard')
    }
  }, [status, router])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')

    try {
      const result = await signIn('credentials', {
        email: email.trim(),
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid email or password')
      } else {
        router.replace('/admin/dashboard')
      }
    } catch {
      setError('Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address first')
      return
    }
    setSendingOtp(true)
    setError('')
    setInfo('')

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      if (res.ok) {
        setOtpSent(true)
        setCooldown(60)
        setInfo('If this email matches the admin account, a 6-digit login code has been sent.')
      } else {
        setError('Could not send login code. Please try again.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otp.trim()) {
      setError('Please enter the 6-digit code')
      return
    }
    setLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        email: email.trim(),
        otp: otp.trim(),
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid or expired verification code')
      } else {
        router.replace('/admin/dashboard')
      }
    } catch {
      setError('Verification failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-3" />
          <p className="text-coffee-dark text-sm">Checking session...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light p-4">
      <div className="card bg-white shadow-2xl w-full max-w-md border border-coffee-light rounded-2xl">
        <div className="card-body p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-coffee-brown rounded-full flex items-center justify-center mx-auto mb-3 shadow-md">
              <FaCoffee className="text-white text-2xl" />
            </div>
            <h1 className="text-2xl font-bold text-coffee-dark mb-1">Admin Login</h1>
            <p className="text-sm text-coffee-medium">Access your portfolio dashboard</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 bg-coffee-light/70 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab('password')
                setError('')
                setInfo('')
              }}
              className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'password'
                  ? 'bg-coffee-brown text-white shadow-sm'
                  : 'text-coffee-dark hover:bg-white/60'
              }`}
            >
              <FaLock className="text-xs" />
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('otp')
                setError('')
                setInfo('')
              }}
              className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                activeTab === 'otp'
                  ? 'bg-coffee-brown text-white shadow-sm'
                  : 'text-coffee-dark hover:bg-white/60'
              }`}
            >
              <FaKey className="text-xs" />
              Email Code
            </button>
          </div>

          {error && (
            <div className="alert alert-error text-sm py-2.5 mb-4 rounded-xl">
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="alert bg-amber-50 border border-coffee-medium/40 text-coffee-dark text-sm py-2.5 mb-4 rounded-xl">
              <span>{info}</span>
            </div>
          )}

          {activeTab === 'password' ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-coffee-dark font-medium">Email</span>
                </label>
                <div className="relative">
                  <FaEnvelope className="absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input input-bordered w-full pl-10 bg-coffee-light/50 border-coffee-medium text-coffee-dark rounded-xl"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-coffee-dark font-medium">Password</span>
                </label>
                <div className="relative">
                  <FaLock className="absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input input-bordered w-full pl-10 pr-10 bg-coffee-light/50 border-coffee-medium text-coffee-dark rounded-xl"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-medium hover:text-coffee-dark p-1"
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full mt-2 rounded-xl text-base"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="loading loading-spinner loading-sm" />
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="form-control">
                <label className="label py-1">
                  <span className="label-text text-coffee-dark font-medium">Admin Email</span>
                </label>
                <div className="relative">
                  <FaEnvelope className="absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input input-bordered w-full pl-10 bg-coffee-light/50 border-coffee-medium text-coffee-dark rounded-xl"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp || cooldown > 0}
                className="btn btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white w-full rounded-xl gap-2"
              >
                {sendingOtp ? (
                  <>
                    <span className="loading loading-spinner loading-xs" />
                    Sending Code...
                  </>
                ) : cooldown > 0 ? (
                  `Resend code in ${cooldown}s`
                ) : (
                  <>
                    <FaPaperPlane className="text-xs" />
                    {otpSent ? 'Resend 6-Digit Code' : 'Send 6-Digit Code'}
                  </>
                )}
              </button>

              {otpSent && (
                <>
                  <div className="form-control">
                    <label className="label py-1">
                      <span className="label-text text-coffee-dark font-medium">
                        6-Digit Verification Code
                      </span>
                    </label>
                    <div className="relative">
                      <FaKey className="absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium" />
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="input input-bordered w-full pl-10 tracking-[0.35em] font-mono text-lg bg-coffee-light/50 border-coffee-medium text-coffee-dark rounded-xl"
                        placeholder="000000"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="btn btn-primary w-full rounded-xl text-base"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <span className="loading loading-spinner loading-sm" />
                        Verifying...
                      </span>
                    ) : (
                      'Verify & Sign In'
                    )}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}