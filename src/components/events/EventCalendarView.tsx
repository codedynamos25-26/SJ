import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  buildGoogleCalendarUrl,
  downloadEventIcs,
  getCategoryTheme,
  getLifecycleState,
  getStartDate,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

interface EventCalendarViewProps {
  events: PlatformEvent[]
}

const EventCalendarView = ({ events }: EventCalendarViewProps) => {
  const [cursor, setCursor] = useState(() => {
    const firstActive = events.find((e) => getLifecycleState(e) !== 'COMPLETED')
    const base = firstActive ? getStartDate(firstActive) : null
    const d = base ?? new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDayOffset = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const eventsByDay = useMemo(() => {
    const map = new Map<string, PlatformEvent[]>()
    for (const ev of events) {
      const dt = getStartDate(ev)
      if (!dt) continue
      const key = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`
      const arr = map.get(key) ?? []
      arr.push(ev)
      map.set(key, arr)
    }
    return map
  }, [events])

  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const today = new Date()
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`
  const selectedEvents = selectedDayKey ? eventsByDay.get(selectedDayKey) ?? [] : []

  const cells: Array<{ day: number | null; key: string }> = []
  for (let i = 0; i < firstDayOffset; i++) {
    cells.push({ day: null, key: `empty-start-${i}` })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, key: `${year}-${month}-${d}` })
  }

  return (
    <div className="rounded-2xl bg-[#0b1220] border border-white/10 overflow-hidden shadow-[0_24px_60px_rgba(3,7,18,0.65)]">
      {/* Header Toolbar */}
      <div className="px-5 py-4 bg-[#070b14] border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-[0.28em] text-[#22d3ee]">
            INTERACTIVE SCHEDULE MATRIX
          </div>
          <h3 className="font-['Orbitron'] font-bold uppercase text-lg sm:text-xl text-white mt-0.5">
            {monthLabel}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="w-9 h-9 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#22d3ee] text-white flex items-center justify-center transition-colors"
            aria-label="Previous month"
          >
            <span className="material-symbols-outlined text-base">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="px-3.5 h-9 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#d3ef57] font-mono text-[10px] uppercase tracking-wider text-white/80 hover:text-[#d3ef57] transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="w-9 h-9 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#22d3ee] text-white flex items-center justify-center transition-colors"
            aria-label="Next month"
          >
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2">
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-center font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-white/40 py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {cells.map((cell) => {
            if (!cell.day) {
              return <div key={cell.key} className="min-h-[68px] sm:min-h-[92px] rounded-xl bg-[#070b14]/40 border border-white/[0.03]" />
            }
            const dayEvents = eventsByDay.get(cell.key) ?? []
            const isToday = cell.key === todayKey
            const isSelected = cell.key === selectedDayKey

            return (
              <div
                key={cell.key}
                onClick={() => setSelectedDayKey(dayEvents.length > 0 ? cell.key : null)}
                className={`min-h-[68px] sm:min-h-[92px] rounded-xl p-1.5 sm:p-2 border transition-colors ${
                  dayEvents.length > 0 ? 'cursor-pointer hover:border-[#22d3ee]/60' : ''
                } ${
                  isSelected
                    ? 'bg-[#10192b] border-[#22d3ee]'
                    : isToday
                    ? 'bg-[#10192b]/80 border-[#d3ef57]/55'
                    : 'bg-[#070b14] border-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      isToday ? 'text-[#d3ef57]' : 'text-white/65'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee]" />
                  )}
                </div>

                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((ev) => {
                    const t = getCategoryTheme(ev.type)
                    return (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="block px-1.5 py-0.5 rounded text-[8.5px] sm:text-[9px] font-mono font-bold truncate transition-opacity hover:opacity-90"
                        style={{
                          backgroundColor: `${t.hex}22`,
                          color: t.hex,
                          borderLeft: `2px solid ${t.hex}`,
                        }}
                        title={ev.title}
                      >
                        {ev.title}
                      </Link>
                    )
                  })}
                  {dayEvents.length > 2 && (
                    <div className="text-[8.5px] font-mono text-white/45 px-1">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Selected Date Preview Drawer */}
        {selectedEvents.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#22d3ee]">
              Events on Selected Date ({selectedEvents.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedEvents.map((ev) => {
                const t = getCategoryTheme(ev.type)
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-[#070b14] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[9px] uppercase tracking-wider font-bold" style={{ color: t.hex }}>
                        {ev.type} · {ev.date}
                      </div>
                      <Link to={`/events/${ev.id}`} className="font-bold text-sm text-white hover:text-[#22d3ee] truncate block">
                        {ev.title}
                      </Link>
                      <div className="text-[10px] font-mono text-white/50 truncate">{ev.location}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={buildGoogleCalendarUrl(ev)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-[#22d3ee] text-[9px] font-mono uppercase text-white/80"
                        title="Add to Google Calendar"
                      >
                        GCal
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadEventIcs(ev)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-[#d3ef57] text-[9px] font-mono uppercase text-white/80"
                        title="Download ICS"
                      >
                        .ICS
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default EventCalendarView
