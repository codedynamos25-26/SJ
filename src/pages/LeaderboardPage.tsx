import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink, Search, Trophy, X } from 'lucide-react'
import PublicLayout from '../components/layouts/PublicLayout'
import WinnerPodiumScene from '../components/leaderboard/WinnerPodiumScene'
import { api } from '../lib/api'
import { safeExternalUrl } from '../lib/imageUtils'

interface LeaderEntry {
  id: string
  name: string
  email?: string
  avatar?: string
  xp: number
  rank: number
  track: string
  usn?: string
  department?: string
  year?: string
  semester?: string
  position: number
  badge: string
  leetcodeSolved?: number
  leetcodeRating?: number
  leetcodeProfile?: string
  githubUrl?: string
  linkedinUrl?: string
}

const BADGE_STYLE: Record<string, { text: string; bg: string; border: string }> = {
  Legendary: { text: 'text-[#fbbf24]', bg: 'bg-[#fbbf24]/10', border: 'border-[#fbbf24]/40' },
  Architect: { text: 'text-[#ef4444]', bg: 'bg-[#ef4444]/10', border: 'border-[#ef4444]/40' },
  Elite:     { text: 'text-[#74facb]', bg: 'bg-[#74facb]/10', border: 'border-[#74facb]/40' },
  Expert:    { text: 'text-sky-400',   bg: 'bg-sky-400/10',   border: 'border-sky-400/40' },
  Senior:    { text: 'text-white/70',  bg: 'bg-white/5',      border: 'border-white/20' },
  Member:    { text: 'text-white/45',  bg: 'bg-white/5',      border: 'border-white/10' },
}

const DEMO_LEADERBOARD: LeaderEntry[] = [
  { id: 'lb-1', name: 'Abhishek C K', xp: 4850, rank: 1, track: 'Competitive Systems', department: 'CSE', semester: '6', year: '3rd Year', position: 1, badge: 'Legendary', leetcodeSolved: 412, leetcodeRating: 1940, leetcodeProfile: 'codedynamos', githubUrl: 'https://github.com/Jayaduran/SJ-Club' },
  { id: 'lb-2', name: 'Sujal Jondhale', xp: 4620, rank: 2, track: 'Full-Stack Architecture', department: 'CSE', semester: '6', year: '3rd Year', position: 2, badge: 'Legendary', leetcodeSolved: 365, leetcodeRating: 1860, leetcodeProfile: 'codedynamos', githubUrl: 'https://github.com/Jayaduran/SJ-Club' },
  { id: 'lb-3', name: 'Jayaduran T', xp: 4410, rank: 3, track: 'Systems & Security', department: 'CSE', semester: '6', year: '3rd Year', position: 3, badge: 'Architect', leetcodeSolved: 340, leetcodeRating: 1810, leetcodeProfile: 'codedynamos', githubUrl: 'https://github.com/Jayaduran/SJ-Club' },
  { id: 'lb-4', name: 'Sai Niranjanaa D', xp: 3980, rank: 4, track: 'Operations & Cloud', department: 'CSE', semester: '4', year: '2nd Year', position: 4, badge: 'Elite', leetcodeSolved: 280, leetcodeRating: 1715 },
  { id: 'lb-5', name: 'Sidhant Saswat', xp: 3740, rank: 5, track: 'Full-Stack Engineering', department: 'CSE', semester: '4', year: '2nd Year', position: 5, badge: 'Elite', leetcodeSolved: 245, leetcodeRating: 1680 },
  { id: 'lb-6', name: 'Kavin', xp: 3290, rank: 6, track: 'Growth & DevRel', department: 'IT', semester: '4', year: '2nd Year', position: 6, badge: 'Expert', leetcodeSolved: 190, leetcodeRating: 1590 },
  { id: 'lb-7', name: 'Dikshith', xp: 3120, rank: 7, track: 'Creative UI Systems', department: 'CSE', semester: '4', year: '2nd Year', position: 7, badge: 'Expert', leetcodeSolved: 175, leetcodeRating: 1540 },
]

const LeaderboardPage = () => {
  const [view, setView] = useState<'club' | 'leetcode'>('club')
  const [search, setSearch] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<LeaderEntry | null>(null)

  const { data: entries = [], isLoading } = useQuery<LeaderEntry[]>({
    queryKey: ['leaderboard'],
    retry: false,
    queryFn: () =>
      api
        .get<LeaderEntry[]>('/leaderboard', { timeout: 10000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_LEADERBOARD))
        .catch(() => DEMO_LEADERBOARD),
    refetchInterval: 30000,
  })

  const rankedAll = useMemo(() => {
    let list = [...entries]
    if (view === 'leetcode') {
      list = list
        .filter((e) => e.leetcodeSolved && e.leetcodeSolved > 0)
        .sort((a, b) => {
          const aScore = (a.leetcodeRating || 0) * 0.6 + (a.leetcodeSolved || 0) * 0.4
          const bScore = (b.leetcodeRating || 0) * 0.6 + (b.leetcodeSolved || 0) * 0.4
          return bScore - aScore
        })
    } else {
      list = list.sort((a, b) => b.xp - a.xp)
    }
    return list.map((e, i) => ({ ...e, dynamicPos: i + 1 }))
  }, [entries, view])

  const filteredAndSorted = useMemo(() => {
    if (!search.trim()) return rankedAll
    const s = search.toLowerCase()
    return rankedAll.filter(
      (e) =>
        e.name.toLowerCase().includes(s) ||
        e.department?.toLowerCase().includes(s) ||
        e.track?.toLowerCase().includes(s),
    )
  }, [rankedAll, search])

  const departmentCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredAndSorted.forEach((e) => {
      const dept = e.department || 'Unknown'
      counts[dept] = (counts[dept] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [filteredAndSorted])

  const top3 = rankedAll.slice(0, 3)

  return (
    <PublicLayout noTopPadding>
      {/* ══════════════════════════════════════════════════════════════════
          TOP HEADER + IMAGE-MATCHED 3D ROBOT WINNER PODIUM
          - radial-gradient aligned at very top (noTopPadding).
          - Fits completely inside initial screen; fills only when loaded!
      ══════════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-[100dvh] flex flex-col justify-between pt-20 md:pt-24 pb-6 px-4 sm:px-6 md:px-10 bg-[#050508] border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_-20%,_rgba(220,38,38,0.14)_0%,_transparent_55%)] pointer-events-none" />

        {/* Header Bar */}
        <div className="max-w-[1440px] w-full mx-auto relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div
                className={`text-[10.5px] font-black tracking-[0.42em] uppercase mb-2 font-['Space_Mono'] flex items-center gap-2 transition-colors ${
                  view === 'club' ? 'text-[#fbbf24]' : 'text-[#ef4444]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full animate-pulse transition-colors ${
                    view === 'club' ? 'bg-[#fbbf24]' : 'bg-[#ef4444]'
                  }`}
                />
                PERFORMANCE OF DYNAMITES
              </div>
              <AnimatePresence mode="wait">
                <motion.h1
                  key={view}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight mb-3 font-['Montserrat'] text-[#F4F1EA]"
                >
                  {view === 'club' ? 'Elite Ranks' : 'LeetCode'}
                </motion.h1>
              </AnimatePresence>
              <div
                className={`h-1 w-28 bg-gradient-to-r transition-all duration-500 ${
                  view === 'club' ? 'from-[#fbbf24] via-[#dc2626]' : 'from-[#ef4444] via-[#fbbf24]'
                } to-transparent`}
              />
            </div>

            {/* View Toggles with Smooth Spring Indicator */}
            <div className="flex items-center gap-3 self-start md:self-auto">
              <div className="relative flex p-1 bg-white/5 rounded-full border border-white/15 backdrop-blur-xl">
                {(['club', 'leetcode'] as const).map((tabKey) => {
                  const active = view === tabKey
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setView(tabKey)}
                      className={`relative px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-colors duration-200 z-10 ${
                        active
                          ? tabKey === 'club'
                            ? 'text-[#07090d]'
                            : 'text-white'
                          : 'text-white/55 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="leaderboard-view-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className={`absolute inset-0 rounded-full -z-10 ${
                            tabKey === 'club'
                              ? 'bg-[#fbbf24] shadow-[0_0_20px_rgba(251,191,36,0.35)]'
                              : 'bg-[#dc2626] shadow-[0_0_20px_rgba(220,38,38,0.35)]'
                          }`}
                        />
                      )}
                      {tabKey === 'club' ? 'Club XP' : 'LeetCode'}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 3D Robot Podium Showcase (fills ONLY once loaded) */}
        <div className="max-w-[1320px] w-full mx-auto relative z-10 my-auto pt-4 pb-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-14 h-14 border-2 border-white/10 border-t-[#fbbf24] rounded-full animate-spin" />
              <span className="font-mono text-xs uppercase tracking-[0.35em] text-[#fbbf24] animate-pulse">
                LOADING WINNERS ARENA...
              </span>
            </div>
          ) : top3.length === 0 ? (
            <div className="py-12 text-center font-mono text-xs text-white/45 uppercase tracking-widest">
              No ranked winners available yet.
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.985 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                <WinnerPodiumScene
                  winners={top3}
                  view={view}
                  onSelectWinner={(w) => {
                    const match = rankedAll.find((e) => e.id === w.id)
                    if (match) setSelectedStudent(match)
                  }}
                />
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Bottom Cue */}
        <div className="max-w-[1440px] w-full mx-auto relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-white/40">
          <span className="flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>CLICK ANY WINNER TO OPEN PROFILE • {rankedAll.length} RANKED</span>
          </span>
          <span>SEARCH &amp; STANDINGS ↓</span>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SEARCH & FLOATING FILTER BAR (Below Winners Podium)
      ══════════════════════════════════════════════════════════════════ */}
      <section className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-6 rounded-2xl bg-[#0b0f17]/95 backdrop-blur-xl border border-white/10 py-3.5 px-4 sm:px-5 shadow-2xl">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            <div className="relative flex-1 group">
              <Search
                className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-white/30 transition-colors ${
                  view === 'club' ? 'group-focus-within:text-[#fbbf24]' : 'group-focus-within:text-[#ef4444]'
                }`}
              />
              <input
                type="text"
                placeholder="Search by name, department, or track..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-6 text-sm text-white focus:outline-none transition-all font-mono ${
                  view === 'club' ? 'focus:border-[#fbbf24]/60' : 'focus:border-[#ef4444]/60'
                }`}
              />
            </div>
            <div className="hidden md:flex items-center gap-4 text-[10px] font-mono text-white/45 uppercase tracking-widest shrink-0">
              <span>TOTAL: {filteredAndSorted.length}</span>
              <span className="w-px h-4 bg-white/10" />
              <span>SORT: {view === 'club' ? 'XP DESC' : 'SCORE DESC'}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {departmentCounts.map(([dept, count]) => (
              <span
                key={dept}
                className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] font-mono text-white/60"
              >
                {dept} <span className="text-white font-bold ml-1">{count}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          STANDINGS TABLE
      ══════════════════════════════════════════════════════════════════ */}
      {!isLoading && filteredAndSorted.length === 0 ? (
        <section className="py-20 px-8">
          <div className="max-w-[1440px] mx-auto lab-panel p-16 flex flex-col items-center text-center gap-4 border-dashed border-2 border-white/10">
            <span className="material-symbols-outlined text-5xl text-white/15">radar</span>
            <h3 className="text-xl font-black uppercase tracking-widest text-white/45">
              No records found
            </h3>
            <p className="text-sm text-on-surface-variant max-w-md mx-auto leading-relaxed">
              No club members matched your search yet. Keep building to climb the board.
            </p>
          </div>
        </section>
      ) : (
        !isLoading && (
          <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
            <div className="flex items-center gap-4 mb-6">
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30">
                Full Standings
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="bg-[#0A0A0A] border border-white/10 rounded-[2rem] overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/[0.02] border-b border-white/5">
                      {[
                        'Rank',
                        'Member',
                        'Semester',
                        'Department',
                        view === 'club' ? 'Club XP' : 'LeetCode Solved',
                        'Status',
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-6 md:px-8 py-5 font-mono text-[10px] uppercase tracking-[0.3em] text-white/40"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredAndSorted.map((e) => {
                      const badge = BADGE_STYLE[e.badge] ?? BADGE_STYLE.Member
                      return (
                        <motion.tr
                          key={e.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="hover:bg-white/[0.03] transition-colors group cursor-pointer"
                          onClick={() => setSelectedStudent(e)}
                        >
                          <td className="px-6 md:px-8 py-5">
                            <span
                              className={`text-xl font-black ${
                                e.dynamicPos <= 3
                                  ? view === 'club'
                                    ? 'text-[#fbbf24]'
                                    : 'text-[#ef4444]'
                                  : 'text-white/25'
                              }`}
                            >
                              #{e.dynamicPos}
                            </span>
                          </td>
                          <td className="px-6 md:px-8 py-5">
                            <div className="flex items-center gap-4">
                              {e.avatar ? (
                                <img
                                  src={e.avatar}
                                  alt={e.name}
                                  className={`w-10 h-10 rounded-full object-cover border ${
                                    e.dynamicPos <= 3
                                      ? view === 'club'
                                        ? 'border-[#fbbf24]/70'
                                        : 'border-[#ef4444]/70'
                                      : 'border-white/20'
                                  }`}
                                />
                              ) : (
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs border ${
                                    e.dynamicPos <= 3
                                      ? view === 'club'
                                        ? 'border-[#fbbf24]/50 bg-[#fbbf24]/10 text-[#fbbf24]'
                                        : 'border-[#ef4444]/50 bg-[#ef4444]/10 text-[#ef4444]'
                                      : 'border-white/10 text-white/45'
                                  }`}
                                >
                                  {e.name
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')
                                    .slice(0, 2)}
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-white group-hover:text-[#fbbf24] transition-colors">
                                    {e.name}
                                  </span>
                                  {safeExternalUrl(e.githubUrl) && (
                                    <a
                                      href={safeExternalUrl(e.githubUrl)}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(ev) => ev.stopPropagation()}
                                      className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-white/15 bg-white/5 text-white/70 hover:text-white hover:border-white/40 transition-colors"
                                      title="GitHub"
                                    >
                                      GH
                                    </a>
                                  )}
                                  {safeExternalUrl(e.linkedinUrl) && (
                                    <a
                                      href={safeExternalUrl(e.linkedinUrl)}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(ev) => ev.stopPropagation()}
                                      className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-[#0a66c2]/40 bg-[#0a66c2]/15 text-sky-300 hover:bg-[#0a66c2] hover:text-white transition-colors"
                                      title="LinkedIn"
                                    >
                                      IN
                                    </a>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-white/40">
                                  {e.track}
                                </div>
                                {e.leetcodeProfile && view === 'leetcode' && (
                                  <div className="text-[9px] font-mono text-orange-400/80">
                                    @{e.leetcodeProfile}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 md:px-8 py-5">
                            <span className="text-[10px] font-mono text-white/60 uppercase tracking-widest">
                              {e.semester ? `SEM_${e.semester}` : e.year || '—'}
                            </span>
                          </td>
                          <td className="px-6 md:px-8 py-5 text-sm text-white/45">
                            {e.department || '—'}
                          </td>
                          <td className="px-6 md:px-8 py-5">
                            <div className="flex flex-col">
                              <span
                                className={`text-lg font-black ${
                                  view === 'club' ? 'text-[#fbbf24]' : 'text-[#ef4444]'
                                }`}
                              >
                                {view === 'club'
                                  ? e.xp.toLocaleString()
                                  : `${e.leetcodeSolved} (${e.leetcodeRating || 0})`}
                              </span>
                              <span className="text-[9px] font-mono text-white/30 uppercase">
                                {view === 'club' ? 'XP EARNED' : 'SOLVED (RATING)'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 md:px-8 py-5">
                            {view === 'club' ? (
                              <span
                                className={`text-[9px] font-mono font-black px-3 py-1 uppercase border rounded-full ${badge.text} ${badge.border} ${badge.bg}`}
                              >
                                {e.badge}
                              </span>
                            ) : (
                              <a
                                href={`https://leetcode.com/${e.leetcodeProfile}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(ev) => ev.stopPropagation()}
                                className="flex items-center gap-1.5 text-[10px] font-mono text-orange-400 hover:underline"
                              >
                                <span>PROFILE</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </td>
                        </motion.tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )
      )}

      {/* ══════════════════════════════════════════════════════════════════
          PROFILE MODAL (Opened when clicking ANY 1st/2nd/3rd winner OR row)
      ══════════════════════════════════════════════════════════════════ */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setSelectedStudent(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-[#0b0f17] border border-[#fbbf24]/35 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90dvh] overflow-y-auto relative shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedStudent(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-white/60 hover:text-white hover:border-[#ef4444] transition-colors"
              aria-label="Close profile"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center mb-6">
              {selectedStudent.avatar ? (
                <img
                  src={selectedStudent.avatar}
                  alt={selectedStudent.name}
                  className={`w-24 h-24 rounded-full object-cover border-2 mb-4 ${
                    view === 'club' ? 'border-[#fbbf24]/70' : 'border-[#ef4444]/70'
                  }`}
                />
              ) : (
                <div
                  className={`w-24 h-24 rounded-full flex items-center justify-center font-black text-3xl border-2 mb-4 ${
                    view === 'club'
                      ? 'border-[#fbbf24]/60 bg-[#fbbf24]/10 text-[#fbbf24]'
                      : 'border-[#ef4444]/60 bg-[#ef4444]/10 text-[#ef4444]'
                  }`}
                >
                  {selectedStudent.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
              )}
              <h2 className="text-2xl font-black text-white text-center font-['Montserrat']">
                {selectedStudent.name}
              </h2>
              <p className="text-xs font-mono text-white/50 uppercase mt-1 text-center">
                {selectedStudent.department || 'CMRU'} ·{' '}
                {selectedStudent.semester
                  ? `SEM_${selectedStudent.semester}`
                  : selectedStudent.year || 'Member'}{' '}
                · {selectedStudent.track || 'Builder'}
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-mono text-white/45 uppercase">USN</span>
                <span className="text-sm font-bold text-white">{selectedStudent.usn || '—'}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-mono text-white/45 uppercase">Track</span>
                <span className="text-sm font-bold text-white">{selectedStudent.track || '—'}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-mono text-white/45 uppercase">Club XP</span>
                <span className="text-sm font-black text-[#fbbf24]">
                  {selectedStudent.xp.toLocaleString()} XP
                </span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
                <span className="text-xs font-mono text-white/45 uppercase">Leaderboard Rank</span>
                <span className="text-sm font-bold text-[#ef4444]">
                  #{selectedStudent.position || selectedStudent.rank || 1}
                </span>
              </div>
              {selectedStudent.leetcodeSolved != null && selectedStudent.leetcodeSolved > 0 && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">LeetCode</span>
                  <span className="text-sm font-bold text-orange-400">
                    {selectedStudent.leetcodeSolved} Solved · Rating {selectedStudent.leetcodeRating || 0}
                  </span>
                </div>
              )}
              {safeExternalUrl(selectedStudent.githubUrl) && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">GitHub</span>
                  <a
                    href={safeExternalUrl(selectedStudent.githubUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
              {safeExternalUrl(selectedStudent.linkedinUrl) && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">LinkedIn</span>
                  <a
                    href={safeExternalUrl(selectedStudent.linkedinUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-[#38bdf8] hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
              {selectedStudent.leetcodeProfile && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">LeetCode Profile</span>
                  <a
                    href={`https://leetcode.com/${selectedStudent.leetcodeProfile}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-orange-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>@{selectedStudent.leetcodeProfile}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </PublicLayout>
  )
}

export default LeaderboardPage
