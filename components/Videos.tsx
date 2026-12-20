'use client'

import { useEffect, useState } from 'react'
import { motion, easeOut } from 'framer-motion'
import {
  FaPlay,
  FaEye,
  FaExternalLinkAlt,
  FaYoutube,
  FaVideo,
} from 'react-icons/fa'
import Image from 'next/image'
import { parseVideoUrl } from '@/lib/videoUrl'
import CoffeeVideoPlayer from '@/components/CoffeeVideoPlayer'
import CoffeeYouTubePlayer from '@/components/CoffeeYouTubePlayer'

interface Video {
  _id: string
  title: string
  description: string
  url: string
  embedType: string
}

export default function Videos() {
  const [videos, setVideos] = useState<Video[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        setIsLoading(true)
        const response = await fetch('/api/videos')
        if (response.ok) {
          const data = await response.json()
          setVideos(data)
        }
      } catch (error) {
        console.error('Error fetching videos:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchVideos()
  }, [])

  if (isLoading) {
    return (
      <section className="py-20 bg-linear-to-br from-white to-amber-50">
        <div className="container mx-auto px-4 animate-pulse">
          <div className="flex flex-col items-center mb-14 gap-3">
            <div className="w-20 h-20 rounded-full bg-coffee-medium/25" />
            <div className="h-10 w-64 rounded-xl bg-coffee-medium/25" />
            <div className="h-4 w-96 max-w-full rounded-lg bg-coffee-medium/20" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/85 border-2 border-coffee-light overflow-hidden"
              >
                <div className="aspect-video bg-coffee-medium/20" />
                <div className="p-6 space-y-3">
                  <div className="h-6 w-2/3 rounded-lg bg-coffee-medium/25" />
                  <div className="h-4 w-full rounded bg-coffee-medium/15" />
                  <div className="h-4 w-4/5 rounded bg-coffee-medium/15" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      id="videos"
      className="py-20 bg-linear-to-br from-white to-amber-50 relative overflow-hidden"
    >
      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 bg-coffee-brown rounded-full mb-5 shadow-xl">
            <FaPlay className="text-white text-3xl ml-1" />
          </div>

          <h2 className="text-4xl lg:text-6xl font-bold text-coffee-dark mb-4">
            Video <span className="text-coffee-brown">Gallery</span>
          </h2>

          <p className="text-lg sm:text-xl text-coffee-medium max-w-2xl mx-auto leading-relaxed">
            Explore coffee brewing tutorials, latte art masterpieces, and behind-the-scenes
            moments from the world of specialty coffee.
          </p>
        </motion.div>

        {/* Videos Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          {videos.length > 0 ? (
            videos.map((video) => {
              const parsed = parseVideoUrl(video.url)
              const forceExternal = video.embedType === 'link' || parsed.platform === 'external'

              return (
                <motion.div
                  key={video._id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: easeOut }}
                  viewport={{ once: true }}
                  className="group"
                >
                  <div className="card bg-white/95 border-2 border-coffee-light/60 rounded-2xl shadow-lg hover:shadow-2xl transition-shadow duration-300 overflow-hidden h-full flex flex-col">
                    <div className="relative aspect-video bg-[#24160e] overflow-hidden">
                      {/* Brand Watermark */}
                      <div className="absolute top-3 left-3 z-30 pointer-events-none">
                        <div className="bg-coffee-brown/90 backdrop-blur-md rounded-xl p-1 flex items-center shadow-lg border border-white/40">
                          <Image
                            src="/logo.png"
                            alt="logo"
                            width={34}
                            height={34}
                            className="rounded-md"
                          />
                        </div>
                      </div>

                      {forceExternal ? (
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-linear-to-br from-[#3a2417] to-[#24160e] text-coffee-light hover:opacity-95 transition-opacity"
                        >
                          <div className="w-16 h-16 rounded-full bg-coffee-brown text-white flex items-center justify-center mb-3 shadow-xl">
                            <FaExternalLinkAlt className="text-xl" />
                          </div>
                          <span className="text-sm font-semibold">
                            Watch on {parsed.platformLabel}
                          </span>
                          <span className="text-xs text-coffee-light/70 mt-1 max-w-xs truncate">
                            {video.url}
                          </span>
                        </a>
                      ) : parsed.platform === 'direct' ? (
                        <CoffeeVideoPlayer
                          src={parsed.originalUrl}
                          poster={parsed.posterUrl}
                          title={video.title}
                        />
                      ) : parsed.platform === 'youtube' && parsed.youtubeId ? (
                        <CoffeeYouTubePlayer
                          videoId={parsed.youtubeId}
                          posterUrl={parsed.posterUrl}
                          title={video.title}
                        />
                      ) : parsed.embedUrl ? (
                        <iframe
                          src={parsed.embedUrl}
                          title={video.title}
                          loading="lazy"
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-full flex flex-col items-center justify-center text-coffee-light"
                        >
                          <FaVideo className="text-3xl mb-2" />
                          <span className="text-sm">Open Video</span>
                        </a>
                      )}
                    </div>

                    {/* Video Info */}
                    <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-2">
                        <h3
                          dir="auto"
                          className="text-start text-xl sm:text-2xl font-bold text-coffee-dark group-hover:text-coffee-brown transition-colors line-clamp-2"
                        >
                          {video.title}
                        </h3>
                        <p
                          dir="auto"
                          className="text-start text-coffee-medium text-sm sm:text-base leading-relaxed line-clamp-3"
                        >
                          {video.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-coffee-light/60">
                        <span className="flex items-center gap-2 text-xs sm:text-sm font-medium text-coffee-medium">
                          <FaEye className="text-coffee-brown" />
                          {parsed.platformLabel}
                        </span>

                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-sm gap-2"
                        >
                          <FaExternalLinkAlt className="text-xs" />
                          <span>Watch Full</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })
          ) : (
            <div className="col-span-full text-center py-16">
              <FaVideo className="text-6xl text-coffee-medium/50 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-coffee-dark mb-2">Videos Coming Soon</h3>
              <p className="text-coffee-medium max-w-md mx-auto">
                Exciting coffee content is on the way: brewing guides, latte art tutorials,
                and behind-the-scenes from the specialty coffee world.
              </p>
            </div>
          )}
        </div>

        {/* Call to Action */}
        <div className="text-center">
          <div className="bg-coffee-light/85 rounded-3xl p-8 sm:p-10 max-w-3xl mx-auto border-2 border-coffee-brown/20 shadow-xl">
            <h3 className="text-2xl sm:text-3xl font-bold text-coffee-dark mb-3">
              Want More Coffee Content?
            </h3>
            <p className="text-coffee-medium text-base sm:text-lg mb-6">
              Subscribe to our channel for exclusive tutorials, pro tips, and behind-the-scenes content.
            </p>
            <a
              href="https://www.youtube.com/@khaledsameh1939"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-lg bg-coffee-brown hover:bg-coffee-dark text-white border-none shadow-lg"
            >
              <FaYoutube className="text-2xl mr-2" />
              Subscribe on YouTube
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}