'use client'

import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Swal from 'sweetalert2'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  FaVideo,
  FaLink,
  FaCloudUploadAlt,
  FaPlay,
  FaExternalLinkAlt,
  FaEdit,
  FaTrash,
  FaCheck,
  FaExclamationTriangle,
} from 'react-icons/fa'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import AdminModal from '@/components/admin/AdminModal'
import VideoFileUploader from '@/components/admin/VideoFileUploader'
import CoffeeVideoPlayer from '@/components/CoffeeVideoPlayer'
import CoffeeYouTubePlayer from '@/components/CoffeeYouTubePlayer'
import { parseVideoUrl, isValidHttpUrl } from '@/lib/videoUrl'

const videoSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  url: z
    .string()
    .min(1, 'Video URL is required')
    .refine((val) => isValidHttpUrl(val), 'Please enter a valid http:// or https:// URL'),
  embedType: z.enum(['embed', 'link']),
  cloudinaryId: z.string().optional(),
})

type VideoFormData = z.infer<typeof videoSchema>
type Video = VideoFormData & { _id?: string }

export default function VideosManager() {
  const { status } = useSession()
  const router = useRouter()
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingVideo, setEditingVideo] = useState<Video | null>(null)
  const [sourceTab, setSourceTab] = useState<'upload' | 'link'>('upload')
  const [isUploadingFile, setIsUploadingFile] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<VideoFormData>({
    resolver: zodResolver(videoSchema),
    defaultValues: {
      title: '',
      description: '',
      url: '',
      embedType: 'embed',
      cloudinaryId: '',
    },
  })

  const watchUrl = watch('url')
  const watchEmbedType = watch('embedType')
  const parsedPreview = watchUrl ? parseVideoUrl(watchUrl) : null

  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/videos')
      if (!response.ok) throw new Error('Failed to fetch videos')
      const data = await response.json()
      setVideos(data)
    } catch (error) {
      console.error('Error fetching videos:', error)
      Swal.fire({
        title: 'Error!',
        text: 'Failed to fetch videos',
        icon: 'error',
        confirmButtonColor: '#d33',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated') {
      fetchVideos()
    }
  }, [status, router, fetchVideos])

  const openAddModal = () => {
    setEditingVideo(null)
    setSourceTab('upload')
    reset({
      title: '',
      description: '',
      url: '',
      embedType: 'embed',
      cloudinaryId: '',
    })
    setModalOpen(true)
  }

  const openEditModal = (video: Video) => {
    setEditingVideo(video)
    setSourceTab(video.cloudinaryId ? 'upload' : 'link')
    reset({
      title: video.title,
      description: video.description,
      url: video.url,
      embedType: video.embedType || 'embed',
      cloudinaryId: video.cloudinaryId || '',
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    if (isUploadingFile) return
    setModalOpen(false)
    setEditingVideo(null)
    reset()
  }

  const onSubmit = async (data: VideoFormData) => {
    try {
      setIsSubmitting(true)
      const payload = {
        title: data.title,
        description: data.description,
        url: data.url,
        embedType: data.embedType,
        cloudinaryId: data.cloudinaryId || undefined,
      }

      const isEdit = Boolean(editingVideo?._id)
      const response = await fetch(
        isEdit ? `/api/videos/${editingVideo!._id}` : '/api/videos',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || 'Failed to save video')
      }

      Swal.fire({
        title: isEdit ? 'Updated!' : 'Created!',
        text: `Video ${isEdit ? 'updated' : 'created'} successfully`,
        icon: 'success',
        confirmButtonColor: '#6F4E37',
        timer: 1800,
        showConfirmButton: false,
      })

      setModalOpen(false)
      setEditingVideo(null)
      reset()
      fetchVideos()
    } catch (error) {
      Swal.fire({
        title: 'Error!',
        text: error instanceof Error ? error.message : 'Failed to save video',
        icon: 'error',
        confirmButtonColor: '#d33',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const deleteVideo = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#6F4E37',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
    })

    if (result.isConfirmed) {
      try {
        const response = await fetch(`/api/videos/${id}`, { method: 'DELETE' })
        if (!response.ok) throw new Error('Failed to delete video')
        Swal.fire({
          title: 'Deleted!',
          text: 'Video has been deleted.',
          icon: 'success',
          confirmButtonColor: '#6F4E37',
          timer: 1800,
          showConfirmButton: false,
        })
        fetchVideos()
      } catch {
        Swal.fire({
          title: 'Error!',
          text: 'Failed to delete video',
          icon: 'error',
          confirmButtonColor: '#d33',
        })
      }
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-coffee-light to-amber-50 p-4">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-coffee-brown mb-4" />
          <p className="text-coffee-dark text-lg">Loading Videos Manager...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-coffee-light to-amber-50 p-3 sm:p-5 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <AdminPageHeader
          title="Videos"
          subtitle="Upload videos directly or add links from any platform"
          icon={<FaVideo className="text-base sm:text-lg" />}
          count={videos.length}
          addLabel="Add Video"
          onAdd={openAddModal}
        />

        {videos.length === 0 ? (
          <div className="card bg-white/90 border border-coffee-light rounded-2xl p-10 text-center shadow-sm">
            <FaVideo className="text-5xl text-coffee-medium/50 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-coffee-dark">No videos added yet</h3>
            <p className="text-sm text-coffee-medium mt-1 mb-4">
              Upload your first video or paste a link from YouTube, Vimeo, TikTok, Instagram, and more.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="btn bg-coffee-brown hover:bg-coffee-dark text-white border-none mx-auto"
            >
              Add First Video
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
            {videos.map((video) => {
              const parsed = parseVideoUrl(video.url)
              return (
                <div
                  key={video._id}
                  className="card bg-white/90 border border-coffee-light shadow-sm hover:shadow-coffee rounded-2xl overflow-hidden"
                >
                  <div className="card-body p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-[#24160e] shrink-0 flex items-center justify-center">
                        {parsed.posterUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={parsed.posterUrl}
                            alt={video.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FaVideo className="text-coffee-light/70 text-xl" />
                        )}
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-medium">
                          {parsed.platformLabel}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 dir="auto" className="text-start font-bold text-coffee-dark text-sm sm:text-base truncate">
                          {video.title}
                        </h3>
                        <p dir="auto" className="text-start text-coffee-medium text-xs sm:text-sm line-clamp-2 mt-0.5">
                          {video.description}
                        </p>
                        <p className="text-xs text-coffee-medium/80 truncate mt-1 flex items-center gap-1">
                          <FaLink className="shrink-0 text-[10px]" />
                          <span className="truncate">{video.url}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto sm:justify-end pt-2 border-t border-coffee-light/60">
                      <button
                        type="button"
                        onClick={() => openEditModal(video)}
                        className="btn btn-sm flex-1 sm:flex-none btn-outline border-coffee-brown text-coffee-dark hover:bg-coffee-brown hover:text-white gap-1.5"
                      >
                        <FaEdit className="text-xs" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => video._id && deleteVideo(video._id)}
                        title="Delete video"
                        className="btn btn-sm bg-red-500 hover:bg-red-600 text-white border-none"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AdminModal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingVideo ? 'Edit Video' : 'Add New Video'}
        subtitle="Upload directly or link from any video platform"
        icon={<FaVideo />}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* 2-Tab Source Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-coffee-light/70 rounded-xl">
            <button
              type="button"
              onClick={() => setSourceTab('upload')}
              className={`py-2.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                sourceTab === 'upload'
                  ? 'bg-coffee-brown text-white shadow-sm'
                  : 'text-coffee-dark hover:bg-white/60'
              }`}
            >
              <FaCloudUploadAlt className="shrink-0 text-sm" />
              <span>Upload Video</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('link')}
              className={`py-2.5 px-2 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                sourceTab === 'link'
                  ? 'bg-coffee-brown text-white shadow-sm'
                  : 'text-coffee-dark hover:bg-white/60'
              }`}
            >
              <FaLink className="shrink-0 text-xs sm:text-sm" />
              <span>Video Link</span>
            </button>
          </div>

          {sourceTab === 'upload' ? (
            <VideoFileUploader
              onUploadStateChange={setIsUploadingFile}
              onUploadComplete={({ url, cloudinaryId, fileName }) => {
                setValue('url', url, { shouldValidate: true })
                setValue('cloudinaryId', cloudinaryId)
                setValue('embedType', 'embed')
                const currentTitle = watch('title')
                if (!currentTitle) {
                  setValue('title', fileName.replace(/\.[^/.]+$/, ''), { shouldValidate: true })
                }
              }}
            />
          ) : (
            <div>
              <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
                Video URL *
              </label>
              <div className="relative">
                <FaLink className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-medium z-10 text-sm" />
                <input
                  type="url"
                  {...register('url')}
                  onChange={(e) => {
                    setValue('url', e.target.value, { shouldValidate: true })
                    setValue('cloudinaryId', '')
                  }}
                  className={`input input-bordered w-full pl-10 bg-coffee-light/30 text-coffee-dark rounded-xl ${
                    errors.url ? 'input-error' : 'border-coffee-medium/50'
                  }`}
                  placeholder="https://youtube.com/watch?v=... or any video URL"
                />
              </div>
              {errors.url && (
                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                  <FaExclamationTriangle /> {errors.url.message}
                </p>
              )}
            </div>
          )}

          <input type="hidden" {...register('cloudinaryId')} />

          {/* Title */}
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Video Title *
            </label>
            <input
              type="text"
              dir="auto"
              {...register('title')}
              className={`input input-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl ${
                errors.title ? 'input-error' : 'border-coffee-medium/50'
              }`}
              placeholder="e.g., Latte Art Pouring Technique"
            />
            {errors.title && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.title.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Description *
            </label>
            <textarea
              dir="auto"
              {...register('description')}
              rows={3}
              className={`textarea textarea-bordered w-full bg-coffee-light/30 text-coffee-dark rounded-xl resize-none ${
                errors.description ? 'textarea-error' : 'border-coffee-medium/50'
              }`}
              placeholder="Describe the video content or techniques..."
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                <FaExclamationTriangle /> {errors.description.message}
              </p>
            )}
          </div>

          {/* Display Type */}
          <div>
            <label className="block text-coffee-dark font-semibold mb-1.5 text-sm">
              Display Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'embed', label: 'Embed Player', icon: FaPlay },
                { value: 'link', label: 'External Card', icon: FaExternalLinkAlt },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setValue('embedType', opt.value as 'embed' | 'link')}
                  className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                    watchEmbedType === opt.value
                      ? 'bg-coffee-brown border-coffee-brown text-white'
                      : 'bg-coffee-light/30 border-coffee-light text-coffee-dark hover:border-coffee-medium'
                  }`}
                >
                  <opt.icon className="text-xs" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Preview */}
          {parsedPreview?.valid && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-coffee-dark">
                <span>Preview</span>
                <span className="badge badge-sm bg-coffee-light text-coffee-dark border-none">
                  {parsedPreview.platformLabel}
                </span>
              </div>
              <div className="rounded-xl overflow-hidden border border-coffee-light">
                {parsedPreview.platform === 'direct' ? (
                  <CoffeeVideoPlayer
                    src={parsedPreview.originalUrl}
                    poster={parsedPreview.posterUrl}
                    title={watch('title')}
                  />
                ) : parsedPreview.platform === 'youtube' && parsedPreview.youtubeId ? (
                  <CoffeeYouTubePlayer
                    videoId={parsedPreview.youtubeId}
                    posterUrl={parsedPreview.posterUrl}
                    title={watch('title')}
                  />
                ) : parsedPreview.embedUrl ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={parsedPreview.embedUrl}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="p-4 bg-coffee-light/40 text-xs text-coffee-dark flex items-center justify-between gap-2">
                    <span className="truncate">{parsedPreview.originalUrl}</span>
                    <FaExternalLinkAlt className="shrink-0 text-coffee-brown" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeModal}
              disabled={isUploadingFile}
              className="btn w-full sm:w-auto btn-ghost border border-coffee-light text-coffee-dark hover:bg-coffee-light rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingFile}
              className="btn w-full sm:flex-1 bg-coffee-brown hover:bg-coffee-dark border-none text-white rounded-xl"
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  {editingVideo ? 'Updating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <FaCheck className="mr-1.5" />
                  {editingVideo ? 'Update Video' : 'Save Video'}
                </>
              )}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}