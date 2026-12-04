import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'

interface OrganizerParticipant {
  id: string
  name: string
  email: string
  usn?: string | null
  regStatus: string
  ticketCode?: string | null
  checkedIn: boolean
  college?: string | null
  regDepartment?: string | null
  enrolledAt?: string | null
}

interface OrganizerSubmission {
  id: string
  title: string
  description: string
  submitterName: string
  teamName?: string | null
  repoUrl?: string | null
  demoUrl?: string | null
  totalScore: number
  award?: string | null
  scores: Array<{ id: string; totalScore: number; feedback?: string | null }>
}

interface Props {
  eventId: string
  eventTitle: string
  submissionsLocked?: boolean
  votingEnabled?: boolean
  onClose: () => void
  onToggleEventFlag: (patch: Record<string, unknown>) => void
}

const OrganizerEventOperationsModal = ({
  eventId,
  eventTitle,
  submissionsLocked = false,
  votingEnabled = false,
  onClose,
  onToggleEventFlag,
}: Props) => {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'participants' | 'checkin' | 'announce' | 'judging'>('participants')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'waitlisted' | 'pending' | 'rejected'>('all')
  const [ticketInput, setTicketInput] = useState('')
  const [annTitle, setAnnTitle] = useState('')
  const [annMsg, setAnnMsg] = useState('')
  const [annEmail, setAnnEmail] = useState(false)
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, { score: string; feedback: string; award: string }>>({})
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const notify = (ok: boolean, text: string) => {
    setFeedback({ ok, text })
    window.setTimeout(() => setFeedback((prev) => (prev?.text === text ? null : prev)), 4500)
  }

  const { data: participants = [], isLoading: loadingParts } = useQuery<OrganizerParticipant[]>({
    queryKey: ['admin-event-participants', eventId],
    queryFn: () => api.get(`/admin/events/${eventId}/participants`).then((r) => r.data),
  })

  const { data: submissions = [], isLoading: loadingSubs } = useQuery<OrganizerSubmission[]>({
    queryKey: ['admin-event-submissions', eventId],
    queryFn: () => api.get(`/admin/events/${eventId}/submissions`).then((r) => r.data),
  })

  const updatePartMutation = useMutation({
    mutationFn: ({ userId, patch }: { userId: string; patch: { regStatus?: string; checkedIn?: boolean } }) =>
      api.patch(`/admin/events/${eventId}/participants/${userId}`, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-event-participants', eventId] })
      queryClient.invalidateQueries({ queryKey: ['admin-events'] })
      notify(true, 'Participant status updated')
    },
    onError: (err: any) => notify(false, err?.response?.data?.error || 'Update failed'),
  })

  const checkinMutation = useMutation({
    mutationFn: (ticketCode: string) => api.post(`/admin/events/${eventId}/checkin`, { ticketCode }),
    onSuccess: (res) => {
      setTicketInput('')
      queryClient.invalidateQueries({ queryKey: ['admin-event-participants', eventId] })
      queryClient.invalidateQueries({ queryKey: ['admin-events'] })
      notify(true, res.data?.message || 'Checked in!')
    },
    onError: (err: any) => notify(false, err?.response?.data?.error || 'Check-in failed'),
  })

  const postAnnMutation = useMutation({
    mutationFn: () =>
      api.post(`/admin/events/${eventId}/announcements`, {
        title: annTitle,
        message: annMsg,
        sendEmail: annEmail,
      }),
    onSuccess: (res) => {
      setAnnTitle('')
      setAnnMsg('')
      queryClient.invalidateQueries({ queryKey: ['event', eventId] })
      notify(true, `Announcement published${res.data?.emailsQueued ? ` (${res.data.emailsQueued} emails queued)` : ''}`)
    },
    onError: (err: any) => notify(false, err?.response?.data?.error || 'Failed to publish announcement'),
  })

  const scoreMutation = useMutation({
    mutationFn: ({ subId, totalScore, fb, award }: { subId: string; totalScore: number; fb: string; award: string }) =>
      api.post(`/admin/events/${eventId}/submissions/${subId}/score`, {
        totalScore,
        feedback: fb,
        award: award || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-event-submissions', eventId] })
      queryClient.invalidateQueries({ queryKey: ['event', eventId] })
      notify(true, 'Judge score & award saved')
    },
    onError: (err: any) => notify(false, err?.response?.data?.error || 'Scoring failed'),
  })

  const filteredParticipants = participants.filter((p) => {
    if (statusFilter !== 'all' && p.regStatus !== statusFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.ticketCode || '').toLowerCase().includes(q) ||
      (p.usn || '').toLowerCase().includes(q)
    )
  })

  const confirmedCount = participants.filter((p) => p.regStatus === 'confirmed').length
  const waitlistCount = participants.filter((p) => p.regStatus === 'waitlisted').length
  const pendingCount = participants.filter((p) => p.regStatus === 'pending').length
  const checkedInCount = participants.filter((p) => p.checkedIn).length

  const handleDownloadCsv = async () => {
    try {
      const res = await api.get(`/admin/events/${eventId}/participants/csv`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `event-${eventId}-participants.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      notify(false, 'CSV export failed')
    }
  }

  return (
    <div className="fixed inset-0 z-[120] bg-black/85 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0E0D0C] border border-[#707889]/40 overflow-hidden flex flex-col shadow-2xl">
        <div className="px-6 py-4 bg-[#070605] border-b border-[#707889]/25 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.26em] text-[#D97736]">
              ORGANIZER OPERATIONS CONSOLE
            </div>
            <h3 className="font-['Space_Grotesk'] font-bold uppercase text-lg sm:text-xl text-[#FEFEFE]">
              {eventTitle}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-3 py-1.5 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] font-mono text-[10px] uppercase text-[#FEFEFE] hover:text-[#D97736]"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 border border-[#707889]/35 text-[#707889] hover:text-[#FEFEFE] flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        </div>

        <div className="px-6 py-3 bg-[#0B0A09] border-b border-[#707889]/25 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-[#070605] border border-[#707889]/20 p-2">
            <div className="font-mono text-[9px] text-[#707889] uppercase">Confirmed</div>
            <div className="font-mono text-base font-bold text-[#FEFEFE]">{confirmedCount}</div>
          </div>
          <div className="bg-[#070605] border border-[#707889]/20 p-2">
            <div className="font-mono text-[9px] text-[#707889] uppercase">Waitlisted</div>
            <div className="font-mono text-base font-bold text-[#D97736]">{waitlistCount}</div>
          </div>
          <div className="bg-[#070605] border border-[#707889]/20 p-2">
            <div className="font-mono text-[9px] text-[#707889] uppercase">Pending</div>
            <div className="font-mono text-base font-bold text-[#9A9593]">{pendingCount}</div>
          </div>
          <div className="bg-[#070605] border border-[#707889]/20 p-2">
            <div className="font-mono text-[9px] text-[#707889] uppercase">Checked In</div>
            <div className="font-mono text-base font-bold text-[#B4581B]">{checkedInCount}</div>
          </div>
        </div>

        <div className="px-6 py-2.5 bg-[#070605] border-b border-[#707889]/25 flex flex-wrap gap-2">
          {([
            { id: 'participants', label: `Participants (${participants.length})` },
            { id: 'checkin', label: 'QR / Ticket Check-In' },
            { id: 'announce', label: 'Announcements & Reminders' },
            { id: 'judging', label: `Submissions & Judging (${submissions.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                activeTab === t.id
                  ? 'bg-[#B4581B] text-[#FEFEFE]'
                  : 'bg-[#0E0D0C] border border-[#707889]/25 text-[#9A9593] hover:text-[#FEFEFE]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div className={`px-6 py-2 font-mono text-xs ${feedback.ok ? 'bg-[#d3ef57]/15 text-[#d3ef57]' : 'bg-[#ef4444]/15 text-[#fca5a5]'}`}>
            {feedback.text}
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'participants' && (
            <>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, USN, ticket code..."
                  className="flex-1 rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2 text-xs font-mono text-white outline-none focus:border-[#22d3ee]"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2 text-xs font-mono text-white outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="waitlisted">Waitlisted</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {loadingParts ? (
                <div className="text-xs font-mono text-white/50">Loading registrations...</div>
              ) : filteredParticipants.length === 0 ? (
                <div className="rounded-xl bg-[#070b14] border border-white/10 p-6 text-center text-xs font-mono text-white/50">
                  No participants match the current filter.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredParticipants.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-[#070b14] border border-white/10 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{p.name}</span>
                          <span className="px-2 py-0.5 rounded bg-white/5 font-mono text-[9px] uppercase text-[#22d3ee]">
                            {p.regStatus}
                          </span>
                          {p.checkedIn && (
                            <span className="px-2 py-0.5 rounded bg-[#d3ef57]/15 font-mono text-[9px] font-bold text-[#d3ef57]">
                              CHECKED IN ✓
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[10px] text-white/55 mt-0.5">
                          {p.email} {p.ticketCode ? `· Ticket: ${p.ticketCode}` : ''} {p.college ? `· ${p.college}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.regStatus !== 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => updatePartMutation.mutate({ userId: p.id, patch: { regStatus: 'confirmed' } })}
                            className="px-2.5 py-1 rounded bg-[#d3ef57] text-[#060913] font-mono text-[9.5px] font-black uppercase"
                          >
                            Approve / Confirm
                          </button>
                        )}
                        {p.regStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => updatePartMutation.mutate({ userId: p.id, patch: { regStatus: 'rejected' } })}
                            className="px-2.5 py-1 rounded border border-[#ef4444]/40 text-[#fca5a5] font-mono text-[9.5px] uppercase"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updatePartMutation.mutate({ userId: p.id, patch: { checkedIn: !p.checkedIn } })}
                          className="px-2.5 py-1 rounded border border-white/15 text-white/80 hover:border-[#22d3ee] font-mono text-[9.5px] uppercase"
                        >
                          {p.checkedIn ? 'Undo Check-in' : 'Mark Checked In'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'checkin' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (ticketInput.trim()) checkinMutation.mutate(ticketInput.trim())
              }}
              className="rounded-xl bg-[#070b14] border border-white/10 p-6 space-y-4 max-w-xl"
            >
              <div className="font-mono text-xs uppercase tracking-wider text-[#22d3ee]">
                Scan or Enter Ticket Code
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
                  placeholder="CD-XXXX-XXXXXX"
                  className="flex-1 rounded-xl bg-[#0b1220] border border-white/15 focus:border-[#22d3ee] px-4 py-3 text-sm font-mono uppercase text-white outline-none"
                />
                <button
                  type="submit"
                  disabled={checkinMutation.isPending}
                  className="px-6 py-3 rounded-xl bg-[#d3ef57] text-[#060913] font-mono text-xs font-black uppercase"
                >
                  {checkinMutation.isPending ? '...' : 'Check In'}
                </button>
              </div>
              <p className="text-[11px] font-mono text-white/50">
                Verifies confirmed registration and records timestamped attendance immediately.
              </p>
            </form>
          )}

          {activeTab === 'announce' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                postAnnMutation.mutate()
              }}
              className="rounded-xl bg-[#070b14] border border-white/10 p-6 space-y-4 max-w-2xl"
            >
              <div className="font-mono text-xs uppercase tracking-wider text-[#c084fc]">
                Publish Live Event Update / Reminder
              </div>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Update Title (e.g. Submission Deadline Extended 1 Hour)"
                className="w-full rounded-xl bg-[#0b1220] border border-white/15 px-4 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
              />
              <textarea
                required
                rows={3}
                value={annMsg}
                onChange={(e) => setAnnMsg(e.target.value)}
                placeholder="Write message shown at the top of the event detail page..."
                className="w-full rounded-xl bg-[#0b1220] border border-white/15 px-4 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee] resize-none"
              />
              <label className="flex items-center gap-2 text-xs font-mono text-white/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={annEmail}
                  onChange={(e) => setAnnEmail(e.target.checked)}
                  className="accent-[#22d3ee]"
                />
                <span>Also email confirmed participants (requires Resend API key)</span>
              </label>
              <button
                type="submit"
                disabled={postAnnMutation.isPending}
                className="px-6 py-2.5 rounded-xl bg-[#a855f7] text-white font-mono text-xs font-black uppercase tracking-wider"
              >
                {postAnnMutation.isPending ? 'Publishing...' : 'Send Dispatch →'}
              </button>
            </form>
          )}

          {activeTab === 'judging' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onToggleEventFlag({ submissionsLocked: !submissionsLocked })}
                  className={`px-3.5 py-2 rounded-xl border font-mono text-[10px] font-bold uppercase ${
                    submissionsLocked
                      ? 'border-[#ef4444] text-[#fca5a5] bg-[#ef4444]/10'
                      : 'border-[#d3ef57]/45 text-[#d3ef57]'
                  }`}
                >
                  {submissionsLocked ? 'Unlock Submissions' : 'Lock Submissions'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleEventFlag({ votingEnabled: !votingEnabled })}
                  className={`px-3.5 py-2 rounded-xl border font-mono text-[10px] font-bold uppercase ${
                    votingEnabled
                      ? 'border-[#22d3ee] text-[#22d3ee] bg-[#22d3ee]/10'
                      : 'border-white/20 text-white/70'
                  }`}
                >
                  {votingEnabled ? 'Community Voting: ON' : 'Enable Community Voting'}
                </button>
              </div>

              {loadingSubs ? (
                <div className="text-xs font-mono text-white/50">Loading submissions...</div>
              ) : submissions.length === 0 ? (
                <div className="rounded-xl bg-[#070b14] border border-white/10 p-6 text-center text-xs font-mono text-white/50">
                  No project submissions yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {submissions.map((sub) => {
                    const draft = scoreDrafts[sub.id] ?? {
                      score: String(sub.totalScore ?? 0),
                      feedback: '',
                      award: sub.award ?? '',
                    }
                    return (
                      <div key={sub.id} className="rounded-xl bg-[#070b14] border border-white/10 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-white text-sm">{sub.title}</h4>
                            <div className="font-mono text-[10px] text-[#22d3ee]">
                              {sub.teamName || sub.submitterName} · Current Avg Score: {sub.totalScore}
                            </div>
                          </div>
                          <div className="flex gap-2 text-[10px] font-mono">
                            {sub.repoUrl && <a href={sub.repoUrl} target="_blank" rel="noopener noreferrer" className="text-white/80 underline">GitHub ↗</a>}
                            {sub.demoUrl && <a href={sub.demoUrl} target="_blank" rel="noopener noreferrer" className="text-[#22d3ee] underline">Demo ↗</a>}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="number"
                            value={draft.score}
                            onChange={(e) => setScoreDrafts((s) => ({ ...s, [sub.id]: { ...draft, score: e.target.value } }))}
                            placeholder="Score (0-100)"
                            className="rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2 text-xs font-mono text-white"
                          />
                          <input
                            type="text"
                            value={draft.award}
                            onChange={(e) => setScoreDrafts((s) => ({ ...s, [sub.id]: { ...draft, award: e.target.value } }))}
                            placeholder="Award badge (optional)"
                            className="rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={draft.feedback}
                            onChange={(e) => setScoreDrafts((s) => ({ ...s, [sub.id]: { ...draft, feedback: e.target.value } }))}
                            placeholder="Private judge notes..."
                            className="rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              scoreMutation.mutate({
                                subId: sub.id,
                                totalScore: Number(draft.score || 0),
                                fb: draft.feedback,
                                award: draft.award,
                              })
                            }
                            className="rounded-lg bg-[#d3ef57] text-[#060913] font-mono text-[10px] font-black uppercase px-3 py-2"
                          >
                            Save Score
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OrganizerEventOperationsModal
