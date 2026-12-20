import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Gallery from '@/models/Gallery'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '../../auth/[...nextauth]/route'
import {
  validateImageFile,
  CLOUDINARY_IMAGE_TRANSFORMATION,
  PRIVATE_NO_STORE_HEADERS,
} from '@/lib/security'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

interface RouteParams {
  params: Promise<{
    id: string
  }>
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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
        { error: 'Invalid gallery item ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const galleryItem = await Gallery.findById(id)
    if (!galleryItem) {
      return NextResponse.json(
        { error: 'Gallery item not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const formData = await request.formData()
    const title = ((formData.get('title') as string) || '').trim()
    const image = formData.get('image') as File | null

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    galleryItem.title = title.slice(0, 200)

    if (image && image.size > 0) {
      const validation = validateImageFile(image)
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.error },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        )
      }

      const bytes = await image.arrayBuffer()
      const buffer = Buffer.from(bytes)

      const uploadResult = (await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              resource_type: 'image',
              folder: 'barista-portfolio/gallery',
              transformation: CLOUDINARY_IMAGE_TRANSFORMATION,
            },
            (error, result) => {
              if (error || !result) reject(error || new Error("Cloudinary upload failed"))
            else resolve(result)
            }
          )
          .end(buffer)
      })) as { secure_url: string; public_id: string }

      if (galleryItem.cloudinaryId) {
        await cloudinary.uploader.destroy(galleryItem.cloudinaryId).catch(() => {})
      }

      galleryItem.imageUrl = uploadResult.secure_url
      galleryItem.cloudinaryId = uploadResult.public_id
    }

    await galleryItem.save()

    return NextResponse.json(galleryItem, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating gallery item:', error)
    return NextResponse.json(
      { error: 'Failed to update gallery item' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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
        { error: 'Invalid gallery item ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const galleryItem = await Gallery.findById(id)

    if (!galleryItem) {
      return NextResponse.json(
        { error: 'Gallery item not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (galleryItem.cloudinaryId) {
      await cloudinary.uploader.destroy(galleryItem.cloudinaryId).catch(() => {})
    }

    await Gallery.findByIdAndDelete(id)

    return NextResponse.json(
      { message: 'Gallery item deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting gallery item:', error)
    return NextResponse.json(
      { error: 'Failed to delete gallery item' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}