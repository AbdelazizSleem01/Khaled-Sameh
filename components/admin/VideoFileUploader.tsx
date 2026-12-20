'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  FaCloudUploadAlt,
  FaPause,
  FaPlay,
  FaTimes,
  FaCheckCircle,
  FaExclamationTriangle,
  FaRedo,
  FaFilm,
} from 'react-icons/fa'

const CHUNK_SIZE = 6 * 1024 * 1024 // 6MB chunks
const MAX_VIDEO_BYTES = 100 * 1024 * 1024 // 100MB max
const MAX_RETRIES = 3
const STORAGE_PREFIX = 'barista_video_upload_resume_v1:'

interface ResumeState {
  uniqueUploadId: string
  nextChunkIndex: number
  fileName: string
  fileSize: number
  lastModified: number
}

interface UploadResult {
  url: string
  cloudinaryId: string
  fileName: string
}

interface VideoFileUploaderProps {
  onUploadComplete: (result: UploadResult) => void
  onUploadStateChange?: (isUploading: boolean) => void
}

type UploadStatus = 'idle' | 'uploading' | 'paused' | 'completed' | 'error'

function formatBytesMB(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2)
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--'
  if (seconds < 60) return `${Math.ceil(seconds)}s`
  const mins = Math.floor(seconds / 60)
  const secs = Math.ceil(seconds % 60)
  return `${mins}m ${secs}s`
}

function getFileKey(file: File): string {
  return `${STORAGE_PREFIX}${file.name}:${file.size}:${file.lastModified}`
}

export default function VideoFileUploader({
  onUploadComplete,
  onUploadStateChange,
}: VideoFileUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [status, setStatus] = useState<UploadStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)

  const [uploadedBytes, setUploadedBytes] = useState(0)
  const [totalBytes, setTotalBytes] = useState(0)
  const [currentChunk, setCurrentChunk] = useState(0)
  const [totalChunks, setTotalChunks] = useState(0)
  const [speedMBps, setSpeedMBps] = useState(0)
  const [etaSeconds, setEtaSeconds] = useState(0)
  const [resumedNotice, setResumedNotice] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const xhrRef = useRef<XMLHttpRequest | null>(null)
  const pausedRef = useRef(false)
  const cancelledRef = useRef(false)

  useEffect(() => {
    onUploadStateChange?.(status === 'uploading')
  }, [status, onUploadStateChange])

  useEffect(() => {
    return () => {
      cancelledRef.current = true
      xhrRef.current?.abort()
    }
  }, [])

  const readResumeState = (file: File): ResumeState | null => {
    try {
      const raw = localStorage.getItem(getFileKey(file))
      if (!raw) return null
      const parsed = JSON.parse(raw) as ResumeState
      if (
        parsed.fileName === file.name &&
        parsed.fileSize === file.size &&
        parsed.lastModified === file.lastModified &&
        parsed.uniqueUploadId
      ) {
        return parsed
      }
      return null
    } catch {
      return null
    }
  }

  const saveResumeState = (file: File, state: ResumeState) => {
    try {
      localStorage.setItem(getFileKey(file), JSON.stringify(state))
    } catch {
      // Ignore storage quota errors
    }
  }

  const clearResumeState = (file: File) => {
    try {
      localStorage.removeItem(getFileKey(file))
    } catch {
      // Ignore
    }
  }

  const uploadChunkWithRetry = useCallback(
    async (
      endpoint: string,
      formData: FormData,
      uniqueUploadId: string,
      contentRange: string,
      baseUploadedBytes: number,
      fileTotalBytes: number,
      sessionStartTime: number,
      sessionStartBytes: number
    ): Promise<Record<string, unknown>> => {
      let attempt = 0
      while (attempt < MAX_RETRIES) {
        if (pausedRef.current || cancelledRef.current) {
          throw new Error(pausedRef.current ? 'PAUSED' : 'CANCELLED')
        }

        try {
          const response = await new Promise<Record<string, unknown>>((resolve, reject) => {
            const xhr = new XMLHttpRequest()
            xhrRef.current = xhr
            xhr.open('POST', endpoint, true)
            xhr.setRequestHeader('X-Unique-Upload-Id', uniqueUploadId)
            xhr.setRequestHeader('Content-Range', contentRange)

            xhr.upload.onprogress = (event) => {
              if (!event.lengthComputable) return
              const currentLoaded = Math.min(fileTotalBytes, baseUploadedBytes + event.loaded)
              setUploadedBytes(currentLoaded)
              const elapsedSec = Math.max(0.25, (Date.now() - sessionStartTime) / 1000)
              const sessionBytes = Math.max(0, currentLoaded - sessionStartBytes)
              const bytesPerSec = sessionBytes / elapsedSec
              const mbps = bytesPerSec / (1024 * 1024)
              setSpeedMBps(mbps)
              if (bytesPerSec > 0) {
                setEtaSeconds((fileTotalBytes - currentLoaded) / bytesPerSec)
              }
            }

            xhr.onload = () => {
              xhrRef.current = null
              if (xhr.status >= 200 && xhr.status < 300) {
                try {
                  resolve(JSON.parse(xhr.responseText || '{}'))
                } catch {
                  resolve({})
                }
              } else {
                reject(new Error(`Upload failed (${xhr.status})`))
              }
            }

            xhr.onerror = () => {
              xhrRef.current = null
              reject(new Error('Network error during chunk upload'))
            }

            xhr.onabort = () => {
              xhrRef.current = null
              reject(new Error(pausedRef.current ? 'PAUSED' : 'CANCELLED'))
            }

            xhr.send(formData)
          })

          return response
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed'
          if (msg === 'PAUSED' || msg === 'CANCELLED') {
            throw err
          }
          attempt += 1
          if (attempt >= MAX_RETRIES) {
            throw err
          }
          // Exponential backoff: 1s, 2s, 4s
          await new Promise((r) => setTimeout(r, Math.pow(2, attempt - 1) * 1000))
        }
      }
      throw new Error('Chunk upload failed after retries')
    },
    []
  )

  const startUpload = useCallback(
    async (file: File) => {
      pausedRef.current = false
      cancelledRef.current = false
      setErrorMessage('')
      setStatus('uploading')

      const chunksCount = Math.max(1, Math.ceil(file.size / CHUNK_SIZE))
      setTotalBytes(file.size)
      setTotalChunks(chunksCount)

      const existing = readResumeState(file)
      const uniqueUploadId =
        existing?.uniqueUploadId ||
        `vid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      let startChunk = existing?.nextChunkIndex || 0
      if (startChunk >= chunksCount) startChunk = 0
      setResumedNotice(startChunk > 0)

      const initialUploaded = Math.min(file.size, startChunk * CHUNK_SIZE)
      setUploadedBytes(initialUploaded)
      setCurrentChunk(startChunk + 1)

      try {
        const sigRes = await fetch('/api/videos/upload-signature', { method: 'POST' })
        if (!sigRes.ok) {
          const errData = await sigRes.json().catch(() => ({}))
          throw new Error(errData.error || 'Could not authorize video upload')
        }
        const { signature, timestamp, cloudName, apiKey, folder } = await sigRes.json()
        const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`

        const sessionStartTime = Date.now()
        const sessionStartBytes = initialUploaded
        let finalPayload: Record<string, unknown> = {}

        for (let chunkIndex = startChunk; chunkIndex < chunksCount; chunkIndex++) {
          if (pausedRef.current) {
            setStatus('paused')
            return
          }
          if (cancelledRef.current) {
            setStatus('idle')
            return
          }

          setCurrentChunk(chunkIndex + 1)
          const start = chunkIndex * CHUNK_SIZE
          const end = Math.min(file.size, start + CHUNK_SIZE)
          const chunkBlob = file.slice(start, end)
          const contentRange = `bytes ${start}-${end - 1}/${file.size}`

          const fd = new FormData()
          fd.append('file', chunkBlob, file.name)
          fd.append('api_key', apiKey)
          fd.append('timestamp', String(timestamp))
          fd.append('signature', signature)
          fd.append('folder', folder)

          finalPayload = await uploadChunkWithRetry(
            endpoint,
            fd,
            uniqueUploadId,
            contentRange,
            start,
            file.size,
            sessionStartTime,
            sessionStartBytes
          )

          setUploadedBytes(end)
          saveResumeState(file, {
            uniqueUploadId,
            nextChunkIndex: chunkIndex + 1,
            fileName: file.name,
            fileSize: file.size,
            lastModified: file.lastModified,
          })
        }

        clearResumeState(file)
        setStatus('completed')
        setEtaSeconds(0)

        const secureUrl = String(finalPayload.secure_url || '')
        const publicId = String(finalPayload.public_id || '')
        if (!secureUrl) {
          throw new Error('Upload completed but Cloudinary did not return a video URL')
        }

        onUploadComplete({
          url: secureUrl,
          cloudinaryId: publicId,
          fileName: file.name,
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed'
        if (msg === 'PAUSED') {
          setStatus('paused')
          return
        }
        if (msg === 'CANCELLED') {
          setStatus('idle')
          return
        }
        setStatus('error')
        setErrorMessage(msg)
      }
    },
    [onUploadComplete, uploadChunkWithRetry]
  )

  const handleFileSelected = (file: File | null | undefined) => {
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setErrorMessage('Please select a valid video file (MP4, WebM, MOV, etc.).')
      setStatus('error')
      return
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setErrorMessage('Video file exceeds the 100MB maximum limit.')
      setStatus('error')
      return
    }
    setSelectedFile(file)
    setErrorMessage('')
    startUpload(file)
  }

  const handlePause = () => {
    pausedRef.current = true
    xhrRef.current?.abort()
    setStatus('paused')
  }

  const handleResume = () => {
    if (!selectedFile) return
    startUpload(selectedFile)
  }

  const handleCancel = () => {
    cancelledRef.current = true
    pausedRef.current = false
    xhrRef.current?.abort()
    if (selectedFile) {
      clearResumeState(selectedFile)
    }
    setSelectedFile(null)
    setStatus('idle')
    setUploadedBytes(0)
    setTotalBytes(0)
    setCurrentChunk(0)
    setTotalChunks(0)
    setSpeedMBps(0)
    setEtaSeconds(0)
    setErrorMessage('')
    setResumedNotice(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const percent = totalBytes > 0 ? Math.min(100, Math.round((uploadedBytes / totalBytes) * 100)) : 0

  return (
    <div className="space-y-3">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          if (status === 'uploading') return
          handleFileSelected(e.dataTransfer.files?.[0])
        }}
        onClick={() => {
          if (status !== 'uploading') fileInputRef.current?.click()
        }}
        className={`border-2 border-dashed rounded-xl p-5 sm:p-6 text-center transition-all ${
          status === 'uploading'
            ? 'border-coffee-medium/60 bg-coffee-light/30 cursor-default'
            : isDragging
            ? 'border-coffee-brown bg-coffee-light/60 cursor-pointer'
            : 'border-coffee-medium/50 bg-coffee-light/20 hover:border-coffee-brown hover:bg-coffee-light/40 cursor-pointer'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handleFileSelected(e.target.files?.[0])}
        />

        <div className="w-12 h-12 rounded-xl bg-coffee-brown text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
          <FaCloudUploadAlt className="text-2xl" />
        </div>
        <p className="text-sm sm:text-base font-semibold text-coffee-dark">
          {selectedFile ? selectedFile.name : 'Drop a video here or click to browse'}
        </p>
        <p className="text-xs text-coffee-medium mt-1">
          MP4, WebM, MOV &middot; Up to 100MB &middot; Resumable 6MB chunked upload
        </p>
      </div>

      {/* Progress / Controls Panel */}
      {selectedFile && status !== 'idle' && (
        <div className="rounded-xl border border-coffee-light bg-coffee-light/25 p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FaFilm className="text-coffee-brown shrink-0" />
              <span className="text-sm font-semibold text-coffee-dark truncate">
                {selectedFile.name}
              </span>
            </div>
            <span className="text-sm font-bold text-coffee-brown tabular-nums shrink-0">
              {percent}%
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 bg-coffee-light rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                status === 'completed'
                  ? 'bg-green-600'
                  : status === 'error'
                  ? 'bg-red-500'
                  : status === 'paused'
                  ? 'bg-amber-500'
                  : 'bg-coffee-brown'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>

          {/* Live Stats */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-coffee-medium tabular-nums">
            <span>
              {formatBytesMB(uploadedBytes)} / {formatBytesMB(totalBytes)} MB
            </span>
            <span>
              Chunk {Math.min(currentChunk, totalChunks)} / {totalChunks}
            </span>
            {status === 'uploading' && (
              <>
                <span>{speedMBps.toFixed(2)} MB/s</span>
                <span>ETA {formatEta(etaSeconds)}</span>
              </>
            )}
            {status === 'paused' && (
              <span className="text-amber-700 font-semibold">Paused</span>
            )}
            {status === 'completed' && (
              <span className="text-green-700 font-semibold flex items-center gap-1">
                <FaCheckCircle /> Uploaded
              </span>
            )}
          </div>

          {resumedNotice && status === 'uploading' && (
            <p className="text-xs text-coffee-brown">
              Resumed from saved chunk progress.
            </p>
          )}

          {/* Action Buttons */}
          {status !== 'completed' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {status === 'uploading' && (
                <button
                  type="button"
                  onClick={handlePause}
                  className="btn btn-xs sm:btn-sm btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                >
                  <FaPause className="text-xs" /> Pause
                </button>
              )}

              {(status === 'paused' || status === 'error') && (
                <button
                  type="button"
                  onClick={handleResume}
                  className="btn btn-xs sm:btn-sm bg-coffee-brown hover:bg-coffee-dark text-white border-none gap-1.5"
                >
                  {status === 'error' ? <FaRedo className="text-xs" /> : <FaPlay className="text-xs" />}
                  {status === 'error' ? 'Retry Upload' : 'Resume'}
                </button>
              )}

              <button
                type="button"
                onClick={handleCancel}
                className="btn btn-xs sm:btn-sm btn-ghost text-red-600 hover:bg-red-50 gap-1.5"
              >
                <FaTimes className="text-xs" /> Cancel
              </button>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 text-xs sm:text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <FaExclamationTriangle className="shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  )
}