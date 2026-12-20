import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Course from '@/models/Course'
import { authOptions } from '../auth/[...nextauth]/route'
import { PUBLIC_CACHE_HEADERS, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

export async function GET() {
  try {
    await dbConnect()
    const courses = await Course.find().sort({ createdAt: -1 }).limit(100).lean()
    return NextResponse.json(courses, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching courses:', error)
    return NextResponse.json(
      { error: 'Failed to fetch courses' },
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
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''

    if (!name || !description) {
      return NextResponse.json(
        { error: 'Name and description are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const course = await Course.create({
      name: name.slice(0, 200),
      description: description.slice(0, 2000),
    })

    return NextResponse.json(course, { status: 201, headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error creating course:', error)
    return NextResponse.json(
      { error: 'Failed to create course' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}