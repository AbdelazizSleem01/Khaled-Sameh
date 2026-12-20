import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import dbConnect from '@/lib/dbConnect'
import Message from '@/models/Message'
import { authOptions } from '../auth/[...nextauth]/route'
import {
  escapeRegex,
  checkRateLimit,
  PRIVATE_NO_STORE_HEADERS,
} from '@/lib/security'

const ALLOWED_STATUSES = new Set(['new', 'read', 'replied'])

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const rawSearch = searchParams.get('search')
    const rawLimit = Number(searchParams.get('limit') || '50')
    const limit = Number.isFinite(rawLimit)
      ? Math.min(100, Math.max(1, Math.floor(rawLimit)))
      : 50

    const query: Record<string, unknown> = {}
    if (status && status !== 'all' && ALLOWED_STATUSES.has(status)) {
      query.status = status
    }
    if (rawSearch && rawSearch.trim()) {
      const safeSearch = escapeRegex(rawSearch.trim().slice(0, 100))
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { message: { $regex: safeSearch, $options: 'i' } },
      ]
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()

    return NextResponse.json(messages, { headers: PRIVATE_NO_STORE_HEADERS })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const clientIp =
      forwardedFor?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown'

    const rate = checkRateLimit(`messages:${clientIp}`, 5, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many messages sent. Please try again later.' },
        {
          status: 429,
          headers: {
            ...PRIVATE_NO_STORE_HEADERS,
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      )
    }

    await dbConnect()
    const body = await request.json()
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const messageText = typeof body?.message === 'string' ? body.message.trim() : ''

    if (!name || !email || !messageText) {
      return NextResponse.json(
        { error: 'Name, email, and message are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (name.length > 100) {
      return NextResponse.json(
        { error: 'Name must be 100 characters or fewer' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (messageText.length > 5000) {
      return NextResponse.json(
        { error: 'Message must be 5000 characters or fewer' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const message = await Message.create({
      name,
      email: email.toLowerCase(),
      message: messageText,
      status: 'new',
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Message sent successfully!',
        data: message,
      },
      { status: 201, headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error creating message:', error)
    return NextResponse.json(
      { error: 'Failed to send message. Please try again.' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}