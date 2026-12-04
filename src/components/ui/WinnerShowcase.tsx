import { useState } from 'react'
import { ExternalLink, X } from 'lucide-react'

export interface WinnerItem {
  id: string
  name: string
  position: number
  awardXp: number
  avatar?: string | null
  githubUrl?: string | null
  linkedinUrl?: string | null
  leetcodeProfile?: string | null
  department?: string | null
  year?: string | null
  track?: string | null
  xp?: number
}

const ensureUrl = (url?: string | null) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

export default function WinnerShowcase({
  title,
  subPrefix,
  icon,
  winners,
}: {
  title: string
  subPrefix: string
  icon: string
  winners: WinnerItem[]
}) {
  const [selected, setSelected] = useState<WinnerItem | null>(null)

  if (!winners || winners.length === 0) return null

  return (
    <>
      <div className="bg-primary/5 border border-primary/20 p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <span className="material-symbols-outlined text-6xl text-primary">{icon}</span>
        </div>
        <h2 className="text-[10px] font-mono uppercase tracking-[0.4em] text-primary mb-6">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {winners.map((w) => {
            const initials = w.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
            const gh = ensureUrl(w.githubUrl)
            const li = ensureUrl(w.linkedinUrl)

            return (
              <div
                key={w.id}
                onClick={() => setSelected(w)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelected(w)}
                className="flex items-center gap-4 bg-black/45 p-4 border border-white/10 group hover:border-primary/50 transition-all cursor-pointer rounded-xl"
              >
                <div className="relative shrink-0">
                  {w.avatar ? (
                    <img
                      src={w.avatar}
                      alt={w.name}
                      className="w-14 h-14 rounded-full object-cover border border-primary/50 logo-color"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center font-black text-base text-primary">
                      {initials}
                    </div>
                  )}
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-primary text-on-primary text-[10px] font-black flex items-center justify-center shadow">
                    {w.position}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black text-white group-hover:text-primary transition-colors truncate">
                    {w.name}
                  </div>
                  <div className="text-[9px] font-mono text-on-surface-variant uppercase">
                    {subPrefix} +{w.awardXp} XP
                  </div>
                  {(gh || li) && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {gh && (
                        <a
                          href={gh}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-white/15 bg-white/5 text-white/75 hover:text-white hover:border-white/40 transition-colors"
                        >
                          GitHub
                        </a>
                      )}
                      {li && (
                        <a
                          href={li}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-[#0a66c2]/45 bg-[#0a66c2]/20 text-sky-300 hover:bg-[#0a66c2] hover:text-white transition-colors"
                        >
                          LinkedIn
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#0b0f17] border border-primary/40 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90dvh] overflow-y-auto relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-white/60 hover:text-white hover:border-primary transition-colors"
              aria-label="Close winner profile"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center mb-6">
              {selected.avatar ? (
                <img
                  src={selected.avatar}
                  alt={selected.name}
                  className="w-36 h-36 sm:w-40 sm:h-40 rounded-full object-cover border border-primary/50 mb-4 logo-color"
                />
              ) : (
                <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full flex items-center justify-center font-black text-4xl border border-primary/50 bg-primary/10 text-primary mb-4">
                  {selected.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-primary font-mono text-[10px] font-black uppercase mb-2">
                Rank #{selected.position} · +{selected.awardXp} XP
              </span>
              <h3 className="text-2xl font-black text-white text-center">{selected.name}</h3>
              <p className="text-xs font-mono text-white/50 uppercase mt-1 text-center">
                {selected.department || 'CMRU'} · {selected.year || 'Member'} · {selected.track || 'Builder'}
              </p>
            </div>

            <div className="space-y-3">
              {typeof selected.xp === 'number' && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">Total XP</span>
                  <span className="text-sm font-black text-primary">{selected.xp.toLocaleString()} XP</span>
                </div>
              )}
              {selected.githubUrl && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">GitHub</span>
                  <a
                    href={ensureUrl(selected.githubUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
              {selected.linkedinUrl && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">LinkedIn</span>
                  <a
                    href={ensureUrl(selected.linkedinUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-[#38bdf8] hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
              {selected.leetcodeProfile && (
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <span className="text-xs font-mono text-white/45 uppercase">LeetCode</span>
                  <a
                    href={`https://leetcode.com/${selected.leetcodeProfile}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-orange-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>@{selected.leetcodeProfile}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
