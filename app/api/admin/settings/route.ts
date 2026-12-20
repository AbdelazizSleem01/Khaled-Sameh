import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import bcrypt from 'bcryptjs'
import dbConnect from '@/lib/dbConnect'
import Admin from '@/models/Admin'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { escapeRegex, PRIVATE_NO_STORE_HEADERS } from '@/lib/security'

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const currentPassword =
      typeof body?.currentPassword === 'string' ? body.currentPassword : ''
    const newPassword =
      typeof body?.newPassword === 'string' ? body.newPassword : ''

    if (!email || !currentPassword) {
      return NextResponse.json(
        { error: 'Email and current password are required' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    await dbConnect()

    const admin = await Admin.findById(session.user.id)
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, admin.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid current password' },
        { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
      )
    }

    if (email.toLowerCase() !== admin.email.toLowerCase()) {
      const existingAdmin = await Admin.findOne({
        email: { $regex: new RegExp(`^${escapeRegex(email)}$`, 'i') },
      })
      if (existingAdmin && existingAdmin._id.toString() !== admin._id.toString()) {
        return NextResponse.json(
          { error: 'Email already in use' },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        )
      }
      admin.email = email
    }

    if (newPassword) {
      if (newPassword.length < 6 || newPassword.length > 128) {
        return NextResponse.json(
          { error: 'Password must be between 6 and 128 characters' },
          { status: 400, headers: PRIVATE_NO_STORE_HEADERS }
        )
      }
      admin.password = await bcrypt.hash(newPassword, 10)
    }

    await admin.save()

    return NextResponse.json(
      { message: 'Profile updated successfully' },
      { headers: PRIVATE_NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS }
    )
  }
}