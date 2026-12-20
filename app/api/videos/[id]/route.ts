import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import dbConnect from '@/lib/dbConnect'
import Video from '@/models/Video'
import { authOptions } from '../../auth/[...nextauth]/route'
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security'
import { isValidHttpUrl } from '@/lib/videoUrl'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid video ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const existing = await Video.findById(id)
    if (!existing) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const body = await request.json()
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''
    const url = typeof body?.url === 'string' ? body.url.trim() : ''
    const embedType = body?.embedType === 'link' ? 'link' : 'embed'
    const cloudinaryId =
      typeof body?.cloudinaryId === 'string' && body.cloudinaryId.trim()
        ? body.cloudinaryId.trim()
        : undefined

    if (!title || !description || !url || !isValidHttpUrl(url)) {
      return NextResponse.json(
        { error: 'Valid title, description, and URL are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    // If replacing an uploaded Cloudinary video with a different video/link, clean up the old asset
    if (existing.cloudinaryId && existing.cloudinaryId !== cloudinaryId) {
      try {
        await cloudinary.uploader.destroy(existing.cloudinaryId, { resource_type: 'video' })
      } catch (err) {
        console.error('Error removing old Cloudinary video:', err)
      }
    }

    existing.title = title.slice(0, 200)
    existing.description = description.slice(0, 2000)
    existing.url = url
    existing.embedType = embedType
    existing.cloudinaryId = cloudinaryId
    await existing.save()

    return NextResponse.json(existing, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating video:', error)
    return NextResponse.json(
      { error: 'Failed to update video' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const { id } = await params
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: 'Invalid video ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const video = await Video.findById(id)
    if (!video) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (video.cloudinaryId) {
      try {
        await cloudinary.uploader.destroy(video.cloudinaryId, { resource_type: 'video' })
      } catch (err) {
        console.error('Error deleting Cloudinary video:', err)
      }
    }

    await Video.findByIdAndDelete(id)

    return NextResponse.json(
      { message: 'Video deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting video:', error)
    return NextResponse.json(
      { error: 'Failed to delete video' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}