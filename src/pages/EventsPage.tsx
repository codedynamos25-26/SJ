import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import PublicLayout from '../components/layouts/PublicLayout'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'
import { DEMO_CHALLENGES, DEMO_EVENTS, type ArenaChallenge, type ArenaEvent } from '../data/fallbackArena'

interface ProjectSummary {
  id: string
  title: string
  status?: string
  createdAt?: string
  date?: string
  img?: string
}

export interface CalendarScheduleItem {
  id: string
  title: string
  kind: 'Event' | 'Challenge' | 'Project'
  dateStr: string
  to: string
  image?: string
}

const fetchEvents = () =>
  api
    .get<ArenaEvent[]>('/events', { timeout: 10000 })
    .then((r) => {
      const live = r.data || []
      if (live.length >= 10) return live
      const seen = new Set(live.map((e) => e.title.trim().toLowerCase()))
      const extras = DEMO_EVENTS.filter((d) => !seen.has(d.title.trim().toLowerCase()))
      return [...live, ...extras].slice(0, 10)
    })
    .catch(() => DEMO_EVENTS)

const EventsPage = () => {
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: rawEvents = [] } = useQuery({
    queryKey: ['events'],
    retry: false,
    refetchInterval: 45_000,
    queryFn: fetchEvents,
  })

  const { data: rawChallenges = DEMO_CHALLENGES } = useQuery<ArenaChallenge[]>({
    queryKey: ['challenges'],
    retry: false,
    queryFn: () =>
      api
        .get<ArenaChallenge[]>('/challenges', { timeout: 10000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_CHALLENGES))
        .catch(() => DEMO_CHALLENGES),
  })

  const { data: rawProjects = [] } = useQuery<ProjectSummary[]>({
    queryKey: ['projects'],
    retry: false,
    queryFn: () =>
      api
        .get<ProjectSummary[]>('/projects', { timeout: 10000 })
        .then((r) => r.data || [])
        .catch(() => []),
  })

  const events = useMemo(() => sortNewestFirst(rawEvents, (e) => e.date), [rawEvents])

  const calendarItems = useMemo<CalendarScheduleItem[]>(() => {
    const evItems: CalendarScheduleItem[] = events.map((ev) => ({
      id: `ev-${ev.id}`,
      title: ev.title,
      kind: 'Event',
      dateStr: ev.date,
      to: `/events/${ev.id}`,
      image: ev.image,
    }))
    const chItems: CalendarScheduleItem[] = rawChallenges.map((ch, idx) => ({
      id: `ch-${ch.id}`,
      title: ch.title,
      kind: 'Challenge',
      dateStr: ch.endsAt || `2026-12-${String(10 + ((idx * 3) % 18)).padStart(2, '0')}`,
      to: `/challenges/${ch.id}`,
      image: ch.image ?? undefined,
    }))
    const prItems: CalendarScheduleItem[] = rawProjects.map((pr, idx) => ({
      id: `pr-${pr.id}`,
      title: pr.title,
      kind: 'Project',
      dateStr: pr.date || pr.createdAt || `2026-12-${String(8 + ((idx * 4) % 19)).padStart(2, '0')}`,
      to: '/projects',
      image: pr.img,
    }))
    return [...evItems, ...chItems, ...prItems]
  }, [events, rawChallenges, rawProjects])

  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => api.post<{ xpAwarded?: number }>(`/events/${eventId}/rsvp`),
    onSuccess: (res) => {
      const xp = res.data?.xpAwarded
      setNotice({
        type: 'ok',
        text: xp && xp > 0 ? `Registration confirmed. +${xp} XP synced.` : 'Registration confirmed.',
      })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not complete registration. Please try again.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (eventId: string) => api.delete(`/events/${eventId}/rsvp`),
    onSuccess: () => {
      setNotice({ type: 'ok', text: 'RSVP cancelled and seat released.' })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not cancel registration.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const handleRsvp = (ev: ArenaEvent) => {
    if (ev.id.startsWith('demo-')) {
      navigate(`/events/${ev.id}`)
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/events' } } })
      return
    }
    if (ev.enrolledByMe) {
      cancelMutation.mutate(ev.id)
      return
    }
    rsvpMutation.mutate(ev.id)
  }

  return (
    <PublicLayout noTopPadding>
      {notice && (
        <div
          className={`fixed top-24 right-4 z-[240] px-4 py-2.5 rounded-lg border font-mono text-xs shadow-2xl ${
            notice.type === 'ok'
              ? 'bg-[#091318] border-[#22d3ee]/50 text-[#22d3ee]'
              : 'bg-[#1a0a0c] border-red-500/50 text-red-300'
          }`}
        >
          {notice.text}
        </div>
      )}

      <EventEvolutionTimeline
        events={events}
        calendarItems={calendarItems}
        onRsvp={handleRsvp}
        isRsvpPending={(eventId) =>
          (rsvpMutation.isPending && rsvpMutation.variables === eventId) ||
          (cancelMutation.isPending && cancelMutation.variables === eventId)
        }
      />
    </PublicLayout>
  )
}

export default EventsPage
