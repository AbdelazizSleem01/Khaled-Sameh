'use client'

import React, { useRef, useState, useEffect, useCallback } from 'react'
import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeMute,
  FaExpand,
  FaCompress,
} from 'react-icons/fa'

interface CoffeeYouTubePlayerProps {
  videoId: string
  title?: string
  posterUrl?: string
  className?: string
}

interface YTPlayer {
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  isMuted: () => boolean
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
  destroy: () => void
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string
          playerVars?: Record<string, string | number>
          events?: {
            onReady?: (event: { target: YTPlayer }) => void
            onStateChange?: (event: { data: number }) => void
          }
        }
      ) => YTPlayer
      PlayerState?: {
        PLAYING: number
        PAUSED: number
        ENDED: number
      }
    }
    onYouTubeIframeAPIReady?: () => void
  }
}

let ytApiPromise: Promise<void> | null = null

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.YT?.Player) return Promise.resolve()
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise<void>((resolve) => {
    const existingCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      existingCallback?.()
      resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    document.head.appendChild(script)
  })

  return ytApiPromise
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function CoffeeYouTubePlayer({
  videoId,
  title,
  posterUrl,
  className = '',
}: CoffeeYouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YTPlayer | null>(null)

  const [activated, setActivated] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const coverUrl = posterUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current)
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    if (!activated) return
    let cancelled = false

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !mountRef.current || !window.YT?.Player) return

      const player = new window.YT.Player(mountRef.current, {
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          disablekb: 1,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return
            playerRef.current = event.target
            setIsReady(true)
            setDuration(event.target.getDuration() || 0)
            event.target.playVideo()
          },
          onStateChange: (event) => {
            if (cancelled) return
            const playingState = window.YT?.PlayerState?.PLAYING ?? 1
            const endedState = window.YT?.PlayerState?.ENDED ?? 0
            setIsPlaying(event.data === playingState)
            if (event.data === playingState && playerRef.current) {
              setDuration(playerRef.current.getDuration() || 0)
            }
            if (event.data === endedState) {
              setIsPlaying(false)
            }
          },
        },
      })

      playerRef.current = player
    })

    return () => {
      cancelled = true
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // Ignore destroy error
        }
        playerRef.current = null
      }
    }
  }, [activated, videoId])

  useEffect(() => {
    if (!isReady || !isPlaying) return
    const timer = window.setInterval(() => {
      if (playerRef.current) {
        setCurrentTime(playerRef.current.getCurrentTime() || 0)
        const d = playerRef.current.getDuration()
        if (d > 0) setDuration(d)
      }
    }, 500)
    return () => window.clearInterval(timer)
  }, [isReady, isPlaying])

  const togglePlay = useCallback(() => {
    if (!activated) {
      setActivated(true)
      return
    }
    const player = playerRef.current
    if (!player) return
    if (isPlaying) {
      player.pauseVideo()
      setIsPlaying(false)
    } else {
      player.playVideo()
      setIsPlaying(true)
    }
  }, [activated, isPlaying])

  const toggleMute = () => {
    const player = playerRef.current
    if (!player) return
    if (isMuted) {
      player.unMute()
      setIsMuted(false)
    } else {
      player.mute()
      setIsMuted(true)
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const player = playerRef.current
    if (!player) return
    const nextTime = Number(e.target.value)
    player.seekTo(nextTime, true)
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
      {/* Lazy-loaded cover until clicked */}
      {!activated ? (
        <button
          type="button"
          onClick={() => setActivated(true)}
          aria-label={title ? `Play ${title}` : 'Play YouTube video'}
          className="relative w-full h-full block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverUrl}
            alt={title || 'Video cover'}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-linear-to-t from-[#2c1a10]/80 via-[#6f4e37]/30 to-[#2c1a10]/40">
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-coffee-brown/95 hover:bg-coffee-dark text-coffee-light flex items-center justify-center shadow-2xl ring-4 ring-coffee-light/40 transition-transform duration-200 group-hover:scale-110">
              <FaPlay className="text-xl sm:text-2xl ml-1" />
            </span>
          </span>
        </button>
      ) : (
        <>
          <div
            ref={mountRef}
            className="w-full h-full [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:border-0"
          />

          {/* Transparent click layer to toggle play/pause cleanly */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="absolute inset-0 bottom-14 z-10 bg-transparent cursor-pointer"
          />

          {/* Custom Controls Bar */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-[#1e120b]/95 via-[#2c1a10]/80 to-transparent px-3 pt-6 pb-2.5 sm:px-4 sm:pb-3">
            <div className="relative flex items-center mb-2">
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.5}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Seek video"
                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-[#d2b48c]"
                style={{
                  background: `linear-gradient(to right, #d2b48c ${progressPercent}%, rgba(250,243,228,0.28) ${progressPercent}%)`,
                }}
              />
            </div>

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
        </>
      )}
    </div>
  )
}