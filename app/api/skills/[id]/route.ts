import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import mongoose from 'mongoose'
import { authOptions } from '../../auth/[...nextauth]/route'
import dbConnect from '@/lib/dbConnect'
import Skill from '@/models/Skill'
import { PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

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
        { error: 'Invalid skill ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const order =
      typeof body?.order === 'number' && Number.isFinite(body.order) && body.order >= 0
        ? Math.floor(body.order)
        : 0
    const icon =
      typeof body?.icon === 'string' && /^[A-Za-z0-9]+$/.test(body.icon.trim())
        ? body.icon.trim()
        : 'FaCoffee'

    if (!name) {
      return NextResponse.json(
        { error: 'Skill name is required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const skill = await Skill.findByIdAndUpdate(
      id,
      { name: name.slice(0, 100), order, icon },
      { new: true }
    )

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(skill, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error updating skill:', error)
    return NextResponse.json(
      { error: 'Failed to update skill' },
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
        { error: 'Invalid skill ID' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()
    const skill = await Skill.findByIdAndDelete(id)

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(
      { message: 'Skill deleted successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error deleting skill:', error)
    return NextResponse.json(
      { error: 'Failed to delete skill' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}