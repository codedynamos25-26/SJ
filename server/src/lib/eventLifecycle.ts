import { Resend } from 'resend'
import { and, eq, lt, ne } from 'drizzle-orm'
import { db, events } from '../db'
import { cacheDel } from './cache'

export type EventLifecycleState =
  | 'CANCELLED'
  | 'COMPLETED'
  | 'LIVE NOW'
  | 'STARTING SOON'
  | 'THIS WEEK'
  | 'UPCOMING'

export type RegistrationState =
  | 'REGISTRATION CLOSED'
  | 'WAITLIST OPEN'
  | 'SOLD OUT'
  | 'OPEN'

export interface ComputedEventState {
  lifecycleState: EventLifecycleState
  registrationState: RegistrationState
  effectiveStatus: string
  closedByTime: boolean
}

export const parseServerDate = (value?: unknown): Date | null => {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const str = String(value).trim()
  if (!str) return null
  const normalized = str.replace(/[\u2013\u2014]/g, '-').replace(/(\b\d{1,2})\s*-\s*\d{1,2}\b/g, '$1')
  if (!/\b(19|20)\d{2}\b/.test(normalized)) {
    const now = new Date()
    const attempt = new Date(`${normalized} ${now.getFullYear()}`)
    if (!Number.isNaN(attempt.getTime())) {
      if (attempt.getTime() < now.getTime() - 180 * 86400_000) {
        const nextYr = new Date(`${normalized} ${now.getFullYear() + 1}`)
        if (!Number.isNaN(nextYr.getTime())) return nextYr
      }
      return attempt
    }
  }
  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function computeEventState(ev: any, nowMs = Date.now()): ComputedEventState {
  const startDt = parseServerDate(ev.startsAt) || parseServerDate(ev.date)
  const endDt = parseServerDate(ev.endsAt)
  const deadlineDt = parseServerDate(ev.registrationDeadline)

  const startMs = startDt?.getTime() ?? null
  const endMs = endDt?.getTime() ?? null
  const deadlineMs = deadlineDt?.getTime() ?? null

  const closedByTime = !!(endMs !== null && endMs < nowMs)
  const isManualClosed = (ev.status || '').toLowerCase() === 'closed' || (ev.status || '').toLowerCase() === 'finished'

  let lifecycleState: EventLifecycleState = 'UPCOMING'
  if (ev.cancelled) {
    lifecycleState = 'CANCELLED'
  } else if (closedByTime || isManualClosed) {
    lifecycleState = 'COMPLETED'
  } else if (startMs !== null && startMs <= nowMs && (endMs === null || endMs >= nowMs)) {
    lifecycleState = 'LIVE NOW'
  } else if (startMs !== null) {
    const diffHours = (startMs - nowMs) / 3600_000
    if (diffHours <= 48) {
      lifecycleState = 'STARTING SOON'
    } else if (diffHours <= 24 * 7) {
      lifecycleState = 'THIS WEEK'
    } else {
      lifecycleState = 'UPCOMING'
    }
  }

  let registrationState: RegistrationState = 'OPEN'
  const pastDeadline = deadlineMs !== null && deadlineMs < nowMs
  const slotsLeft = Number(ev.slots ?? 0)

  if (ev.cancelled || closedByTime || isManualClosed || pastDeadline) {
    registrationState = 'REGISTRATION CLOSED'
  } else if (slotsLeft <= 0) {
    registrationState = ev.waitlistEnabled === false ? 'SOLD OUT' : 'WAITLIST OPEN'
  } else {
    registrationState = 'OPEN'
  }

  let effectiveStatus = ev.status || 'Open'
  if (ev.cancelled) effectiveStatus = 'Cancelled'
  else if (closedByTime || isManualClosed) effectiveStatus = 'Closed'
  else if (slotsLeft <= 0) effectiveStatus = 'Full'
  else effectiveStatus = 'Open'

  return {
    lifecycleState,
    registrationState,
    effectiveStatus,
    closedByTime,
  }
}

export function enrichEventPayload(ev: any, extra: Record<string, unknown> = {}) {
  const computed = computeEventState(ev)
  return {
    ...ev,
    status: computed.effectiveStatus,
    closedByTime: computed.closedByTime,
    lifecycleState: computed.lifecycleState,
    registrationState: computed.registrationState,
    ...extra,
  }
}

export async function syncAutomatedEventStatuses(): Promise<void> {
  try {
    const now = new Date()
    const expired = await db
      .update(events)
      .set({ status: 'Closed' })
      .where(and(lt(events.endsAt, now), ne(events.status, 'Closed')))
      .returning({ id: events.id })

    if (expired.length > 0) {
      await Promise.allSettled([
        cacheDel('events:public'),
        cacheDel('stats:home'),
      ])
    }
  } catch (err) {
    console.warn('[EventLifecycle] Status sync skipped:', err instanceof Error ? err.message : err)
  }
}

export async function sendEventNotificationEmail(
  to: string,
  subject: string,
  html: string,
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured' }
  }
  try {
    const resend = new Resend(apiKey)
    const { error } = await resend.emails.send({
      from: 'Code Dynamos Events <onboarding@resend.dev>',
      to,
      subject,
      html,
    })
    if (error) {
      return { sent: false, reason: error.message }
    }
    return { sent: true }
  } catch (err) {
    return { sent: false, reason: err instanceof Error ? err.message : 'Email send error' }
  }
}
