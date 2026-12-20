export type VideoPlatform =
  | 'youtube'
  | 'vimeo'
  | 'dailymotion'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'gdrive'
  | 'direct'
  | 'external'

export interface ParsedVideoUrl {
  valid: boolean
  platform: VideoPlatform
  platformLabel: string
  originalUrl: string
  embedUrl?: string
  youtubeId?: string
  posterUrl?: string
  isVertical?: boolean
}

export function isValidHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  try {
    const u = new URL(rawUrl.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export function getCloudinaryVideoPoster(url: string): string | undefined {
  if (!url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return undefined
  }
  const transformed = url.replace(
    '/video/upload/',
    '/video/upload/so_1,w_960,q_auto,f_jpg/'
  )
  // Replace video extension with .jpg (or append .jpg if no extension)
  if (/\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)(\?.*)?$/i.test(transformed)) {
    return transformed.replace(/\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)(\?.*)?$/i, '.jpg$2')
  }
  return `${transformed}.jpg`
}

export function extractYouTubeId(url: URL): { id: string; isShort: boolean } | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const pathParts = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be') {
    const id = pathParts[0]
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return { id, isShort: false }
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const vParam = url.searchParams.get('v')
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      return { id: vParam, isShort: false }
    }
    if (pathParts.length >= 2) {
      const [prefix, id] = pathParts
      if (['embed', 'shorts', 'live', 'v'].includes(prefix) && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
        return { id, isShort: prefix === 'shorts' }
      }
    }
  }
  return null
}

export function parseVideoUrl(rawUrl: string): ParsedVideoUrl {
  const trimmed = (rawUrl || '').trim()
  if (!isValidHttpUrl(trimmed)) {
    return {
      valid: false,
      platform: 'external',
      platformLabel: 'Invalid URL',
      originalUrl: trimmed,
    }
  }

  const url = new URL(trimmed)
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const path = url.pathname

  // 1. YouTube
  const yt = extractYouTubeId(url)
  if (yt) {
    return {
      valid: true,
      platform: 'youtube',
      platformLabel: yt.isShort ? 'YouTube Shorts' : 'YouTube',
      originalUrl: trimmed,
      youtubeId: yt.id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${yt.id}?modestbranding=1&rel=0&playsinline=1`,
      posterUrl: `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg`,
      isVertical: yt.isShort,
    }
  }

  // 2. Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = path.match(/\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/)
    if (match?.[1]) {
      return {
        valid: true,
        platform: 'vimeo',
        platformLabel: 'Vimeo',
        originalUrl: trimmed,
        embedUrl: `https://player.vimeo.com/video/${match[1]}?dnt=1`,
      }
    }
  }

  // 3. Dailymotion
  if (host === 'dailymotion.com' || host === 'dai.ly' || host === 'geo.dailymotion.com') {
    const match =
      host === 'dai.ly'
        ? path.match(/^\/([a-zA-Z0-9]+)/)
        : path.match(/\/(?:video|embed\/video)\/([a-zA-Z0-9]+)/)
    if (match?.[1]) {
      return {
        valid: true,
        platform: 'dailymotion',
        platformLabel: 'Dailymotion',
        originalUrl: trimmed,
        embedUrl: `https://www.dailymotion.com/embed/video/${match[1]}`,
      }
    }
  }

  // 4. TikTok
  if (host.endsWith('tiktok.com')) {
    const match = path.match(/\/video\/(\d+)/)
    if (match?.[1]) {
      return {
        valid: true,
        platform: 'tiktok',
        platformLabel: 'TikTok',
        originalUrl: trimmed,
        embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
        isVertical: true,
      }
    }
  }

  // 5. Instagram Reels / Posts / TV
  if (host === 'instagram.com' || host === 'instagr.am') {
    const match = path.match(/^\/(reel|reels|p|tv)\/([a-zA-Z0-9_-]+)/)
    if (match?.[1] && match?.[2]) {
      const kind = match[1] === 'reels' ? 'reel' : match[1]
      return {
        valid: true,
        platform: 'instagram',
        platformLabel: kind === 'reel' ? 'Instagram Reel' : 'Instagram',
        originalUrl: trimmed,
        embedUrl: `https://www.instagram.com/${kind}/${match[2]}/embed`,
        isVertical: kind === 'reel',
      }
    }
  }

  // 6. Facebook
  if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'fb.watch') {
    return {
      valid: true,
      platform: 'facebook',
      platformLabel: 'Facebook',
      originalUrl: trimmed,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=false`,
    }
  }

  // 7. Google Drive
  if (host === 'drive.google.com') {
    const match = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || [null, url.searchParams.get('id')]
    if (match?.[1]) {
      return {
        valid: true,
        platform: 'gdrive',
        platformLabel: 'Google Drive',
        originalUrl: trimmed,
        embedUrl: `https://drive.google.com/file/d/${match[1]}/preview`,
      }
    }
  }

  // 8. Direct video files or Cloudinary videos
  const isCloudinaryVideo =
    host === 'res.cloudinary.com' && path.includes('/video/upload/')
  const isDirectExt = /\.(mp4|webm|mov|m4v|ogg|ogv)(\?.*)?$/i.test(path)

  if (isCloudinaryVideo || isDirectExt) {
    return {
      valid: true,
      platform: 'direct',
      platformLabel: isCloudinaryVideo ? 'Uploaded Video' : 'Direct Video',
      originalUrl: trimmed,
      posterUrl: isCloudinaryVideo ? getCloudinaryVideoPoster(trimmed) : undefined,
    }
  }

  // 9. Graceful external link fallback
  return {
    valid: true,
    platform: 'external',
    platformLabel: host,
    originalUrl: trimmed,
  }
}