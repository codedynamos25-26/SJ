import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'

interface LeetCodeStats {
  username: string
  totalSolved: number
  easyCount: number
  mediumCount: number
  hardCount: number
  ranking: number
  contestRating: number
}

const getStatsCacheKey = (username: string) => `cd_leetcode_stats:${username.toLowerCase()}`

const readCachedStats = (username?: string): LeetCodeStats | undefined => {
  if (!username) return undefined
  try {
    const raw = localStorage.getItem(getStatsCacheKey(username))
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as LeetCodeStats
    if (parsed && typeof parsed.totalSolved === 'number' && typeof parsed.easyCount === 'number') {
      return parsed
    }
  } catch {
    // ignore storage read/parse error
  }
  return undefined
}

const writeCachedStats = (data: LeetCodeStats) => {
  if (!data?.username) return
  try {
    localStorage.setItem(getStatsCacheKey(data.username), JSON.stringify(data))
  } catch {
    // ignore quota error
  }
}

// Real LeetCode SVG icon
const LeetCodeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
  </svg>
)

const LeetCodeSettings = ({ compact = false }: { compact?: boolean }) => {
  const { user, updateUser } = useAuth()
  const queryClient = useQueryClient()

  const savedProfile = user?.leetcodeProfile?.trim() || ''
  const isConnected = !!savedProfile
  const [editing, setEditing] = useState(false)
  const [leetcodeUsername, setLeetcodeUsername] = useState(savedProfile)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    if (!editing) {
      setLeetcodeUsername(savedProfile)
    }
  }, [savedProfile, editing])

  // Auto-load full Easy/Medium/Hard breakdown whenever a LeetCode profile is connected,
  // seeded from localStorage so counts are visible immediately on revisit with zero flicker.
  const { data: queriedStats, isFetching: fetchingBreakdown } = useQuery<LeetCodeStats>({
    queryKey: ['leetcode-stats', savedProfile.toLowerCase()],
    queryFn: async () => {
      const res = await api.post<LeetCodeStats>('/user/leetcode', { username: savedProfile })
      writeCachedStats(res.data)
      return res.data
    },
    enabled: isConnected,
    initialData: () => readCachedStats(savedProfile),
    staleTime: 1000 * 60 * 15,
    retry: 1,
  })

  const stats = queriedStats ?? readCachedStats(savedProfile) ?? null

  const handleConnect = async () => {
    if (!leetcodeUsername.trim()) {
      setError('Please enter a LeetCode username or profile link')
      return
    }
    setLoading(true)
    setError('')
    setSavedMsg('')
    try {
      const response = await api.post<LeetCodeStats>('/user/leetcode', { username: leetcodeUsername.trim() })
      const nextStats = response.data
      if (nextStats) {
        writeCachedStats(nextStats)
        queryClient.setQueryData(['leetcode-stats', nextStats.username.toLowerCase()], nextStats)
      }
      const profileRes = await api.put('/user/profile', {
        leetcodeProfile: nextStats?.username || leetcodeUsername.trim(),
      })
      updateUser(profileRes.data)
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setEditing(false)
      setSavedMsg('LeetCode synced!')
      setTimeout(() => setSavedMsg(''), 2500)
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } } }
      setError(apiErr.response?.data?.error || 'Failed to fetch LeetCode profile')
    } finally {
      setLoading(false)
    }
  }

  const connected = isConnected && !editing

  return (
    <div className={compact ? '' : 'space-y-6'}>
      <div className={compact ? 'bg-black/25 border border-white/10 rounded-xl p-4 sm:p-5' : 'bg-white/3 backdrop-blur-md border border-white/10 rounded-xl p-6'}>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-[#FFA116] to-orange-600 rounded-lg flex items-center justify-center text-white shrink-0">
              <LeetCodeIcon />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg text-white leading-none">LeetCode Integration</h3>
              {connected ? (
                <p className="text-[10px] font-mono text-tertiary-fixed uppercase mt-1">
                  ✓ Connected · {user?.leetcodeProfile}
                </p>
              ) : (
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  Connect your LeetCode profile to display your achievements and track your progress.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {savedMsg && (
              <span className="text-[10px] font-mono uppercase text-primary">{savedMsg}</span>
            )}
            {connected && (
              <button
                type="button"
                onClick={() => { setLeetcodeUsername(user?.leetcodeProfile || ''); setEditing(true); setError('') }}
                className="px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-widest border border-white/20 rounded-lg text-on-surface-variant hover:border-primary hover:text-primary transition-all"
              >
                Change
              </button>
            )}
          </div>
        </div>

        {/* Input row — only show when not connected OR editing */}
        {(!connected) && (
          <div className="flex gap-2.5 flex-col sm:flex-row sm:items-end mt-3">
            <div className="flex-1">
              <label className="block text-[10px] font-mono uppercase tracking-wider text-on-surface-variant mb-1.5">
                LeetCode Username or Profile Link
              </label>
              <input
                type="text"
                value={leetcodeUsername}
                onChange={(e) => setLeetcodeUsername(e.target.value)}
                placeholder="e.g. username or https://leetcode.com/u/username/"
                className="w-full px-3.5 py-2 bg-black/40 border border-white/15 rounded-lg text-white focus:border-[#FFA116] outline-none transition-all text-xs sm:text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
              />
            </div>
            <div className="flex gap-2">
              {editing && (
                <button
                  type="button"
                  onClick={() => { setEditing(false); setLeetcodeUsername(user?.leetcodeProfile || ''); setError('') }}
                  className="px-3.5 py-2 text-[11px] font-mono uppercase border border-white/20 rounded-lg text-on-surface-variant hover:text-white transition-all"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleConnect}
                disabled={loading}
                className="px-5 py-2 bg-gradient-to-r from-[#FFA116] to-orange-600 text-white font-black text-xs uppercase tracking-wider rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {loading ? 'Connecting...' : editing ? 'Update' : 'Connect'}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 p-2.5 bg-error/10 border border-error/30 rounded-lg text-error text-xs">{error}</div>
        )}

        {/* Stats grid — always shows Solved + Easy / Medium / Hard whenever connected */}
        {(stats || isConnected) && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-on-surface-variant mb-2.5">
              <span>{stats ? 'Live Stats' : 'Synced Stats'}</span>
              {fetchingBreakdown && <span className="text-[#FFA116] animate-pulse">Refreshing...</span>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-2.5 bg-black/40 border border-[#FFA116]/20 rounded-lg">
                <div className="text-xl font-black text-[#FFA116]">
                  {stats ? stats.totalSolved : user?.leetcodeSolved ?? '—'}
                </div>
                <div className="text-[10px] font-mono uppercase text-on-surface-variant">Solved</div>
              </div>
              <div className="p-2.5 bg-black/40 border border-tertiary-fixed/20 rounded-lg">
                <div className="text-xl font-black text-tertiary-fixed">
                  {stats ? stats.easyCount : fetchingBreakdown ? '...' : '—'}
                </div>
                <div className="text-[10px] font-mono uppercase text-on-surface-variant">Easy</div>
              </div>
              <div className="p-2.5 bg-black/40 border border-yellow-500/20 rounded-lg">
                <div className="text-xl font-black text-yellow-400">
                  {stats ? stats.mediumCount : fetchingBreakdown ? '...' : '—'}
                </div>
                <div className="text-[10px] font-mono uppercase text-on-surface-variant">Medium</div>
              </div>
              <div className="p-2.5 bg-black/40 border border-red-500/20 rounded-lg">
                <div className="text-xl font-black text-red-400">
                  {stats ? stats.hardCount : fetchingBreakdown ? '...' : '—'}
                </div>
                <div className="text-[10px] font-mono uppercase text-on-surface-variant">Hard</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default LeetCodeSettings
