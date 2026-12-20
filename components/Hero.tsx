'use client'

import Image from 'next/image'
import {
  FaInstagram,
  FaLinkedin,
  FaYoutube,
  FaFileDownload,
  FaCoffee,
  FaAward,
  FaGraduationCap,
} from 'react-icons/fa'

export default function Hero() {
  const handleDownloadCV = () => {
    const link = document.createElement('a')
    link.href = '/cv/cv.pdf'
    link.download = 'Khaled_CoffeeMaster_CV.pdf'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const socialLinks = [
    {
      icon: FaInstagram,
      href: 'https://www.instagram.com/khaledsameh37',
      label: 'Instagram',
      color: 'hover:text-pink-600 hover:bg-pink-50',
    },
    {
      icon: FaLinkedin,
      href: 'https://www.linkedin.com/in/khaled-sameh-16a3bb257',
      label: 'LinkedIn',
      color: 'hover:text-blue-600 hover:bg-blue-50',
    },
    {
      icon: FaYoutube,
      href: 'https://www.youtube.com/@khaledsameh1939',
      label: 'YouTube',
      color: 'hover:text-red-600 hover:bg-red-50',
    },
  ]

  const stats = [
    { icon: FaCoffee, number: '4+', label: 'Years Exp.' },
    { icon: FaAward, number: '5000+', label: 'Cups Served' },
    { icon: FaGraduationCap, number: '8+', label: 'Brew Methods' },
  ]

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-linear-to-br from-coffee-light via-amber-50 to-coffee-light py-6 sm:py-12 lg:min-h-[calc(100vh-5rem)] lg:flex lg:items-center"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="flex flex-col lg:flex-row-reverse items-center justify-between gap-6 sm:gap-10 lg:gap-12">
          {/* Portrait First on Mobile, Right Column on Desktop */}
          <div className="relative flex flex-col items-center shrink-0">
            <div className="relative w-44 h-44 sm:w-64 sm:h-64 lg:w-96 lg:h-96 rounded-full overflow-hidden border-[6px] sm:border-8 border-coffee-brown shadow-2xl">
              <Image
                src="/barista-profile.webp"
                alt="Professional Barista - Khaled Sameh"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 640px) 176px, (max-width: 1024px) 256px, 384px"
              />
            </div>

            {/* Floating Role Pill */}
            <div className="-mt-4 relative z-10 px-4 py-1.5 rounded-full bg-coffee-brown text-coffee-light text-xs sm:text-sm font-semibold shadow-lg border-2 border-white flex items-center gap-1.5">
              <FaCoffee className="text-amber-300 text-xs" />
              <span>Professional Barista</span>
            </div>
          </div>

          {/* Content Column */}
          <div className="max-w-xl lg:max-w-2xl text-center lg:text-left">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-coffee-dark leading-tight mb-3">
              Khaled <span className="text-coffee-brown">Sameh</span>
            </h1>

            <p className="text-sm sm:text-base lg:text-lg text-coffee-dark/80 leading-relaxed mb-5 sm:mb-7">
              Dedicated Barista with 4+ years of experience in specialty coffee,
              espresso preparation, and customer service. Skilled in crafting
              high-quality beverages, calibrating equipment, and delivering
              memorable café experiences.
            </p>

            {/* Single-Row 3-Stat Strip */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-5 sm:mb-7">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl sm:rounded-2xl bg-white/85 border border-coffee-medium/30 p-2.5 sm:p-4 text-center shadow-sm"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-coffee-brown text-white flex items-center justify-center mx-auto mb-1.5">
                    <stat.icon className="text-xs sm:text-base" />
                  </div>
                  <div className="text-base sm:text-xl font-bold text-coffee-dark tabular-nums">
                    {stat.number}
                  </div>
                  <div className="text-[11px] sm:text-xs text-coffee-medium font-medium truncate">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Side-by-Side 2-Button CTA Row */}
            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 sm:gap-4 mb-5 sm:mb-7 justify-center lg:justify-start">
              <a
                className="btn btn-md sm:btn-lg bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-md flex items-center justify-center gap-2 rounded-xl text-xs sm:text-base"
                href="https://www.instagram.com/khaledsameh37"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaInstagram className="shrink-0" />
                <span className="truncate">Instagram</span>
              </a>

              <button
                type="button"
                className="btn btn-outline btn-md sm:btn-lg border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white hover:border-coffee-brown flex items-center justify-center gap-2 rounded-xl text-xs sm:text-base"
                onClick={handleDownloadCV}
              >
                <FaFileDownload className="shrink-0" />
                <span className="truncate">Download CV</span>
              </button>
            </div>

            {/* Social Icons */}
            <div className="flex justify-center lg:justify-start gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white border border-coffee-light shadow-sm flex items-center justify-center text-coffee-dark transition-colors ${social.color}`}
                >
                  <social.icon className="text-lg" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}