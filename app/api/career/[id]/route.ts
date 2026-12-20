import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import dbConnect from '@/lib/dbConnect'
import Career from '@/models/Career'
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
        { error: 'Invalid career item ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const careerItem = await Career.findById(id)

    if (!careerItem) {
      return NextResponse.json(
        { error: 'Career item not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const body = await request.json()
    const workplace = typeof body?.workplace === 'string' ? body.workplace.trim() : ''
    const position = typeof body?.position === 'string' ? body.position.trim() : ''
    const startDate = typeof body?.startDate === 'string' ? body.startDate.trim() : ''
    const isCurrent = Boolean(body?.isCurrent)
    const endDate = !isCurrent && typeof body?.endDate === 'string' && body.endDate.trim()
      ? body.endDate.trim()
      : undefined

    if (!workplace || !position || !startDate) {
      return NextResponse.json(
        { error: 'Workplace, position, and start date are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    careerItem.workplace = workplace.slice(0, 200)
    careerItem.position = position.slice(0, 200)
    careerItem.startDate = new Date(startDate)
    careerItem.isCurrent = isCurrent
    careerItem.endDate = endDate ? new Date(endDate) : undefined

    await careerItem.save()

    return NextResponse.json(careerItem, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating career item:', error)
    return NextResponse.json(
      { error: 'Failed to update career item' },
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
        { error: 'Invalid career item ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const deleted = await Career.findByIdAndDelete(id)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Career item not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(
      { message: 'Career item deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting career item:', error)
    return NextResponse.json(
      { error: 'Failed to delete career item' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}