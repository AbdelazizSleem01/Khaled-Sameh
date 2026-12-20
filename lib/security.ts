export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
])

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10MB

export function validateImageFile(
  file: File | null | undefined
): { valid: boolean; error?: string } {
  if (!file || file.size === 0) {
    return { valid: false, error: 'Image file is required' }
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Unsupported image format. Allowed: JPG, PNG, WEBP, AVIF, GIF',
    }
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image file exceeds maximum size of 10MB',
    }
  }
  return { valid: true }
}

export const CLOUDINARY_IMAGE_TRANSFORMATION = [
  {
    width: 1600,
    crop: 'limit',
    quality: 'auto',
    fetch_format: 'webp',
  },
]

export const PUBLIC_CACHE_HEADERS: HeadersInit = {
  'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
}

export const PRIVATE_NO_STORE_HEADERS: HeadersInit = {
  'Cache-Control': 'private, no-store',
}

// shortcut: in-memory rate limit resets on cold starts / is per-instance; upgrade to Upstash Redis if spam volume grows
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(
  key: string,
  limit = 5,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs })
    if (rateLimitStore.size > 1000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (now > v.resetAt) rateLimitStore.delete(k)
      }
    }
    return { allowed: true, retryAfterSeconds: 0 }
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    }
  }

  entry.count += 1
  return { allowed: true, retryAfterSeconds: 0 }
}