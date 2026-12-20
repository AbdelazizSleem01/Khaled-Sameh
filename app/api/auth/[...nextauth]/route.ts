import NextAuth, { AuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import dbConnect from '@/lib/dbConnect'
import Admin from '@/models/Admin'
import { escapeRegex } from '@/lib/security'

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60
const MAX_OTP_ATTEMPTS = 5

export const authOptions: AuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: 'One-Time Code', type: 'text' },
      },
      async authorize(credentials) {
        try {
          const rawEmail = credentials?.email?.trim()
          const password = credentials?.password
          const otp = credentials?.otp?.trim()

          if (!rawEmail || (!password && !otp)) {
            return null
          }

          await dbConnect()

          const adminCount = await Admin.countDocuments()
          if (
            adminCount === 0 &&
            process.env.ADMIN_EMAIL &&
            process.env.ADMIN_PASSWORD_HASH
          ) {
            await Admin.create({
              email: process.env.ADMIN_EMAIL.trim(),
              password: process.env.ADMIN_PASSWORD_HASH,
            })
          }

          const admin = await Admin.findOne({
            email: { $regex: new RegExp(`^${escapeRegex(rawEmail)}$`, 'i') },
          })

          if (!admin) {
            return null
          }

          // Email OTP sign-in flow
          if (otp) {
            if (
              !admin.otpHash ||
              !admin.otpExpiresAt ||
              new Date(admin.otpExpiresAt).getTime() < Date.now() ||
              (admin.otpAttempts || 0) >= MAX_OTP_ATTEMPTS
            ) {
              return null
            }

            const isOtpValid = await bcrypt.compare(otp, admin.otpHash)
            if (!isOtpValid) {
              const nextAttempts = (admin.otpAttempts || 0) + 1
              admin.otpAttempts = nextAttempts
              if (nextAttempts >= MAX_OTP_ATTEMPTS) {
                admin.otpHash = null
                admin.otpExpiresAt = null
              }
              await admin.save()
              return null
            }

            // Single-use clear on success
            admin.otpHash = null
            admin.otpExpiresAt = null
            admin.otpAttempts = 0
            await admin.save()

            return {
              id: admin._id.toString(),
              email: admin.email,
              name: 'Admin',
            }
          }

          // Standard password sign-in flow
          if (password) {
            const isValid = await bcrypt.compare(password, admin.password)
            if (isValid) {
              return {
                id: admin._id.toString(),
                email: admin.email,
                name: 'Admin',
              }
            }
          }

          return null
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: THIRTY_DAYS_SECONDS,
  },
  jwt: {
    maxAge: THIRTY_DAYS_SECONDS,
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id
        token.email = user.email
      }
      if (trigger === 'update' && session?.email) {
        token.email = session.email
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        if (token.email) {
          session.user.email = token.email as string
        }
      }
      return session
    },
  },
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }