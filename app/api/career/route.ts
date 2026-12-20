import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Career from '@/models/Career'
import { authOptions } from '../auth/[...nextauth]/route'
import { PUBLIC_CACHE_HEADERS, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

export async function GET() {
  try {
    await dbConnect()
    const career = await Career.find().sort({ startDate: -1 }).limit(100).lean()
    return NextResponse.json(career, { headers: PUBLIC_CACHE_HEADERS })
  } catch (error) {
    console.error('Error fetching career:', error)
    return NextResponse.json(
      { error: 'Failed to fetch career' },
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

    const careerItem = await Career.create({
      workplace: workplace.slice(0, 200),
      position: position.slice(0, 200),
      startDate,
      endDate,
      isCurrent,
    })

    return NextResponse.json(careerItem, { status: 201, headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error creating career item:', error)
    return NextResponse.json(
      { error: 'Failed to create career item' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}