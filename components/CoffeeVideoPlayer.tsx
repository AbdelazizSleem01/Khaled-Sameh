'use client'

import React, { useRef, useState, useEffect } from 'react'
import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeMute,
  FaExpand,
  FaCompress,
} from 'react-icons/fa'

interface CoffeeVideoPlayerProps {
  src: string
  poster?: string
  title?: string
  className?: string
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function CoffeeVideoPlayer({
  src,
  poster,
  title,
  className = '',
}: CoffeeVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const [hasStarted, setHasStarted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const togglePlay = async () => {
    const video = videoRef.current
    if (!video) return
    if (!hasStarted) setHasStarted(true)

    if (video.paused) {
      try {
        await video.play()
        setIsPlaying(true)
      } catch {
        // Ignore autoplay rejection
      }
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video) return
    const nextTime = Number(e.target.value)
    video.currentTime = nextTime
    setCurrentTime(nextTime)
  }

  const toggleFullscreen = async () => {
    const container = containerRef.current
    if (!container) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (container.requestFullscreen) {
        await container.requestFullscreen()
      }
    } catch {
      // Ignore fullscreen error
    }
  }

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div
      ref={containerRef}
      className={`relative aspect-video w-full bg-[#24160e] overflow-hidden select-none group ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onTimeUpdate={() => {
          if (videoRef.current) setCurrentTime(videoRef.current.currentTime)
        }}
        onLoadedMetadata={() => {
          if (videoRef.current) setDuration(videoRef.current.duration || 0)
        }}
        onPlay={() => {
          setHasStarted(true)
          setIsPlaying(true)
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        className="w-full h-full object-contain cursor-pointer"
      />

      {/* Brand Cover Overlay before first play */}
      {!hasStarted && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={title ? `Play ${title}` : 'Play video'}
          className="absolute inset-0 z-10 flex items-center justify-center bg-linear-to-t from-[#2c1a10]/80 via-[#6f4e37]/30 to-[#2c1a10]/40 transition-opacity"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-coffee-brown/95 hover:bg-coffee-dark text-coffee-light flex items-center justify-center shadow-2xl ring-4 ring-coffee-light/40 transition-transform duration-200 group-hover:scale-110">
            <FaPlay className="text-xl sm:text-2xl ml-1" />
          </span>
        </button>
      )}

      {/* Custom Controls Bar */}
      {hasStarted && (
        <div className="absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-[#1e120b]/95 via-[#2c1a10]/80 to-transparent px-3 pt-6 pb-2.5 sm:px-4 sm:pb-3 transition-opacity duration-200">
          {/* Progress Scrubber */}
          <div className="relative flex items-center mb-2">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek video"
              className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-[#d2b48c]"
              style={{
                background: `linear-gradient(to right, #d2b48c ${progressPercent}%, rgba(250,243,228,0.28) ${progressPercent}%)`,
              }}
            />
          </div>

          {/* Controls Row */}
          <div className="flex items-center justify-between gap-2 text-coffee-light">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-8 h-8 rounded-full bg-coffee-brown/90 hover:bg-coffee-brown flex items-center justify-center text-white transition-colors"
              >
                {isPlaying ? <FaPause className="text-xs" /> : <FaPlay className="text-xs ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                {isMuted ? <FaVolumeMute className="text-sm" /> : <FaVolumeUp className="text-sm" />}
              </button>

              <span className="text-xs font-medium tabular-nums text-coffee-light/90">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              {isFullscreen ? <FaCompress className="text-sm" /> : <FaExpand className="text-sm" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}