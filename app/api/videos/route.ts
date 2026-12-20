import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Video from '@/models/Video'
import { authOptions } from '../auth/[...nextauth]/route'
import { PUBLIC_CACHE_HEADERS, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'
import { isValidHttpUrl } from '@/lib/videoUrl'

export async function GET() {
  try {
    await dbConnect()
    const videos = await Video.find().sort({ createdAt: -1 }).limit(100).lean()
    return NextResponse.json(videos, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching videos:', error)
    return NextResponse.json(
      { error: 'Failed to fetch videos' },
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
    const body = await request.json()

    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''
    const url = typeof body?.url === 'string' ? body.url.trim() : ''
    const embedType = body?.embedType === 'link' ? 'link' : 'embed'
    const cloudinaryId =
      typeof body?.cloudinaryId === 'string' && body.cloudinaryId.trim()
        ? body.cloudinaryId.trim()
        : undefined

    if (!title || !description || !url) {
      return NextResponse.json(
        { error: 'Title, description, and URL are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (!isValidHttpUrl(url)) {
      return NextResponse.json(
        { error: 'Please provide a valid http:// or https:// URL' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const video = await Video.create({
      title: title.slice(0, 200),
      description: description.slice(0, 2000),
      url,
      embedType,
      cloudinaryId,
    })

    return NextResponse.json(video, { status: 201, headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error creating video:', error)
    return NextResponse.json(
      { error: 'Failed to create video' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}