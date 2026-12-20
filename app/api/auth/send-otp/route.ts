import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import dbConnect from '@/lib/dbConnect'
import Admin from '@/models/Admin'
import { sendLoginOtpEmail } from '@/lib/email'
import { escapeRegex, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

const OTP_TTL_MS = 10 * 60 * 1000 // 10 minutes
const RESEND_COOLDOWN_MS = 60 * 1000 // 60 seconds

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const rawEmail = typeof body?.email === 'string' ? body.email.trim() : ''

    if (!rawEmail || rawEmail.length > 254 || !/^\S+@\S+\.\S+$/.test(rawEmail)) {
      return NextResponse.json(
        { ok: true },
        { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()

    const admin = await Admin.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(rawEmail)}$`, 'i') },
    })

    // Always return { ok: true } to prevent email enumeration
    if (!admin) {
      return NextResponse.json(
        { ok: true },
        { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    // Enforce 60-second resend cooldown
    if (admin.otpExpiresAt) {
      const issuedAt = new Date(admin.otpExpiresAt).getTime() - OTP_TTL_MS
      if (Date.now() - issuedAt < RESEND_COOLDOWN_MS) {
        return NextResponse.json(
          { ok: true },
          { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
        )
      }
    }

    const code = crypto.randomInt(100000, 1000000).toString()
    const otpHash = await bcrypt.hash(code, 10)

    admin.otpHash = otpHash
    admin.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS)
    admin.otpAttempts = 0
    await admin.save()

    try {
      await sendLoginOtpEmail(admin.email, code)
    } catch (mailError) {
      console.error('Failed to send OTP email:', mailError)
    }

    return NextResponse.json(
      { ok: true },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error in send-otp:', error)
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}