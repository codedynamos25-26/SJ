import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { compressImage, formatDriveImageUrl, safeExternalUrl } from '../lib/imageUtils'
import { useAuth } from '../context/AuthContext'
import AnimatedProfileBadge from '../components/ui/AnimatedProfileBadge'
import LeetCodeSettings from '../components/ui/LeetCodeSettings'


interface DashboardData {
  user: {
    id: string; name: string; email: string; xp: number; rank: number
    usn: string; department: string; year: string; semester?: string; avatar?: string; githubUrl: string; linkedinUrl?: string; leetcodeProfile?: string; leetcodeSolved?: number; track: string
  }
  enrolledEvents: Array<{ id: string; type: string; date: string; title: string; status: string; accent: string }>
  activeChallenges: Array<{ id: string; title: string; difficulty: string; xp: number; verified: boolean }>
  activity: Array<{ time: string; text: string; accent: string }>
}

const fetchDashboard = () => api.get<DashboardData>('/dashboard').then((r) => r.data)

const deriveNameFromEmail = (email?: string, fallback?: string): string => {
  const prefix = (email || '').split('@')[0]?.trim()
  if (!prefix) return fallback || 'Member'
  return prefix
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const deriveBatchFromUsn = (usn?: string): string | null => {
  const match = (usn || '').trim().match(/^(\d{2})/)
  return match ? `20${match[1]}` : null
}

const DashboardPage = () => {
  const { logout, user: authUser, updateUser } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [editingField, setEditingField] = useState<'year' | 'semester' | 'track' | 'usn' | 'department' | 'githubUrl' | 'linkedinUrl' | null>(null)
  const [draftValue, setDraftValue] = useState('')
  const [avatarUrlInput, setAvatarUrlInput] = useState('')
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false)
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false)
  const [avatarLoadError, setAvatarLoadError] = useState(false)
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const avatarFileRef = useRef<HTMLInputElement>(null)

  const notify = (type: 'success' | 'error', text: string) => {
    setProfileNotice({ type, text })
    setTimeout(() => {
      setProfileNotice((prev) => (prev?.text === text ? null : prev))
    }, type === 'error' ? 6000 : 3200)
  }

  const updateProfile = useMutation({
    mutationFn: (updates: Partial<DashboardData['user']>) => api.put<DashboardData['user']>('/user/profile', updates),
    onMutate: async (updates) => {
      setProfileNotice(null)
      if ('avatar' in updates) setAvatarLoadError(false)
      await queryClient.cancelQueries({ queryKey: ['dashboard'] })
      const previous = queryClient.getQueryData<DashboardData>(['dashboard'])
      queryClient.setQueryData<DashboardData>(['dashboard'], (old) => {
        if (!old) return old
        return { ...old, user: { ...old.user, ...updates } }
      })
      return { previous }
    },
    onError: (err: unknown, _updates, context) => {
      if (context?.previous) queryClient.setQueryData(['dashboard'], context.previous)
      const apiErr = err as { code?: string; message?: string; response?: { data?: { error?: string } } }
      const detail =
        apiErr?.response?.data?.error ||
        (apiErr?.code === 'ECONNABORTED' ? 'Upload timed out waiting for server. Please try again.' : apiErr?.message) ||
        'Could not save profile changes. Please try again.'
      notify('error', detail)
    },
    onSuccess: (res) => {
      const serverUser = res?.data
      if (serverUser) {
        setAvatarLoadError(false)
        updateUser(serverUser)
        queryClient.setQueryData<DashboardData>(['dashboard'], (old) => {
          if (!old) return old
          return { ...old, user: { ...old.user, ...serverUser } }
        })
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      notify('success', 'Profile updated')
    },
  })

  const startEdit = (field: 'year' | 'semester' | 'track' | 'usn' | 'department' | 'githubUrl' | 'linkedinUrl', current?: string) => {
    setProfileNotice(null)
    setEditingField(field)
    setDraftValue(current ?? '')
  }

  const cancelEdit = () => {
    setEditingField(null)
    setDraftValue('')
  }

  const saveEdit = () => {
    if (!editingField || updateProfile.isPending) return
    const nextValue = draftValue.trim()
    if (!nextValue) {
      notify('error', `${editingField.toUpperCase()} cannot be empty`)
      return
    }
    if (editingField === 'usn') {
      const autoBatch = deriveBatchFromUsn(nextValue)
      updateProfile.mutate(
        autoBatch ? { usn: nextValue, year: autoBatch } : { usn: nextValue },
        { onSuccess: () => cancelEdit() },
      )
      return
    }
    updateProfile.mutate({ [editingField]: nextValue }, { onSuccess: () => cancelEdit() })
  }

  const saveOptionalEdit = () => {
    if (!editingField || updateProfile.isPending) return
    updateProfile.mutate({ [editingField]: draftValue.trim() }, { onSuccess: () => cancelEdit() })
  }

  const handleKeyAction = (e: React.KeyboardEvent<HTMLInputElement>, optional = false) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (optional) saveOptionalEdit()
      else saveEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancelEdit()
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || isProcessingPhoto || updateProfile.isPending) return
    setIsProcessingPhoto(true)
    setProfileNotice(null)
    try {
      const compressed = await compressImage(file, 480, 480, 0.82)
      await updateProfile.mutateAsync({ avatar: compressed })
    } catch (err: unknown) {
      // Server errors are already surfaced cleanly in updateProfile.onError
      if (!(err && typeof err === 'object' && 'response' in err)) {
        console.error('Avatar compression/upload failed:', err)
        const msg = err instanceof Error ? err.message : 'Unable to process this image. Please try PNG/JPG/WebP.'
        notify('error', msg)
      }
    } finally {
      setIsProcessingPhoto(false)
    }
  }

  const { data, isLoading, isError } = useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard })

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0d141c] flex items-center justify-center">
        <span className="font-pixel text-primary text-sm animate-pulse">LOADING OPERATOR HUB...</span>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-[#0d141c] flex items-center justify-center">
        <span className="font-mono text-error text-sm">Failed to load dashboard. <button onClick={() => window.location.reload()} className="text-primary underline">Retry</button></span>
      </div>
    )
  }

  const { user, enrolledEvents, activeChallenges, activity } = data
  const displayName = deriveNameFromEmail(user.email, user.name)
  const displayInitials = displayName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen bg-[#0d141c] font-headline text-on-surface">
      {/* Top bar */}
      <header className="fixed top-0 w-full z-50 bg-[#0d141c]/80 backdrop-blur-xl border-b border-outline-variant/10 h-16 flex items-center justify-between px-4 sm:px-8 gap-2">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <Link to="/" className="text-primary font-black text-sm sm:text-lg tracking-tighter uppercase flex items-center gap-2 truncate">
            <span className="w-2 h-2 bg-primary inline-block shrink-0" />
            <span className="truncate">CODE DYNAMOS</span>
          </Link>
        </div>
        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          <Link to="/" className="text-white/60 hover:text-primary transition-colors flex items-center gap-1" title="Back to Home">
            <span className="material-symbols-outlined text-lg">home</span>
          </Link>
          <Link to="/challenges" className="hidden sm:inline text-xs font-mono uppercase tracking-widest text-on-surface-variant hover:text-white transition-colors">Challenges</Link>
          <Link to="/events" className="hidden sm:inline text-xs font-mono uppercase tracking-widest text-on-surface-variant hover:text-white transition-colors">Events</Link>
          {authUser?.role === 'admin' && (
            <Link to="/admin" className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-primary hover:text-white transition-colors">Admin</Link>
          )}
          <button onClick={handleLogout} className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-on-surface-variant hover:text-error transition-colors">
            Logout
          </button>
          <AnimatedProfileBadge
            name={displayName}
            initials={displayInitials}
            avatar={user.avatar}
            className="cursor-pointer"
          />
        </div>
      </header>

      <main className="pt-24 sm:pt-28 pb-12 px-4 sm:px-6 md:px-8 max-w-[1400px] mx-auto">
        {/* ALL-IN-ONE TOP PROFILE HUB: Photo + Email Display Name + Student Profile Validation + LeetCode */}
        <section className="bg-surface-container rounded-2xl p-6 sm:p-8 mb-8 border border-outline-variant/20 space-y-7 shadow-xl">
          {/* Row 1: Profile Photo + Email-Derived Display Name + Photo Upload Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-outline-variant/15">
            <div className="flex items-center gap-5 sm:gap-6">
              <div className="relative group shrink-0">
                {user.avatar && !avatarLoadError ? (
                  <img
                    src={user.avatar}
                    alt={displayName}
                    onError={() => setAvatarLoadError(true)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-primary shadow-[0_0_24px_rgba(211,239,87,0.28)] logo-color"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-primary/15 border-2 border-primary/50 flex items-center justify-center font-black text-2xl sm:text-3xl text-primary">
                    {displayInitials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  disabled={isProcessingPhoto || updateProfile.isPending}
                  title="Upload Profile Photo"
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg hover:scale-110 transition-transform disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-base">photo_camera</span>
                </button>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>

              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-[0.36em] text-on-surface-variant mb-1.5">
                  OPERATOR PROFILE
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-primary truncate">
                  {displayName}
                </h1>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  disabled={isProcessingPhoto || updateProfile.isPending}
                  className="px-4 py-2 bg-primary text-on-primary text-[11px] font-mono font-black uppercase tracking-wider rounded-lg hover:brightness-110 transition-all disabled:opacity-50"
                >
                  {isProcessingPhoto ? 'Preparing Photo...' : 'Upload Photo'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPhotoUrlInput((v) => !v)}
                  className="px-4 py-2 border border-white/15 text-on-surface-variant hover:text-white hover:border-primary/50 text-[11px] font-mono uppercase tracking-wider rounded-lg transition-all"
                >
                  {showPhotoUrlInput ? 'Hide URL' : 'Paste Image URL'}
                </button>
                {user.avatar && (
                  <button
                    type="button"
                    onClick={() => updateProfile.mutate({ avatar: '' })}
                    disabled={updateProfile.isPending}
                    className="px-3.5 py-2 border border-error/40 text-error text-[11px] font-mono uppercase rounded-lg hover:bg-error hover:text-white transition-all"
                  >
                    Remove
                  </button>
                )}
              </div>

              {showPhotoUrlInput && (
                <div className="flex gap-2 w-full sm:w-80 mt-1">
                  <input
                    type="text"
                    value={avatarUrlInput}
                    onChange={(e) => setAvatarUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        const formatted = formatDriveImageUrl(avatarUrlInput)
                        if (!formatted) return
                        updateProfile.mutate(
                          { avatar: formatted },
                          {
                            onSuccess: () => {
                              setAvatarUrlInput('')
                              setShowPhotoUrlInput(false)
                            },
                          },
                        )
                      }
                    }}
                    placeholder="Paste image or Google Drive link..."
                    className="flex-1 bg-surface-container-high border border-outline-variant/30 focus:border-primary rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={updateProfile.isPending}
                    onClick={() => {
                      const formatted = formatDriveImageUrl(avatarUrlInput)
                      if (!formatted) return
                      updateProfile.mutate(
                        { avatar: formatted },
                        {
                          onSuccess: () => {
                            setAvatarUrlInput('')
                            setShowPhotoUrlInput(false)
                          },
                        },
                      )
                    }}
                    className="px-3.5 py-2 border border-primary/40 text-primary hover:bg-primary hover:text-on-primary text-[11px] font-mono font-black uppercase rounded-lg transition-all"
                  >
                    Save URL
                  </button>
                </div>
              )}

              {(isProcessingPhoto || updateProfile.isPending) && (
                <span className="text-[11px] font-mono uppercase tracking-widest text-amber-300 animate-pulse">
                  {isProcessingPhoto && !updateProfile.isPending ? 'Optimizing image...' : 'Saving changes...'}
                </span>
              )}
              {profileNotice && !isProcessingPhoto && !updateProfile.isPending && (
                <div
                  className={`text-[11px] font-mono uppercase tracking-widest px-3.5 py-1.5 rounded-lg border ${
                    profileNotice.type === 'error'
                      ? 'text-error bg-error/10 border-error/35'
                      : 'text-primary bg-primary/10 border-primary/35'
                  }`}
                >
                  {profileNotice.text}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: USN, Dept, Track, Batch, Sem, Email, Best Rank, GitHub, LinkedIn */}
          <div>
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-5 mb-5">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest text-on-surface-variant mb-1.5">
                  USN
                </div>
                {editingField === 'usn' ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleKeyAction(e)}
                      placeholder="24BBTCS106"
                      className="font-headline font-black text-xl bg-black/30 px-3 py-1 rounded border border-primary/50 focus:outline-none uppercase placeholder:text-on-surface-variant/30 text-white"
                    />
                    <button type="button" onClick={saveEdit} className="text-primary p-1">
                      <span className="material-symbols-outlined text-lg">check</span>
                    </button>
                    <button type="button" onClick={cancelEdit} className="text-error p-1">
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-headline font-black text-lg sm:text-xl flex items-center text-white">
                    {user.usn || 'Enter USN (e.g. 24BBTCS106)'}
                    <button type="button" onClick={() => startEdit('usn', user.usn)} className="ml-2 p-1 rounded-full text-primary hover:text-white transition-colors" title="Edit USN">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                {editingField === 'department' ? (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center gap-2">
                    <span>Dept:</span>
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleKeyAction(e)}
                      placeholder="CSE"
                      className="w-24 bg-black/30 px-2.5 py-1 rounded border border-primary/50 focus:outline-none uppercase text-[#74facb]"
                    />
                    <button type="button" onClick={saveEdit} className="text-primary">
                      <span className="material-symbols-outlined text-base">check</span>
                    </button>
                    <button type="button" onClick={cancelEdit} className="text-error">
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center">
                    Dept: <span className="text-[#74facb] font-bold ml-1.5">{user.department || 'N/A'}</span>
                    <button type="button" onClick={() => startEdit('department', user.department)} className="ml-1.5 p-1 rounded-full text-primary hover:text-white">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                  </div>
                )}

                {editingField === 'track' ? (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center gap-2">
                    <span>Track:</span>
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value.toUpperCase())}
                      onKeyDown={(e) => handleKeyAction(e)}
                      placeholder="FULLSTACK"
                      className="w-28 bg-black/30 px-2.5 py-1 rounded border border-primary/50 focus:outline-none uppercase text-[#ffb4ab]"
                    />
                    <button type="button" onClick={saveEdit} className="text-primary">
                      <span className="material-symbols-outlined text-base">check</span>
                    </button>
                    <button type="button" onClick={cancelEdit} className="text-error">
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center">
                    Track: <span className="text-[#ffb4ab] font-bold ml-1.5">{user.track || 'N/A'}</span>
                    <button type="button" onClick={() => startEdit('track', user.track)} className="ml-1.5 p-1 rounded-full text-primary hover:text-white">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                  </div>
                )}

                {editingField === 'year' ? (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center gap-2">
                    <span>Batch:</span>
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => handleKeyAction(e)}
                      placeholder="2024"
                      className="w-20 bg-black/30 px-2.5 py-1 rounded border border-primary/50 focus:outline-none text-white"
                    />
                    <button type="button" onClick={saveEdit} className="text-primary">
                      <span className="material-symbols-outlined text-base">check</span>
                    </button>
                    <button type="button" onClick={cancelEdit} className="text-error">
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center">
                    Batch:{' '}
                    <span className="text-white ml-1.5">
                      {(user.year && user.year !== 'N/A' ? user.year : deriveBatchFromUsn(user.usn)) || 'N/A'}
                    </span>
                    <button type="button" onClick={() => startEdit('year', (user.year && user.year !== 'N/A' ? user.year : deriveBatchFromUsn(user.usn)) || '')} className="ml-1.5 p-1 rounded-full text-primary hover:text-white">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                  </div>
                )}

                {editingField === 'semester' ? (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center gap-2">
                    <span>Sem:</span>
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => handleKeyAction(e)}
                      placeholder="5"
                      className="w-16 bg-black/30 px-2.5 py-1 rounded border border-primary/50 focus:outline-none text-white"
                    />
                    <button type="button" onClick={saveEdit} className="text-primary">
                      <span className="material-symbols-outlined text-base">check</span>
                    </button>
                    <button type="button" onClick={cancelEdit} className="text-error">
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="font-mono text-sm text-on-surface-variant flex items-center">
                    Sem: <span className="text-white ml-1.5">{user.semester || 'N/A'}</span>
                    <button type="button" onClick={() => startEdit('semester', user.semester)} className="ml-1.5 p-1 rounded-full text-primary hover:text-white">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-4 text-[11px] font-mono text-on-surface-variant pt-4 border-t border-outline-variant/10">
              <div className="flex flex-wrap items-center gap-4">
                <span>EMAIL: <span className="text-white font-bold">{user.email}</span></span>
                <span className="hidden md:inline w-px h-3.5 bg-white/15" />
                <span>BEST RANK ACHIEVED: <span className="text-[#dbb8ff] font-bold">#{user.rank || 1} (2026)</span></span>
              </div>

              {/* Unified Identical UI for Both GitHub and LinkedIn (no 'Optional' label; becomes clickable link immediately once saved) */}
              <div className="flex flex-wrap items-center gap-5">
                {editingField === 'githubUrl' ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => handleKeyAction(e, true)}
                      placeholder="https://github.com/username"
                      className="w-52 bg-black/30 px-2.5 py-1.5 rounded border border-primary/50 focus:outline-none text-white text-xs"
                    />
                    <button type="button" onClick={saveOptionalEdit} className="text-primary"><span className="material-symbols-outlined text-base">check</span></button>
                    <button type="button" onClick={cancelEdit} className="text-error"><span className="material-symbols-outlined text-base">close</span></button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {safeExternalUrl(user.githubUrl) ? (
                      <a href={safeExternalUrl(user.githubUrl)} target="_blank" rel="noreferrer" className="text-primary hover:underline font-bold uppercase tracking-wider">GitHub</a>
                    ) : (
                      <span className="text-white/55 font-bold uppercase tracking-wider">GitHub</span>
                    )}
                    <button type="button" onClick={() => startEdit('githubUrl', user.githubUrl)} className="text-primary hover:text-white" title="Set GitHub URL">
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                  </div>
                )}

                {editingField === 'linkedinUrl' ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => handleKeyAction(e, true)}
                      placeholder="https://linkedin.com/in/username"
                      className="w-52 bg-black/30 px-2.5 py-1.5 rounded border border-primary/50 focus:outline-none text-white text-xs"
                    />
                    <button type="button" onClick={saveOptionalEdit} className="text-primary"><span className="material-symbols-outlined text-base">check</span></button>
                    <button type="button" onClick={cancelEdit} className="text-error"><span className="material-symbols-outlined text-base">close</span></button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {safeExternalUrl(user.linkedinUrl) ? (
                      <a href={safeExternalUrl(user.linkedinUrl)} target="_blank" rel="noreferrer" className="text-primary hover:underline font-bold uppercase tracking-wider">LinkedIn</a>
                    ) : (
                      <span className="text-white/55 font-bold uppercase tracking-wider">LinkedIn</span>
                    )}
                    <button type="button" onClick={() => startEdit('linkedinUrl', user.linkedinUrl)} className="text-primary hover:text-white" title="Set LinkedIn URL">
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: LeetCode Integration inside the Unified Top Section */}
          <div className="pt-2">
            <LeetCodeSettings compact />
          </div>
        </section>

        {/* Stats Summary Row (all editing lives inside the top hub) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Total XP', value: user.xp.toLocaleString(), icon: 'bolt', accent: '#d3ef57' },
            { label: 'Global Rank', value: `#${user.rank}`, icon: 'emoji_events', accent: '#dbb8ff' },
            { label: 'Department', value: user.department || 'N/A', icon: 'school', accent: '#74facb' },
            { label: 'Track', value: user.track, icon: 'route', accent: '#ffb4ab' },
          ].map((s, i) => (
            <div key={i} className="bg-surface-container-low p-5 border-l-4 flex flex-col gap-3 relative" style={{ borderLeftColor: s.accent }}>
              <span className="material-symbols-outlined text-xl" style={{ color: s.accent }}>{s.icon}</span>
              <div className="text-xl sm:text-2xl md:text-3xl font-black truncate" style={{ color: s.accent }}>{s.value}</div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-on-surface-variant">{s.label}</div>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Challenges */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-surface-container rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-outline-variant/10 flex justify-between items-center">
                <h2 className="font-mono font-black uppercase tracking-tighter">Active Challenges</h2>
                <Link to="/challenges" className="text-[10px] font-mono text-primary uppercase tracking-widest">View All →</Link>
              </div>
              {activeChallenges.length === 0 ? (
                <div className="px-6 py-8 text-center text-on-surface-variant font-mono text-xs">
                  No active challenges. <Link to="/challenges" className="text-primary underline">Browse challenges →</Link>
                </div>
              ) : (
                activeChallenges.map((c) => (
                  <Link key={c.id} to={`/challenges/${c.id}`} className="px-6 py-5 border-b border-outline-variant/10 last:border-none hover:bg-surface-bright/20 transition-colors group block">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-headline font-bold group-hover:text-primary transition-colors">{c.title}</h3>
                        <span className="text-[9px] font-mono uppercase text-on-surface-variant">{c.difficulty}</span>
                      </div>
                      <span className="font-mono text-xs text-primary font-bold">+{c.xp} XP</span>
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-on-surface-variant mb-2">
                      <span>Status</span>
                      <span className={c.verified ? "text-primary" : "text-tertiary-fixed"}>
                        {c.verified ? "VERIFIED" : "SUBMITTED"}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>

            {/* Enrolled Events */}
            <div className="bg-surface-container rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-outline-variant/10 flex justify-between items-center">
                <h2 className="font-mono font-black uppercase tracking-tighter">Enrolled Events</h2>
                <Link to="/events" className="text-[10px] font-mono text-primary uppercase tracking-widest">Browse →</Link>
              </div>
              {enrolledEvents.length === 0 ? (
                <div className="px-6 py-8 text-center text-on-surface-variant font-mono text-xs">
                  No enrolled events. <Link to="/events" className="text-primary underline">Browse events →</Link>
                </div>
              ) : (
                enrolledEvents.map((ev) => (
                  <Link key={ev.id} to={`/events/${ev.id}`} className="px-6 py-5 border-b border-outline-variant/10 last:border-none hover:bg-surface-bright/20 transition-colors group block">
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <div className="w-14 h-14 bg-surface-container-high flex flex-col items-center justify-center border transition-colors group-hover:border-primary/50" style={{ borderColor: `${ev.accent}30` }}>
                        <span className="font-pixel text-[8px] uppercase" style={{ color: ev.accent }}>{ev.date.split(' ')[0]}</span>
                        <span className="font-pixel text-lg font-bold" style={{ color: ev.accent }}>{ev.date.split(' ')[1]}</span>
                      </div>
                      <div className="flex-1">
                        <div className="text-[9px] font-mono uppercase tracking-widest mb-1" style={{ color: ev.accent }}>{ev.type}</div>
                        <h3 className="font-headline font-bold text-sm group-hover:text-primary transition-colors">{ev.title}</h3>
                      </div>
                      <span className="text-[9px] font-mono px-2 py-0.5 border" style={{ color: ev.accent, borderColor: `${ev.accent}40` }}>
                        {ev.status}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/10">
            <h2 className="font-mono font-black uppercase tracking-tighter mb-8 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-lg">pulse_alert</span>
              Recent Activity
            </h2>
            <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-0 before:w-0.5 before:bg-outline-variant/20">
              {activity.map((a, i) => (
                <div key={i} className="relative pl-8">
                  <div className="absolute left-0 top-1 w-6 h-6 bg-surface-container flex items-center justify-center border" style={{ borderColor: `${a.accent}60` }}>
                    <div className="w-2 h-2" style={{ background: a.accent }} />
                  </div>
                  <span className="text-[9px] font-mono font-black uppercase tracking-widest" style={{ color: a.accent }}>{a.time}</span>
                  <p className="text-xs font-body text-on-surface mt-1 leading-relaxed">{a.text}</p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="mt-10 space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-widest text-on-surface-variant mb-4">Quick Actions</div>
              <Link to="/challenges" className="flex items-center gap-3 p-3 bg-surface-container hover:bg-surface-bright/30 border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <span className="material-symbols-outlined text-primary text-lg">terminal</span>
                <span className="text-xs font-mono uppercase tracking-wider group-hover:text-primary transition-colors">Browse Challenges</span>
              </Link>
              <Link to="/events" className="flex items-center gap-3 p-3 bg-surface-container hover:bg-surface-bright/30 border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <span className="material-symbols-outlined text-secondary text-lg">event</span>
                <span className="text-xs font-mono uppercase tracking-wider group-hover:text-primary transition-colors">Upcoming Events</span>
              </Link>
              <Link to="/leaderboard" className="flex items-center gap-3 p-3 bg-surface-container hover:bg-surface-bright/30 border border-outline-variant/10 hover:border-primary/30 transition-all group">
                <span className="material-symbols-outlined text-tertiary-fixed text-lg">emoji_events</span>
                <span className="text-xs font-mono uppercase tracking-wider group-hover:text-primary transition-colors">View Leaderboard</span>
              </Link>
            </div>
          </div>
        </div>

      </main>
    </div>
  )
}

export default DashboardPage
