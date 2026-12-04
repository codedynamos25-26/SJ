import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import type { EventSubmission, EventTeam, PlatformEvent } from '../../lib/eventsPlatform'

interface HackathonModuleProps {
  event: PlatformEvent
  onRequireLogin: () => void
  onFeedback: (type: 'ok' | 'err', text: string) => void
}

const HackathonModule = ({ event, onRequireLogin, onFeedback }: HackathonModuleProps) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [subTab, setSubTab] = useState<'teams' | 'submit' | 'showcase'>('teams')

  // Team Form State
  const [teamName, setTeamName] = useState('')
  const [looking, setLooking] = useState(true)
  const [skillsNeeded, setSkillsNeeded] = useState('')
  const [inviteCode, setInviteCode] = useState('')

  const teams: EventTeam[] = event.teams ?? []
  const submissions: EventSubmission[] = event.submissions ?? []

  const myTeam = user
    ? teams.find((t) => t.members.some((m) => m.userId === user.id))
    : undefined

  const mySubmission = user
    ? submissions.find((s) => (myTeam && s.teamId === myTeam.id) || s.submitterId === user.id)
    : undefined

  // Project Submission Form State
  const [projTitle, setProjTitle] = useState(mySubmission?.title ?? '')
  const [projDesc, setProjDesc] = useState(mySubmission?.description ?? '')
  const [projRepo, setProjRepo] = useState(mySubmission?.repoUrl ?? '')
  const [projDemo, setProjDemo] = useState(mySubmission?.demoUrl ?? '')
  const [projVideo, setProjVideo] = useState(mySubmission?.videoUrl ?? '')
  const [projTech, setProjTech] = useState((mySubmission?.techStack ?? []).join(', '))
  const [projImage, setProjImage] = useState(mySubmission?.images?.[0] ?? '')

  const refreshEvent = () => {
    queryClient.invalidateQueries({ queryKey: ['event', event.id] })
  }

  const createTeamMutation = useMutation({
    mutationFn: () =>
      api.post(`/events/${event.id}/teams`, {
        name: teamName,
        lookingForTeammates: looking,
        skillsNeeded,
      }),
    onSuccess: () => {
      onFeedback('ok', 'Team created! Share your invite code with teammates.')
      setTeamName('')
      setSkillsNeeded('')
      refreshEvent()
    },
    onError: (err: any) => {
      onFeedback('err', err?.response?.data?.error || 'Could not create team.')
    },
  })

  const joinTeamMutation = useMutation({
    mutationFn: () => api.post(`/events/${event.id}/teams/join`, { inviteCode }),
    onSuccess: (res) => {
      onFeedback('ok', res.data?.message || 'Joined team!')
      setInviteCode('')
      refreshEvent()
    },
    onError: (err: any) => {
      onFeedback('err', err?.response?.data?.error || 'Invalid invite code or team full.')
    },
  })

  const leaveTeamMutation = useMutation({
    mutationFn: (teamId: string) => api.delete(`/events/${event.id}/teams/${teamId}/leave`),
    onSuccess: () => {
      onFeedback('ok', 'Updated team membership.')
      refreshEvent()
    },
    onError: (err: any) => {
      onFeedback('err', err?.response?.data?.error || 'Failed to update team.')
    },
  })

  const submitProjectMutation = useMutation({
    mutationFn: () =>
      api.post(`/events/${event.id}/submissions`, {
        title: projTitle,
        description: projDesc,
        repoUrl: projRepo,
        demoUrl: projDemo,
        videoUrl: projVideo,
        techStack: projTech,
        images: projImage ? [projImage] : [],
      }),
    onSuccess: () => {
      onFeedback('ok', 'Project submission saved cleanly.')
      refreshEvent()
      setSubTab('showcase')
    },
    onError: (err: any) => {
      onFeedback('err', err?.response?.data?.error || 'Could not save submission.')
    },
  })

  const voteMutation = useMutation({
    mutationFn: (subId: string) => api.post(`/events/${event.id}/submissions/${subId}/vote`),
    onSuccess: () => refreshEvent(),
    onError: (err: any) => {
      onFeedback('err', err?.response?.data?.error || 'Could not record vote.')
    },
  })

  const maxTeamSize = Math.max(1, Number(event.maxTeamSize ?? 4))
  const collaboratorsTeams = teams.filter((t) => t.lookingForTeammates && t.members.length < maxTeamSize)

  return (
    <div className="rounded-2xl bg-[#0b1220] border border-[#a855f7]/35 overflow-hidden shadow-[0_24px_65px_rgba(3,7,18,0.65)]">
      <div className="h-1 w-full bg-gradient-to-r from-[#a855f7] via-[#22d3ee] to-[#ec4899]" />

      {/* Header + Sub-tabs */}
      <div className="p-6 bg-[#070b14] border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#c084fc]">
            DEVPOST WORKFLOW // TEAM &amp; BUILD HUB
          </div>
          <h2 className="font-['Orbitron'] font-black uppercase text-xl text-white mt-0.5">
            HACKATHON &amp; COMPETITION WORKSPACE
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#0b1220] border border-white/10">
          {([
            { id: 'teams', label: `Teams (${teams.length})` },
            { id: 'submit', label: mySubmission ? 'Edit Submission' : 'Submit Project' },
            { id: 'showcase', label: `Showcase (${submissions.length})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                subTab === t.id
                  ? 'bg-[#a855f7] text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {/* ── TEAMS & TEAMMATE DISCOVERY ── */}
        {subTab === 'teams' && (
          <div className="space-y-6">
            {!user ? (
              <div className="rounded-xl bg-[#070b14] border border-white/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-white text-sm">Sign in to form or join a team</div>
                  <div className="text-xs text-white/55 font-mono mt-0.5">
                    Max team size: {maxTeamSize} · Min size: {event.minTeamSize ?? 1}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="px-5 py-2.5 rounded-xl bg-[#22d3ee] text-[#060913] font-mono text-[10px] font-black uppercase tracking-wider"
                >
                  Login to Collaborate
                </button>
              </div>
            ) : myTeam ? (
              <div className="rounded-xl bg-[#070b14] border border-[#22d3ee]/40 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-[9.5px] uppercase tracking-widest text-[#22d3ee]">YOUR ACTIVE SQUAD</span>
                    <h3 className="font-['Orbitron'] font-black text-xl text-white">{myTeam.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {myTeam.inviteCode && (
                      <div className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-[#d3ef57]/40 font-mono text-xs text-[#d3ef57]">
                        CODE: <strong className="select-all">{myTeam.inviteCode}</strong>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => leaveTeamMutation.mutate(myTeam.id)}
                      disabled={leaveTeamMutation.isPending}
                      className="px-3 py-1.5 rounded-lg border border-[#ef4444]/50 text-[#fca5a5] hover:bg-[#ef4444] hover:text-white font-mono text-[10px] uppercase font-bold transition-colors"
                    >
                      {myTeam.leaderId === user.id ? 'Disband Team' : 'Leave Team'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {myTeam.members.map((m) => (
                    <div key={m.userId} className="rounded-lg bg-[#0b1220] border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-xs text-white">{m.name}</div>
                        <div className="font-mono text-[9.5px] text-white/50">{m.track || 'Member'}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white/5 font-mono text-[9px] uppercase text-[#c084fc]">
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Create Team */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    createTeamMutation.mutate()
                  }}
                  className="rounded-xl bg-[#070b14] border border-white/10 p-5 space-y-3"
                >
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#22d3ee]">
                    Create New Team (Max {maxTeamSize})
                  </div>
                  <input
                    type="text"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Team Name (e.g. Cyber Knights)"
                    className="w-full rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                  />
                  <input
                    type="text"
                    value={skillsNeeded}
                    onChange={(e) => setSkillsNeeded(e.target.value)}
                    placeholder="Skills needed (e.g. Rust, UI/UX, ML)"
                    className="w-full rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                  />
                  <label className="flex items-center gap-2 text-xs font-mono text-white/70 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={looking}
                      onChange={(e) => setLooking(e.target.checked)}
                      className="accent-[#22d3ee]"
                    />
                    <span>List team as looking for collaborators</span>
                  </label>
                  <button
                    type="submit"
                    disabled={createTeamMutation.isPending}
                    className="w-full py-2.5 rounded-lg bg-[#22d3ee] text-[#060913] font-mono text-[10px] font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                  >
                    {createTeamMutation.isPending ? 'Creating...' : 'Create Team & Generate Code'}
                  </button>
                </form>

                {/* Join Team */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    joinTeamMutation.mutate()
                  }}
                  className="rounded-xl bg-[#070b14] border border-white/10 p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#c084fc]">
                      Join Existing Team via Invite Code
                    </div>
                    <input
                      type="text"
                      required
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="Enter 6-char invite code (e.g. A1B2C3)"
                      className="w-full rounded-lg bg-[#0b1220] border border-white/15 px-3 py-2.5 text-xs font-mono uppercase text-white outline-none focus:border-[#a855f7]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={joinTeamMutation.isPending}
                    className="w-full py-2.5 rounded-lg bg-[#a855f7] text-white font-mono text-[10px] font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                  >
                    {joinTeamMutation.isPending ? 'Joining...' : 'Join Team →'}
                  </button>
                </form>
              </div>
            )}

            {/* Collaborator Finder */}
            <div>
              <h4 className="font-mono text-[10px] uppercase tracking-widest text-white/55 mb-3">
                Teams Looking for Collaborators ({collaboratorsTeams.length})
              </h4>
              {collaboratorsTeams.length === 0 ? (
                <div className="rounded-xl bg-[#070b14] border border-white/10 p-5 text-xs font-mono text-white/45">
                  No teams currently recruiting — create a team above to recruit teammates!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {collaboratorsTeams.map((t) => (
                    <div key={t.id} className="rounded-xl bg-[#070b14] border border-white/10 p-4 flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{t.name}</span>
                        <span className="font-mono text-[9.5px] text-[#d3ef57]">
                          {t.members.length} / {maxTeamSize} members
                        </span>
                      </div>
                      {t.skillsNeeded.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {t.skillsNeeded.map((sk) => (
                            <span key={sk} className="px-2 py-0.5 rounded bg-white/5 text-[9px] font-mono text-[#22d3ee]">
                              Need: {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── PROJECT SUBMISSION FORM ── */}
        {subTab === 'submit' && (
          <div>
            {!user ? (
              <div className="rounded-xl bg-[#070b14] border border-white/10 p-6 flex items-center justify-between">
                <span className="text-xs font-mono text-white/70">Sign in to submit your team project.</span>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="px-5 py-2.5 rounded-xl bg-[#22d3ee] text-[#060913] font-mono text-[10px] font-black uppercase"
                >
                  Login
                </button>
              </div>
            ) : event.submissionsLocked ? (
              <div className="rounded-xl bg-[#070b14] border border-[#ef4444]/40 p-6 text-center font-mono text-xs text-[#fca5a5]">
                Submissions are locked by the organizer. Judging is in progress.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submitProjectMutation.mutate()
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/60 mb-1">
                      Project Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={projTitle}
                      onChange={(e) => setProjTitle(e.target.value)}
                      placeholder="e.g. Autonomous Drone Telemetry OS"
                      className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/60 mb-1">
                      Technologies Used (comma separated)
                    </label>
                    <input
                      type="text"
                      value={projTech}
                      onChange={(e) => setProjTech(e.target.value)}
                      placeholder="React, Rust, PostgreSQL, ROS2"
                      className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/60 mb-1">
                    Project Description &amp; Problem Solved *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={projDesc}
                    onChange={(e) => setProjDesc(e.target.value)}
                    placeholder="Explain architecture, challenges tackled, and key results..."
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs text-white outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="url"
                    value={projRepo}
                    onChange={(e) => setProjRepo(e.target.value)}
                    placeholder="GitHub Repo URL"
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                  />
                  <input
                    type="url"
                    value={projDemo}
                    onChange={(e) => setProjDemo(e.target.value)}
                    placeholder="Live Demo URL"
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                  />
                  <input
                    type="url"
                    value={projVideo}
                    onChange={(e) => setProjVideo(e.target.value)}
                    placeholder="Video Presentation URL"
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                  />
                </div>

                <input
                  type="url"
                  value={projImage}
                  onChange={(e) => setProjImage(e.target.value)}
                  placeholder="Project Artwork / Screenshot Image URL (optional)"
                  className="w-full rounded-xl bg-[#070b14] border border-white/15 px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#22d3ee]"
                />

                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-[10px] text-white/50">
                    {myTeam ? `Submitting as Team: ${myTeam.name}` : 'Submitting as Individual'}
                  </span>
                  <button
                    type="submit"
                    disabled={submitProjectMutation.isPending}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#a855f7] to-[#22d3ee] text-white font-mono text-[10px] font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-50"
                  >
                    {submitProjectMutation.isPending
                      ? 'Saving...'
                      : mySubmission
                      ? 'Update Submission'
                      : 'Submit Project →'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ── PROJECT SHOWCASE GALLERY & VOTING ── */}
        {subTab === 'showcase' && (
          <div>
            {submissions.length === 0 ? (
              <div className="rounded-xl bg-[#070b14] border border-white/10 p-8 text-center font-mono text-xs text-white/50">
                No project submissions uploaded yet. Be the first team to ship!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl bg-[#070b14] border border-white/10 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#22d3ee]">
                          {sub.teamName ? `TEAM ${sub.teamName}` : sub.submitterName || 'Builder'}
                        </span>
                        {sub.award && (
                          <span className="px-2 py-0.5 rounded bg-[#d3ef57]/15 border border-[#d3ef57]/40 font-mono text-[9px] font-bold text-[#d3ef57] uppercase">
                            🏆 {sub.award}
                          </span>
                        )}
                      </div>
                      <h4 className="font-['Orbitron'] font-bold text-base text-white mb-1.5">{sub.title}</h4>
                      <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed mb-3">
                        {sub.description}
                      </p>
                      {sub.techStack?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {sub.techStack.map((tech) => (
                            <span key={tech} className="px-2 py-0.5 rounded bg-white/5 text-[9px] font-mono text-white/70">
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {sub.repoUrl && (
                          <a
                            href={sub.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 font-mono text-[9.5px] text-white/80"
                          >
                            GitHub ↗
                          </a>
                        )}
                        {sub.demoUrl && (
                          <a
                            href={sub.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[#22d3ee]/15 font-mono text-[9.5px] text-[#22d3ee]"
                          >
                            Live Demo ↗
                          </a>
                        )}
                        {sub.videoUrl && (
                          <a
                            href={sub.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded bg-[#a855f7]/15 font-mono text-[9.5px] text-[#c084fc]"
                          >
                            Video ↗
                          </a>
                        )}
                      </div>

                      {event.votingEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!user) return onRequireLogin()
                            voteMutation.mutate(sub.id)
                          }}
                          className={`px-3 py-1 rounded-lg font-mono text-[10px] font-bold flex items-center gap-1 transition-colors ${
                            sub.votedByMe
                              ? 'bg-[#d3ef57] text-[#060913]'
                              : 'bg-white/5 border border-white/15 text-white/80 hover:border-[#d3ef57]'
                          }`}
                        >
                          <span>▲</span>
                          <span>{sub.votes}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default HackathonModule
