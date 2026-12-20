import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Certificate from '@/models/Certificate'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '../auth/[...nextauth]/route'
import {
  validateImageFile,
  CLOUDINARY_IMAGE_TRANSFORMATION,
  PUBLIC_CACHE_HEADERS,
  PRIVATE_NO_STORE_HEADERS,
} from '@/lib/security'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function GET() {
  try {
    await dbConnect()
    const certificates = await Certificate.find()
      .sort({ date: -1, createdAt: -1 })
      .limit(100)
      .lean()
    return NextResponse.json(certificates, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching certificates:', error)
    return NextResponse.json(
      { error: 'Failed to fetch certificates' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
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

    const validation = validateImageFile(image)
    if (!validation.valid || !image) {
      return NextResponse.json(
        { error: validation.error || 'Valid image is required' },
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

    const certificate = await Certificate.create({
      title: title.slice(0, 200),
      date: date || undefined,
      imageUrl: uploadResult.secure_url,
      cloudinaryId: uploadResult.public_id,
    })

    return NextResponse.json(certificate, { status: 201, headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error creating certificate:', error)
    return NextResponse.json(
      { error: 'Failed to create certificate' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}