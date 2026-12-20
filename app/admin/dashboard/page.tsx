'use client'

import React, { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  FaEye,
  FaVideo,
  FaImages,
  FaCertificate,
  FaBriefcase,
  FaGraduationCap,
  FaUserCog,
  FaChartLine,
  FaCogs,
  FaSignOutAlt,
} from 'react-icons/fa'
import { LuMessageCircle, LuSettings } from 'react-icons/lu'

interface Stats {
  visits: number
  videos: number
  images: number
  certificates: number
  messages?: number
  unreadMessages?: number
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<Stats>({
    visits: 0,
    videos: 0,
    images: 0,
    certificates: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchStats()
    }
  }, [status, router])

  const fetchStats = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/analytics')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/login' })
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark">Loading Dashboard...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    { label: 'Visits', value: stats.visits, icon: FaChartLine },
    { label: 'Videos', value: stats.videos, icon: FaVideo },
    { label: 'Images', value: stats.images, icon: FaImages },
    { label: 'Certs', value: stats.certificates, icon: FaCertificate },
  ]

  const adminLinks = [
    {
      href: '/admin/skills',
      label: 'Skills',
      description: 'Professional skills & icons',
      icon: FaUserCog,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      href: '/admin/courses',
      label: 'Courses',
      description: 'Coffee courses & workshops',
      icon: FaGraduationCap,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      href: '/admin/videos',
      label: 'Videos',
      description: 'Uploads & video links',
      icon: FaVideo,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      href: '/admin/gallery',
      label: 'Gallery',
      description: 'Portfolio photo gallery',
      icon: FaImages,
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
    },
    {
      href: '/admin/certificates',
      label: 'Certificates',
      description: 'Awards & certifications',
      icon: FaCertificate,
      color: 'text-amber-600',
      bgColor: 'bg-amber-100',
    },
    {
      href: '/admin/career',
      label: 'Career',
      description: 'Work history & timeline',
      icon: FaBriefcase,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
    },
    {
      href: '/admin/messages',
      label: 'Messages',
      description: 'Contact inbox & replies',
      icon: LuMessageCircle,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      badge: stats.unreadMessages || 0,
    },
    {
      href: '/admin/settings',
      label: 'Settings',
      description: 'Account & password',
      icon: LuSettings,
      color: 'text-amber-700',
      bgColor: 'bg-amber-100',
    },
  ]

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light">
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-coffee-light px-3 sm:px-6 lg:px-10 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <h1 className="text-lg sm:text-2xl font-bold text-coffee-dark flex items-center gap-2 truncate">
            <FaCogs className="text-coffee-brown shrink-0" />
            <span className="truncate">Admin Dashboard</span>
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => router.push('/')}
              title="View Site"
              aria-label="View Site"
              className="btn btn-sm btn-square sm:w-auto sm:px-4 bg-coffee-brown hover:bg-coffee-dark text-white border-none gap-2"
            >
              <FaEye className="shrink-0" />
              <span className="hidden sm:inline">View Site</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="btn btn-sm btn-square sm:w-auto sm:px-4 btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white hover:border-coffee-brown gap-2"
            >
              <FaSignOutAlt className="shrink-0" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-10 py-5 sm:py-8 space-y-5 sm:space-y-8">
        <div>
          <h2 className="text-xl sm:text-3xl font-bold text-coffee-dark">
            Welcome back, {session?.user?.name || 'Admin'}
          </h2>
          <p className="text-coffee-medium text-xs sm:text-base mt-0.5">
            Manage your portfolio content and track performance
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="h-full rounded-xl sm:rounded-2xl bg-white/90 border border-coffee-medium/40 shadow-sm p-2 sm:p-5 flex flex-col items-center sm:items-stretch text-center sm:text-left justify-between gap-1.5 sm:gap-2"
            >
              <div className="flex flex-col-reverse sm:flex-row items-center sm:justify-between gap-1 sm:gap-2 w-full">
                <span className="text-[11px] sm:text-sm font-semibold text-coffee-medium leading-tight whitespace-nowrap">
                  {stat.label}
                </span>
                <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-linear-to-r from-amber-700 to-amber-500 text-white flex items-center justify-center shrink-0">
                  <stat.icon className="text-xs sm:text-base" />
                </span>
              </div>
              <p className="text-lg sm:text-3xl font-bold text-coffee-dark tabular-nums leading-none">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {adminLinks.map((link) => (
            <Link key={link.href} href={link.href} className="group block h-full">
              <div className="h-full rounded-xl sm:rounded-2xl bg-white border border-coffee-light shadow-sm hover:shadow-coffee hover:border-coffee-medium transition-all p-3.5 sm:p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl ${link.bgColor} ${link.color} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                    >
                      <link.icon className="text-lg sm:text-xl" />
                    </div>
                    {link.badge ? (
                      <span className="badge badge-sm bg-red-500 border-none text-white tabular-nums">
                        {link.badge}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-bold text-coffee-dark group-hover:text-coffee-brown transition-colors text-sm sm:text-lg truncate">
                    {link.label}
                  </h3>
                  <p className="text-coffee-medium text-xs sm:text-sm mt-0.5 line-clamp-2">
                    {link.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-coffee-light/60 flex items-center justify-between text-xs sm:text-sm font-semibold text-coffee-brown">
                  <span>Manage</span>
                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}