'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FaHome,
  FaUser,
  FaGraduationCap,
  FaTrophy,
  FaVideo,
  FaImages,
  FaCertificate,
  FaBriefcase,
  FaEnvelope,
  FaBars,
  FaTimes,
  FaInstagram,
  FaLinkedin,
  FaYoutube,
  FaEllipsisH,
  FaCogs,
} from 'react-icons/fa'

export default function Navbar() {
  const pathname = usePathname()
  const { status } = useSession()
  const isAdminAuthenticated = status === 'authenticated'

  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [showMoreMenu, setShowMoreMenu] = useState(false)

  const hideNavbar = pathname?.startsWith('/admin') || pathname === '/login'

  useEffect(() => {
    if (hideNavbar) return
    const handleScroll = () => {
      setScrolled(window.scrollY > 40)

      const sections = [
        'home',
        'skills',
        'courses',
        'achievements',
        'videos',
        'gallery',
        'certificates',
        'career',
        'contact',
      ]
      const currentSection = sections.find((section) => {
        const element = document.getElementById(section)
        if (element) {
          const rect = element.getBoundingClientRect()
          return rect.top <= 110 && rect.bottom >= 110
        }
        return false
      })
      if (currentSection) {
        setActiveSection(currentSection)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [hideNavbar])

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen])

  if (hideNavbar) return null

  const navItems = [
    { name: 'Home', href: '#home', icon: FaHome, id: 'home', priority: true },
    { name: 'Skills', href: '#skills', icon: FaUser, id: 'skills', priority: true },
    { name: 'Courses', href: '#courses', icon: FaGraduationCap, id: 'courses', priority: true },
    { name: 'Achievements', href: '#achievements', icon: FaTrophy, id: 'achievements', priority: false },
    { name: 'Videos', href: '#videos', icon: FaVideo, id: 'videos', priority: false },
    { name: 'Gallery', href: '#gallery', icon: FaImages, id: 'gallery', priority: false },
    { name: 'Certificates', href: '#certificates', icon: FaCertificate, id: 'certificates', priority: false },
    { name: 'Career', href: '#career', icon: FaBriefcase, id: 'career', priority: false },
    { name: 'Contact', href: '#contact', icon: FaEnvelope, id: 'contact', priority: true },
  ]

  const priorityItems = navItems.filter((item) => item.priority)
  const secondaryItems = navItems.filter((item) => !item.priority)

  const socialLinks = [
    {
      icon: FaInstagram,
      href: 'https://www.instagram.com/khaledsameh37',
      color: 'hover:bg-pink-500 hover:text-white',
      label: 'Instagram',
    },
    {
      icon: FaLinkedin,
      href: 'https://www.linkedin.com/in/khaled-sameh-16a3bb257',
      color: 'hover:bg-blue-600 hover:text-white',
      label: 'LinkedIn',
    },
    {
      icon: FaYoutube,
      href: 'https://www.youtube.com/@khaledsameh1939',
      color: 'hover:bg-red-600 hover:text-white',
      label: 'YouTube',
    },
  ]

  const scrollToSection = (href: string, id: string) => {
    setIsOpen(false)
    setShowMoreMenu(false)
    setActiveSection(id)
    const element = document.querySelector(href)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-lg shadow-lg shadow-coffee-brown/15 py-1.5 border-b border-coffee-light/40'
            : 'bg-coffee-light/85 backdrop-blur-md py-2'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-13 sm:h-16">
            {/* Logo */}
            <button
              type="button"
              className="flex items-center gap-2.5 cursor-pointer shrink-0 text-left"
              onClick={() => scrollToSection('#home', 'home')}
            >
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-linear-to-br from-coffee-brown to-amber-700 rounded-xl flex items-center justify-center shadow-md shrink-0">
                <Image
                  src="/logo.png"
                  alt="Khaled Coffee Master Logo"
                  width={36}
                  height={36}
                  className="w-7 h-7 sm:w-9 sm:h-9 object-contain rounded-md"
                />
              </div>
              <div>
                <span className="block text-base sm:text-xl font-bold text-coffee-dark leading-tight">
                  Khaled
                </span>
                <span className="block text-[11px] sm:text-xs text-coffee-medium font-medium -mt-0.5">
                  Coffee Master
                </span>
              </div>
            </button>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center space-x-1 flex-1 justify-center max-w-2xl">
              {priorityItems.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => scrollToSection(item.href, item.id)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors relative shrink-0 ${
                    activeSection === item.id
                      ? 'text-coffee-brown bg-coffee-light/60'
                      : 'text-coffee-dark hover:text-coffee-brown hover:bg-coffee-light/35'
                  }`}
                >
                  <item.icon className="text-base" />
                  <span className="font-semibold whitespace-nowrap">{item.name}</span>
                </button>
              ))}

              {secondaryItems.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowMoreMenu((v) => !v)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-xl transition-colors ${
                      showMoreMenu
                        ? 'text-coffee-brown bg-coffee-light/60'
                        : 'text-coffee-dark hover:text-coffee-brown hover:bg-coffee-light/35'
                    }`}
                  >
                    <FaEllipsisH className="text-base" />
                    <span className="font-semibold">More</span>
                  </button>

                  <AnimatePresence>
                    {showMoreMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-coffee-light py-2 z-50"
                      >
                        {secondaryItems.map((item) => (
                          <button
                            key={item.name}
                            type="button"
                            onClick={() => scrollToSection(item.href, item.id)}
                            className={`flex items-center space-x-3 w-full px-4 py-2.5 text-sm transition-colors ${
                              activeSection === item.id
                                ? 'text-coffee-brown bg-coffee-light/40 font-semibold'
                                : 'text-coffee-dark hover:text-coffee-brown hover:bg-coffee-light/25'
                            }`}
                          >
                            <item.icon className="text-base shrink-0" />
                            <span className="whitespace-nowrap">{item.name}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Desktop Socials + Authenticated Dashboard Button */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              {socialLinks.map((social) => (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className={`w-9 h-9 rounded-xl bg-coffee-light flex items-center justify-center text-coffee-dark transition-colors ${social.color} shadow-sm`}
                >
                  <social.icon className="text-base" />
                </a>
              ))}

              {isAdminAuthenticated && (
                <Link
                  href="/admin/dashboard"
                  className="btn btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none rounded-xl gap-1.5 ml-1"
                >
                  <FaCogs className="text-xs" />
                  Dashboard
                </Link>
              )}
            </div>

            {/* Mobile Right Actions: Authenticated Admin Button + Hamburger */}
            <div className="flex lg:hidden items-center gap-2 shrink-0">
              {isAdminAuthenticated && (
                <Link
                  href="/admin/dashboard"
                  className="btn btn-xs sm:btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none rounded-lg gap-1 px-2.5"
                >
                  <FaCogs className="text-xs" />
                  <span>Admin</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className="w-10 h-10 flex items-center justify-center bg-white rounded-xl text-coffee-dark border border-coffee-light shadow-sm"
                aria-label="Toggle menu"
              >
                {isOpen ? <FaTimes className="text-lg" /> : <FaBars className="text-lg" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Top Spacer (moves navbar padding inside Navbar so admin/login have 0 gap) */}
      <div className="h-16 sm:h-20" aria-hidden="true" />

      {/* Full-Screen Mobile Menu Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'tween', duration: 0.22 }}
            className="fixed inset-0 h-dvh w-full z-[60] lg:hidden bg-linear-to-b from-white to-amber-50 overflow-y-auto overflow-x-hidden overscroll-contain flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-4 py-4 border-b border-coffee-light bg-white/90 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 bg-linear-to-br from-coffee-brown to-amber-700 rounded-xl flex items-center justify-center shadow-sm">
                  <Image
                    src="/logo.png"
                    alt="Khaled Coffee Master Logo"
                    width={32}
                    height={32}
                    className="w-7 h-7 object-contain rounded-md"
                  />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-coffee-dark leading-tight">Khaled</h2>
                  <p className="text-xs text-coffee-medium font-medium">Coffee Master</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-coffee-light text-coffee-dark hover:bg-coffee-medium hover:text-white transition-colors"
              >
                <FaTimes />
              </button>
            </div>

            {/* Navigation Items */}
            <div className="p-4 flex-1 space-y-1.5">
              {navItems.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => scrollToSection(item.href, item.id)}
                  className={`flex items-center gap-3.5 w-full px-4 py-3.5 rounded-xl transition-colors ${
                    activeSection === item.id
                      ? 'bg-coffee-light text-coffee-brown font-bold'
                      : 'text-coffee-dark hover:bg-coffee-light/50 font-semibold'
                  }`}
                >
                  <item.icon className="text-lg shrink-0" />
                  <span className="text-base">{item.name}</span>
                  {activeSection === item.id && (
                    <span className="ml-auto w-2 h-2 bg-coffee-brown rounded-full" />
                  )}
                </button>
              ))}

              {isAdminAuthenticated && (
                <Link
                  href="/admin/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3.5 w-full px-4 py-3.5 rounded-xl bg-coffee-brown text-white font-semibold mt-3"
                >
                  <FaCogs className="text-lg shrink-0" />
                  <span className="text-base">Admin Dashboard</span>
                </Link>
              )}
            </div>

            {/* Social Links Footer */}
            <div className="p-4 border-t border-coffee-light bg-white/80 flex justify-center gap-3 shrink-0">
              {socialLinks.map((social) => (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className={`w-11 h-11 rounded-xl bg-coffee-light flex items-center justify-center text-coffee-dark transition-colors ${social.color}`}
                >
                  <social.icon className="text-lg" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop for More Menu */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-40 hidden lg:block"
          onClick={() => setShowMoreMenu(false)}
        />
      )}
    </>
  )
}