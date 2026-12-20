import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { v2 as cloudinary } from 'cloudinary'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

const VIDEO_FOLDER = 'barista-portfolio/videos'

export async function POST() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const apiKey = process.env.CLOUDINARY_API_KEY
    const apiSecret = process.env.CLOUDINARY_API_SECRET

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary is not configured on the server' },
        { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const timestamp = Math.round(Date.now() / 1000)
    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder: VIDEO_FOLDER,
      },
      apiSecret
    )

    return NextResponse.json(
      {
        signature,
        timestamp,
        cloudName,
        apiKey,
        folder: VIDEO_FOLDER,
      },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error generating upload signature:', error)
    return NextResponse.json(
      { error: 'Failed to generate upload signature' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}