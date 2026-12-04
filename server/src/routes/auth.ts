import { Router } from 'express'
import { OAuth2Client } from 'google-auth-library'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { Resend } from 'resend'
import { eq } from 'drizzle-orm'
import { db, users } from '../db'
import { signToken, authenticate } from '../middleware/auth'
import { authRateLimiter } from '../middleware/rateLimiter'

const RAW_GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '212640393402-ud3mar6rlp3rrjg1n8cgvepshpfb7jsn.apps.googleusercontent.com'
const GOOGLE_CLIENT_ID = RAW_GOOGLE_CLIENT_ID.trim().replace(/^["']|["']$/g, '')
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID)

// Lazy-initialize Resend so the server doesn't crash if the key is missing at startup
function getResend(): Resend {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error('RESEND_API_KEY is not set in environment variables')
  return new Resend(key)
}

const router = Router()

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const isProd = process.env.NODE_ENV === 'production'

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' as const : 'lax' as const,
  maxAge: 24 * 60 * 60 * 1000 // 24 hours
}

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.clearCookie('token', cookieOptions).json({ message: 'Logged out successfully' })
})

// POST /api/auth/login
router.post('/login', authRateLimiter, async (req, res): Promise<void> => {
  try {
    const { email, password } = req.body as { email?: unknown; password?: unknown }

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required' })
      return
    }
    if (password.length > 128) {
      res.status(400).json({ error: 'Invalid credentials' })
      return
    }

    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()))
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid credentials' })
      return
    }

    const valid = bcrypt.compareSync(password, user.passwordHash)
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' })
      return
    }

    if (user.role !== 'admin') {
      res.status(403).json({ error: 'Access restricted to administrators only. Please authenticate via Google SSO.' })
      return
    }

    const token = signToken({ userId: user.id, email: user.email, name: user.name, role: user.role as 'member' | 'admin' })

    const leetcodeScore = Math.floor((user.leetcodeSolved ?? 0) * 0.4 + (user.leetcodeRating ?? 0) * 0.6)

    res.cookie('token', token, cookieOptions).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, xp: user.xp + leetcodeScore, rank: user.rank, usn: user.usn, department: user.department, year: user.year, semester: user.semester, githubUrl: user.githubUrl, linkedinUrl: user.linkedinUrl, avatar: user.avatar, leetcodeProfile: user.leetcodeProfile, leetcodeSolved: user.leetcodeSolved, track: user.track },
    })
  } catch (err) {
    console.error('Admin login error:', err)
    res.status(503).json({ error: 'Authentication service could not reach database. Please try again.' })
  }
})

// POST /api/auth/signup
router.post('/signup', authRateLimiter, async (req, res): Promise<void> => {
  try {
    const { email, name, password, track, usn, department, year, semester } = req.body as {
      email?: unknown
      name?: unknown
      password?: unknown
      track?: unknown
      usn?: unknown
      department?: unknown
      year?: unknown
      semester?: unknown
    }

    if (
      typeof email !== 'string' ||
      typeof name !== 'string' ||
      typeof password !== 'string' ||
      typeof track !== 'string' ||
      !email.trim() ||
      !name.trim() ||
      !track.trim()
    ) {
      res.status(400).json({ error: 'All fields are required' })
      return
    }
    const emailLower = email.toLowerCase().trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower) || emailLower.length > 160) {
      res.status(400).json({ error: 'Invalid email address format' })
      return
    }
    if (!emailLower.endsWith('@cmr.edu.in')) {
      res.status(403).json({ error: 'Only student accounts ending with @cmr.edu.in are allowed to sign up.' })
      return
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters' })
      return
    }

    const [existing] = await db.select().from(users).where(eq(users.email, emailLower))
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' })
      return
    }

    const id = `u${Date.now()}`

    const [newUser] = await db.insert(users).values({
      id,
      email: emailLower,
      name: name.trim().slice(0, 80),
      role: 'member',
      passwordHash: bcrypt.hashSync(password, 10),
      usn: typeof usn === 'string' && usn.trim() ? usn.trim().slice(0, 30) : null,
      department: typeof department === 'string' && department.trim() ? department.trim().slice(0, 60) : null,
      year: typeof year === 'string' && year.trim() ? year.trim().slice(0, 30) : null,
      semester: typeof semester === 'string' && semester.trim() ? semester.trim().slice(0, 20) : null,
      xp: 0,
      rank: 0,
      track: track.trim().slice(0, 50),
    }).returning()

    const token = signToken({ userId: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role as 'member' | 'admin' })

    res.status(201).cookie('token', token, cookieOptions).json({
      token,
      user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role, xp: newUser.xp, rank: newUser.rank, usn: newUser.usn, department: newUser.department, year: newUser.year, semester: newUser.semester, githubUrl: newUser.githubUrl, linkedinUrl: newUser.linkedinUrl, avatar: newUser.avatar, leetcodeProfile: newUser.leetcodeProfile, leetcodeSolved: newUser.leetcodeSolved, track: newUser.track },
    })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(503).json({ error: 'Signup service could not reach database. Please try again.' })
  }
})

// GET /api/auth/me
router.get('/me', authenticate, async (req, res): Promise<void> => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const leetcodeScore = Math.floor((user.leetcodeSolved ?? 0) * 0.4 + (user.leetcodeRating ?? 0) * 0.6)

    res.json({ id: user.id, email: user.email, name: user.name, role: user.role, xp: user.xp + leetcodeScore, rank: user.rank, usn: user.usn, department: user.department, year: user.year, semester: user.semester, githubUrl: user.githubUrl, linkedinUrl: user.linkedinUrl, avatar: user.avatar, leetcodeProfile: user.leetcodeProfile, leetcodeSolved: user.leetcodeSolved, track: user.track, createdAt: user.createdAt })
  } catch (err) {
    console.error('Auth me error:', err)
    res.status(503).json({ error: 'Failed to load user profile' })
  }
})


// POST /api/auth/forgot-password
router.post('/forgot-password', authRateLimiter, async (req, res): Promise<void> => {
  try {
    const { email } = req.body as { email?: unknown }
    if (typeof email !== 'string' || !email.trim() || email.length > 160) {
      res.status(400).json({ error: 'Valid email is required' })
      return
    }

    const emailStr = email.toLowerCase().trim()
    const [user] = await db.select().from(users).where(eq(users.email, emailStr))
    if (!user) {
      res.json({ message: 'If an account exists, a reset link was sent.' })
      return
    }

    const resetToken = crypto.randomBytes(32).toString('hex')
    const resetTokenExpiry = new Date(Date.now() + 3600000)

    await db.update(users).set({ resetToken, resetTokenExpiry }).where(eq(users.id, user.id))

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`

    if (process.env.RESEND_API_KEY) {
      try {
        const { error: resendError } = await getResend().emails.send({
          from: 'Code Dynamos <onboarding@resend.dev>',
          to: 'codedynamos25@gmail.com', // Must match Resend verified sender until domain is verified
          subject: `Password Reset Request for ${user.email}`,
          html: `
            <h2>Password Reset Request</h2>
            <p><strong>User:</strong> ${escapeHtml(user.name)} (${escapeHtml(user.email)})</p>
            <p>They requested a password reset. Forward this link to them, or copy and send it:</p>
            <p><a href="${resetUrl}">${resetUrl}</a></p>
            <p>This link expires in 1 hour.</p>
            <hr/>
            <p><small>Once you verify a domain at resend.com/domains, emails will go directly to users.</small></p>
          `,
        })
        if (resendError) {
          console.error('Resend error:', resendError)
          res.status(500).json({ error: 'Failed to send email. Please contact support.' })
          return
        }
      } catch (err) {
        console.error('Failed to send email via Resend:', err)
        res.status(500).json({ error: 'Failed to send email. Please contact support.' })
        return
      }
    } else {
      console.log(`\n[MOCK EMAIL] Reset Link: ${resetUrl}\n`)
    }

    res.json({ message: 'If an account exists, a reset link was sent.' })
  } catch (error) {
    console.error('Error in forgot-password:', error)
    res.status(500).json({ error: 'Internal server error while processing request' })
  }
})

// POST /api/auth/reset-password
router.post('/reset-password', authRateLimiter, async (req, res): Promise<void> => {
  try {
    const { token, newPassword } = req.body as { token?: unknown; newPassword?: unknown }
    if (typeof token !== 'string' || typeof newPassword !== 'string' || !token.trim() || !newPassword) {
      res.status(400).json({ error: 'Token and new password are required' })
      return
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters' })
      return
    }

    const [user] = await db.select().from(users).where(eq(users.resetToken, token.trim()))
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      res.status(400).json({ error: 'Invalid or expired reset token' })
      return
    }

    const passwordHash = bcrypt.hashSync(newPassword, 10)
    await db.update(users).set({ passwordHash, resetToken: null, resetTokenExpiry: null }).where(eq(users.id, user.id))

    res.json({ message: 'Password has been reset successfully' })
  } catch (error) {
    console.error('Error in reset-password:', error)
    res.status(500).json({ error: 'Internal server error while resetting password' })
  }
})

// POST /api/auth/google — Verify Google ID token and login/signup (validates @cmr.edu.in)
router.post('/google', authRateLimiter, async (req, res): Promise<void> => {
  const { credential, usn, department, year, semester, track } = req.body as {
    credential?: string
    usn?: string
    department?: string
    year?: string
    semester?: string
    track?: string
  }

  if (!credential) {
    res.status(400).json({ error: 'Google credential token is required' })
    return
  }

  try {
    const validAudiences = Array.from(new Set([
      GOOGLE_CLIENT_ID,
      '212640393402-ud3mar6rlp3rrjg1n8cgvepshpfb7jsn.apps.googleusercontent.com'
    ])).filter(Boolean)

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: validAudiences,
    })
    const payload = ticket.getPayload()
    if (!payload) {
      res.status(400).json({ error: 'Invalid Google token payload' })
      return
    }

    const { email, email_verified: emailVerified, name, sub: googleId } = payload
    if (!email || emailVerified === false) {
      res.status(400).json({ error: 'Verified email not provided by Google' })
      return
    }

    const emailLower = email.toLowerCase().trim()
    if (!emailLower.endsWith('@cmr.edu.in')) {
      res.status(403).json({ error: 'Only student accounts ending with @cmr.edu.in are allowed to login or sign up.' })
      return
    }

    // Check if user exists
    const [user] = await db.select().from(users).where(eq(users.email, emailLower))

    if (user) {
      // User exists, update googleId if not set
      if (!user.googleId) {
        await db.update(users).set({ googleId }).where(eq(users.id, user.id))
        user.googleId = googleId
      }
      
      const token = signToken({ userId: user.id, email: user.email, name: user.name, role: user.role as 'member' | 'admin' })
      const leetcodeScore = Math.floor((user.leetcodeSolved ?? 0) * 0.4 + (user.leetcodeRating ?? 0) * 0.6)
      
      res.cookie('token', token, cookieOptions).json({
        token,
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name, 
          role: user.role, 
          xp: user.xp + leetcodeScore, 
          rank: user.rank, 
          usn: user.usn, 
          department: user.department, 
          year: user.year, 
          semester: user.semester, 
          githubUrl: user.githubUrl, 
          linkedinUrl: user.linkedinUrl,
          avatar: user.avatar,
          leetcodeProfile: user.leetcodeProfile, 
          leetcodeSolved: user.leetcodeSolved, 
          track: user.track 
        },
      })
      return
    }

    // Auto-create new user securely on first Google SSO sign-in (one-click, zero data-entry login)
    const id = `u${Date.now()}`
    const [newUser] = await db.insert(users).values({
      id,
      email: emailLower,
      name: name || 'Google User',
      role: 'member',
      googleId,
      usn: usn ?? '',
      department: department ?? 'N/A',
      year: year ?? 'N/A',
      semester: semester ?? 'N/A',
      xp: 0,
      rank: 0,
      track: track ?? 'Fullstack',
    }).returning()

    const token = signToken({ userId: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role as 'member' | 'admin' })

    res.status(201).cookie('token', token, cookieOptions).json({
      token,
      user: { 
        id: newUser.id, 
        email: newUser.email, 
        name: newUser.name, 
        role: newUser.role, 
        xp: newUser.xp, 
        rank: newUser.rank, 
        usn: newUser.usn, 
        department: newUser.department, 
        year: newUser.year, 
        semester: newUser.semester, 
        githubUrl: newUser.githubUrl, 
        linkedinUrl: newUser.linkedinUrl,
        avatar: newUser.avatar,
        leetcodeProfile: newUser.leetcodeProfile, 
        leetcodeSolved: newUser.leetcodeSolved, 
        track: newUser.track 
      },
    })

  } catch (error: any) {
    console.error('Google Auth Error:', error)
    res.status(401).json({ error: error?.message || 'Failed to verify Google token securely. Please try again.' })
  }
})

export default router
