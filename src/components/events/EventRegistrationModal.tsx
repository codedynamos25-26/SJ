import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { AuthUser } from '../../context/AuthContext'
import {
  getCategoryTheme,
  getRegistrationState,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

interface EventRegistrationModalProps {
  event: PlatformEvent | null
  user: AuthUser | null
  isPending: boolean
  onClose: () => void
  onSubmit: (payload: { college: string; department: string; notes: string }) => void
}

const EventRegistrationModal = ({
  event,
  user,
  isPending,
  onClose,
  onSubmit,
}: EventRegistrationModalProps) => {
  const [college, setCollege] = useState('CMR University')
  const [department, setDepartment] = useState(user?.department || 'CSE')
  const [notes, setNotes] = useState('')

  if (!event) return null
  const theme = getCategoryTheme(event.type)
  const regState = getRegistrationState(event)
  const isWaitlist = regState === 'WAITLIST OPEN'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[180] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-2xl bg-[#0b1220] border border-white/15 overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        >
          <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`} />
          <div className="p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <div className={`font-mono text-[10px] font-bold uppercase tracking-[0.24em] ${theme.text}`}>
                  {isWaitlist
                    ? 'WAITLIST ENTRY'
                    : event.approvalRequired
                    ? 'APPLICATION APPROVAL REQUIRED'
                    : 'CONFIRM EVENT REGISTRATION'}
                </div>
                <h3 className="font-['Orbitron'] font-black uppercase text-xl text-white mt-1">
                  {event.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg border border-white/15 text-white/60 hover:text-white flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                onSubmit({
                  college: college.trim(),
                  department: department.trim(),
                  notes: notes.trim(),
                })
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/50 mb-1">
                    Student Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.name || ''}
                    className="w-full rounded-xl bg-[#070b14] border border-white/10 px-3.5 py-2.5 text-xs font-mono text-white/75"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/50 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={user?.email || ''}
                    className="w-full rounded-xl bg-[#070b14] border border-white/10 px-3.5 py-2.5 text-xs font-mono text-white/75"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/65 mb-1">
                    College / University *
                  </label>
                  <input
                    type="text"
                    required
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. CMR University"
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs font-body text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/65 mb-1">
                    Department / Branch *
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. CSE / ECE / AIML"
                    className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs font-body text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[9.5px] uppercase tracking-widest text-white/55 mb-1">
                  Skills / Track Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional GitHub handle, hardware experience, or team note..."
                  className="w-full rounded-xl bg-[#070b14] border border-white/15 focus:border-[#22d3ee] px-3.5 py-2.5 text-xs font-body text-white outline-none resize-none"
                />
              </div>

              <div className="rounded-xl bg-[#070b14] border border-white/10 p-3 flex items-center justify-between text-[10px] font-mono">
                <span className="text-white/60">
                  {isWaitlist
                    ? 'Event full — joining priority waitlist.'
                    : `${event.slots} of ${event.total} seats available`}
                </span>
                {(event.enrollmentXp ?? 0) > 0 && !isWaitlist && (
                  <span className="text-[#d3ef57] font-bold">+{event.enrollmentXp} XP ON CONFIRM</span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-white/15 font-mono text-[10px] uppercase tracking-wider text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-6 py-2.5 rounded-xl font-mono text-[10px] font-black uppercase tracking-[0.18em] text-[#060913] transition-all disabled:opacity-50"
                  style={{ backgroundColor: isWaitlist ? '#f97316' : theme.hex }}
                >
                  {isPending
                    ? 'SUBMITTING...'
                    : isWaitlist
                    ? 'JOIN WAITLIST →'
                    : event.approvalRequired
                    ? 'SUBMIT FOR APPROVAL →'
                    : 'LOCK MY SEAT →'}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default EventRegistrationModal
