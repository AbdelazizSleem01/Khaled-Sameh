import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Certificate from '@/models/Certificate'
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
        { error: 'Invalid certificate ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const certificate = await Certificate.findById(id)

    if (!certificate) {
      return NextResponse.json(
        { error: 'Certificate not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const formData = await request.formData()
    const title = ((formData.get('title') as string) || '').trim()
    const date = ((formData.get('date') as string) || '').trim()
    const image = formData.get('image') as File | null

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    certificate.title = title.slice(0, 200)
    certificate.date = date ? new Date(date) : undefined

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
              folder: 'barista-portfolio/certificates',
              transformation: CLOUDINARY_IMAGE_TRANSFORMATION,
            },
            (error, result) => {
              if (error || !result) reject(error || new Error("Cloudinary upload failed"))
            else resolve(result)
            }
          )
          .end(buffer)
      })) as { secure_url: string; public_id: string }

      if (certificate.cloudinaryId) {
        await cloudinary.uploader.destroy(certificate.cloudinaryId).catch(() => {})
      }

      certificate.imageUrl = uploadResult.secure_url
      certificate.cloudinaryId = uploadResult.public_id
    }

    await certificate.save()

    return NextResponse.json(certificate, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating certificate:', error)
    return NextResponse.json(
      { error: 'Failed to update certificate' },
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
        { error: 'Invalid certificate ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const certificate = await Certificate.findById(id)

    if (!certificate) {
      return NextResponse.json(
        { error: 'Certificate not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (certificate.cloudinaryId) {
      await cloudinary.uploader.destroy(certificate.cloudinaryId).catch(() => {})
    }

    await Certificate.findByIdAndDelete(id)

    return NextResponse.json(
      { message: 'Certificate deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting certificate:', error)
    return NextResponse.json(
      { error: 'Failed to delete certificate' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}