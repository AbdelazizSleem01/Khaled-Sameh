import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Course from '@/models/Course'
import { authOptions } from '../../auth/[...nextauth]/route'
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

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
        { error: 'Invalid course ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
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

    const course = await Course.findByIdAndUpdate(
      id,
      { name: name.slice(0, 200), description: description.slice(0, 2000) },
      { new: true }
    )

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(course, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating course:', error)
    return NextResponse.json(
      { error: 'Failed to update course' },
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
        { error: 'Invalid course ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const course = await Course.findByIdAndDelete(id)

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(
      { message: 'Course deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting course:', error)
    return NextResponse.json(
      { error: 'Failed to delete course' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}