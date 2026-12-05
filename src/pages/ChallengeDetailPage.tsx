import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import { EvaErrorLoader } from '../components/ui/UiverseElements'
import PosterFrame from '../components/ui/PosterFrame'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import WinnerShowcase from '../components/ui/WinnerShowcase'
import {
  formatCountdown,
  getDemoChallengeById,
  type ArenaChallenge,
} from '../data/fallbackArena'

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

const diffStyle: Record<string, { text: string; border: string; frame: string; icon: string }> = {
  Legendary: {
    text: 'text-[#fbbf24]',
    border: 'border-[#fbbf24]/60',
    frame: 'from-[#fbbf24]/80 via-[#d97706]/50 to-white/15',
    icon: 'military_tech',
  },
  Hard: {
    text: 'text-[#ef4444]',
    border: 'border-[#ef4444]/60',
    frame: 'from-[#ef4444]/80 via-[#dc2626]/50 to-white/15',
    icon: 'terminal',
  },
  Medium: {
    text: 'text-amber-300',
    border: 'border-amber-400/50',
    frame: 'from-amber-400/75 via-[#dc2626]/45 to-white/15',
    icon: 'memory',
  },
  Easy: {
    text: 'text-emerald-300',
    border: 'border-emerald-400/50',
    frame: 'from-emerald-400/75 via-[#fbbf24]/45 to-white/15',
    icon: 'code',
  },
}

const defaultRequirements = ['Valid Code Dynamos account', 'Solo participation only', 'Submission via GitHub repo']
const defaultTimeline = [
  'Registration|Enroll before sprint closes',
  'Sprint|Architect & benchmark your solution',
  'Submission|Push repository + verification notes',
  'Review|Panel audit + XP payout',
]
const defaultPrizes = ['1st|₹10,000 + XP Boost', '2nd|₹5,000', '3rd|₹2,500']

const ChallengeDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const demoChallenge = getDemoChallengeById(id)

  const { data: challenge, isLoading, isError } = useQuery<ArenaChallenge>({
    queryKey: ['challenge', id],
    queryFn: async () => {
      if (id?.startsWith('demo-') && demoChallenge) return demoChallenge
      try {
        const res = await api.get<ArenaChallenge>(`/challenges/${id}`)
        return res.data
      } catch (err) {
        if (demoChallenge) return demoChallenge
        throw err
      }
    },
    enabled: !!id,
  })

  const enrollMutation = useMutation({
    mutationFn: () => api.post<{ xpAwarded?: number }>(`/challenges/${id}/enroll`),
    onSuccess: (res) => {
      const xp = res.data?.xpAwarded
      setActionMsg({
        type: 'ok',
        text: xp && xp > 0 ? `Sprint active! +${xp} XP credited.` : 'Sprint initialized in your dashboard.',
      })
      queryClient.invalidateQueries({ queryKey: ['challenge', id] })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      setActionMsg({ type: 'err', text: apiErr?.response?.data?.error || 'Could not initialize sprint.' })
    },
  })

  const unenrollMutation = useMutation({
    mutationFn: () => api.delete(`/challenges/${id}/enroll`),
    onSuccess: () => {
      setActionMsg({ type: 'ok', text: 'Sprint enrollment cancelled.' })
      queryClient.invalidateQueries({ queryKey: ['challenge', id] })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      setActionMsg({ type: 'err', text: apiErr?.response?.data?.error || 'Could not cancel enrollment.' })
    },
  })

  const handleAction = () => {
    if (!challenge) return
    if (challenge.id.startsWith('demo-')) {
      setActionMsg({
        type: 'ok',
        text: 'Showcase preview active — live sprint initialization unlocks when published from Admin.',
      })
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/challenges/${id}` } } })
      return
    }
    setActionMsg(null)
    if (challenge.enrolledByMe) {
      unenrollMutation.mutate()
    } else {
      enrollMutation.mutate()
    }
  }

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center h-96 bg-[#07090d]">
          <span className="font-mono text-[#fbbf24] text-xs tracking-[0.3em] uppercase animate-pulse">
            LOADING ARENA SPRINT...
          </span>
        </div>
      </PublicLayout>
    )
  }

  if (isError || !challenge) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center justify-center min-h-[28rem] gap-4 bg-[#07090d] px-4">
          <EvaErrorLoader message="Sprint node not found or failed to load." />
          <Link to="/challenges" className="text-[#fbbf24] font-mono text-xs uppercase tracking-widest hover:underline">
            ← Back to Arena Challenges
          </Link>
        </div>
      </PublicLayout>
    )
  }

  const isPending = enrollMutation.isPending || unenrollMutation.isPending
  const isClosed = (challenge.status || 'Open') === 'Closed'
  const countdown = formatCountdown(challenge.endsAt)
  const style = diffStyle[challenge.difficulty] ?? diffStyle['Medium']

  const timeline = (challenge.timeline && challenge.timeline.length > 0 ? challenge.timeline : defaultTimeline)
    .map((item) => {
      const [phase, ...rest] = item.split('|')
      return { phase: (phase ?? '').trim(), desc: rest.join('|').trim() }
    })
    .filter((item) => item.phase && item.desc)

  const requirements = challenge.requirements && challenge.requirements.length > 0
    ? challenge.requirements
    : defaultRequirements

  const prizes = (challenge.prizes && challenge.prizes.length > 0 ? challenge.prizes : defaultPrizes)
    .map((item) => {
      const [place, ...rest] = item.split('|')
      return { place: (place ?? '').trim(), reward: rest.join('|').trim() }
    })
    .filter((item) => item.place && item.reward)

  return (
    <PublicLayout>
      {/* Breadcrumb */}
      <div className="px-4 sm:px-8 py-4 bg-[#07090d] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <Link
            to="/challenges"
            className="text-[10px] font-mono text-white/65 hover:text-[#fbbf24] transition-colors uppercase tracking-[0.22em] inline-flex items-center gap-2"
          >
            <span>←</span>
            <span>Back to Arena Challenges</span>
          </Link>
          {challenge.id.startsWith('demo-') && (
            <span className="px-2.5 py-0.5 rounded-full border border-[#fbbf24]/35 bg-[#fbbf24]/10 font-mono text-[9.5px] uppercase tracking-widest text-[#fbbf24]">
              Showcase Preview
            </span>
          )}
        </div>
      </div>

      {/* Framed Sprint Poster / Brochure Showcase */}
      <div className="bg-[#07090d] px-4 sm:px-8 pt-6">
        <div className="max-w-[1440px] mx-auto group">
          <PosterFrame
            src={challenge.image}
            alt={challenge.title}
            variant="detail"
            nodeTag={`SPRINT #${challenge.id.slice(-4).toUpperCase()}`}
            subtitle={challenge.difficulty}
            icon={style.icon}
            accentColor="gold"
            onInspect={challenge.image ? () => setLightboxOpen(true) : undefined}
          />
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && challenge.image && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
              onClick={() => setLightboxOpen(false)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
              <img src={challenge.image} alt={challenge.title} className="w-full max-h-[85vh] object-contain rounded-xl border border-white/10" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#fbbf24]">Challenge / {challenge.difficulty}</span>
                <span className="text-[#F4F1EA] font-['Montserrat'] font-bold uppercase text-sm">{challenge.title}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero */}
      <section className="py-10 sm:py-14 px-4 sm:px-8 bg-[#07090d] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <span className={`text-[10px] font-mono font-black px-3 py-1 rounded border uppercase ${style.text} ${style.border}`}>
              {challenge.difficulty}
            </span>
            <span className="text-[10px] font-mono px-3 py-1 rounded border border-white/10 text-white/65 uppercase">
              {challenge.participants} dynamites
            </span>
            <span className={`text-[10px] font-mono px-3 py-1 rounded border uppercase ${!isClosed ? 'border-emerald-400/45 text-emerald-300 bg-emerald-500/10' : 'border-white/15 text-white/50'}`}>
              {isClosed ? 'CLOSED' : '● OPEN'}
            </span>
            {countdown && !isClosed && (
              <span className="text-[10px] font-mono px-3 py-1 rounded border border-[#fbbf24]/30 text-[#fbbf24]">
                {countdown}
              </span>
            )}
            {challenge.enrolledByMe && (
              <span className="text-[10px] font-mono px-3 py-1 rounded border border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fbbf24] uppercase">
                Enrolled ✓
              </span>
            )}
          </div>

          <div className="flex items-start gap-3 sm:gap-4 mb-4">
            <span className={`material-symbols-outlined text-3xl sm:text-4xl shrink-0 ${style.text}`}>{style.icon}</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black italic uppercase tracking-tighter max-w-3xl break-words font-['Orbitron'] text-[#F4F1EA]">
              {challenge.title}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            {challenge.tags.map((tag) => (
              <span key={tag} className="text-[10px] font-mono px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03] text-white/75 uppercase tracking-wider">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-10 sm:py-16 px-4 sm:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Specifications */}
          <div className="lg:col-span-2 space-y-8">
            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#fbbf24] via-[#dc2626] to-transparent" />
              <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#fbbf24] mb-3">Mission Brief</h2>
              <p className="text-sm sm:text-base font-body text-[#F4F1EA]/90 leading-relaxed">{challenge.description}</p>
            </div>

            {challenge.winners && challenge.winners.length > 0 && (
              <WinnerShowcase
                title="Sprint Finalists / Winners"
                subPrefix="Claimed"
                icon="workspace_premium"
                winners={challenge.winners}
              />
            )}

            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6 sm:p-8">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-white/55 mb-6">Execution Timeline</h2>
              <div className="space-y-0 border-l-2 border-white/10 pl-6">
                {timeline.map((t, i) => (
                  <div key={i} className="relative pb-6 last:pb-0">
                    <div className={`absolute -left-[29px] top-1 w-3 h-3 rounded-full border-2 bg-[#07090d] ${style.border}`} />
                    <div className={`text-[10px] font-mono uppercase tracking-widest mb-1 ${style.text}`}>{t.phase}</div>
                    <div className="text-sm font-body text-white/80">{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6 sm:p-8">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#ef4444] mb-4">Engineering Requirements</h2>
              <ul className="space-y-3">
                {requirements.map((r) => (
                  <li key={r} className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-sm text-[#fbbf24] mt-0.5">check_circle</span>
                    <span className="font-body text-sm text-white/80">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Action + Prize Cartridge */}
          <div className="lg:sticky lg:top-28 self-start space-y-5">
            <div
              style={{
                clipPath:
                  'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))',
              }}
              className={`p-[1.5px] bg-gradient-to-br ${style.frame} shadow-[0_24px_65px_rgba(0,0,0,0.75)]`}
            >
              <div
                style={{
                  clipPath:
                    'polygon(0 0, calc(100% - 17px) 0, 100% 17px, 100% 100%, 17px 100%, 0 calc(100% - 17px))',
                }}
                className="bg-[#0b0f17] p-7"
              >
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="rounded-xl bg-[#07090d] border border-white/10 p-3">
                    <div className="text-[9px] font-mono uppercase tracking-widest text-white/45">XP Reward</div>
                    <div className={`font-['Orbitron'] text-lg font-black mt-1 ${style.text}`}>+{challenge.xp.toLocaleString()}</div>
                  </div>
                  <div className="rounded-xl bg-[#07090d] border border-white/10 p-3">
                    <div className="text-[9px] font-mono uppercase tracking-widest text-white/45">Prize Pool</div>
                    <div className="font-['Orbitron'] text-lg font-black text-[#F4F1EA] mt-1">₹{challenge.pool.toLocaleString()}</div>
                  </div>
                </div>

                <button
                  onClick={handleAction}
                  disabled={isPending || isClosed}
                  className={`w-full py-3.5 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] border transition-all disabled:opacity-40 cursor-pointer ${
                    isClosed
                      ? 'bg-white/[0.03] border-white/10 text-white/40 cursor-not-allowed'
                      : challenge.enrolledByMe
                      ? 'border-[#ef4444]/60 text-[#ef4444] hover:bg-[#ef4444] hover:text-white'
                      : 'bg-[#F4F1EA] text-[#07090d] border-[#F4F1EA] hover:bg-[#fbbf24] hover:border-[#fbbf24]'
                  }`}
                >
                  {isPending
                    ? 'PROCESSING...'
                    : isClosed
                    ? 'SPRINT CLOSED'
                    : challenge.enrolledByMe
                    ? 'CANCEL ENROLLMENT'
                    : challenge.id.startsWith('demo-')
                    ? 'SHOWCASE PREVIEW'
                    : !user
                    ? 'LOGIN TO INITIALIZE'
                    : 'INITIALIZE SPRINT →'}
                </button>

                {actionMsg && (
                  <p
                    className={`text-[11px] font-mono mt-3 text-center ${
                      actionMsg.type === 'ok' ? 'text-[#fbbf24]' : 'text-[#ef4444]'
                    }`}
                  >
                    {actionMsg.text}
                  </p>
                )}

                {challenge.externalUrl && (
                  <a
                    href={isClosed ? undefined : ensureAbsoluteUrl(challenge.externalUrl)}
                    target={isClosed ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className={`w-full mt-3 py-3.5 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] border transition-all text-center block ${
                      isClosed
                        ? 'opacity-40 cursor-not-allowed pointer-events-none border-white/10 text-white/40'
                        : `${style.text} ${style.border} hover:bg-white/[0.06]`
                    }`}
                  >
                    {isClosed ? 'CONTEST CLOSED' : 'GO TO EXTERNAL CONTEST ↗'}
                  </a>
                )}
              </div>
            </div>

            {/* Prize Distribution Panel */}
            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6">
              <h3 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#fbbf24] mb-4">Prize Distribution</h3>
              <div className="space-y-3">
                {prizes.map((p) => (
                  <div key={p.place} className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.06] last:border-0">
                    <span className={`text-[10px] font-mono font-black uppercase ${style.text}`}>{p.place}</span>
                    <span className="text-xs sm:text-sm font-body text-[#F4F1EA] text-right">{p.reward}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

export default ChallengeDetailPage
