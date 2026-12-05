import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import PublicLayout from '../components/layouts/PublicLayout'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'
import { DEMO_EVENTS, type ArenaEvent } from '../data/fallbackArena'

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

  const { data: rawEvents = DEMO_EVENTS } = useQuery({
    queryKey: ['events'],
    initialData: DEMO_EVENTS,
    retry: false,
    refetchInterval: 45_000,
    queryFn: fetchEvents,
  })

  const events = useMemo(() => sortNewestFirst(rawEvents, (e) => e.date), [rawEvents])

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
