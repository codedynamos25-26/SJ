import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  buildGoogleCalendarUrl,
  downloadEventIcs,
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
    <div className="bg-[#0E0D0C] border border-[#707889]/30 overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-4 bg-[#070605] border-b border-[#707889]/25 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-[0.28em] text-[#707889]">
            SECTOR CALENDAR MATRIX
          </div>
          <h3 className="font-['Space_Grotesk'] font-bold uppercase text-lg sm:text-xl text-[#FEFEFE] mt-0.5">
            {monthLabel}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="w-9 h-9 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] text-[#FEFEFE] flex items-center justify-center transition-colors"
            aria-label="Previous month"
          >
            <span className="material-symbols-outlined text-base">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="px-3.5 h-9 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] font-mono text-[10px] uppercase tracking-wider text-[#FEFEFE] hover:text-[#D97736] transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="w-9 h-9 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] text-[#FEFEFE] flex items-center justify-center transition-colors"
            aria-label="Next month"
          >
            <span className="material-symbols-outlined text-base">chevron_right</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-center font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-[#707889] py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell) => {
            if (!cell.day) {
              return <div key={cell.key} className="min-h-[68px] sm:min-h-[92px] bg-[#070605]/50 border border-[#707889]/10" />
            }
            const dayEvents = eventsByDay.get(cell.key) ?? []
            const isToday = cell.key === todayKey
            const isSelected = cell.key === selectedDayKey

            return (
              <div
                key={cell.key}
                onClick={() => setSelectedDayKey(dayEvents.length > 0 ? cell.key : null)}
                className={`min-h-[68px] sm:min-h-[92px] p-1.5 sm:p-2 border transition-colors ${
                  dayEvents.length > 0 ? 'cursor-pointer hover:border-[#B4581B]' : ''
                } ${
                  isSelected
                    ? 'bg-[#171412] border-[#B4581B]'
                    : isToday
                    ? 'bg-[#141311] border-[#FEFEFE]/45'
                    : 'bg-[#070605] border-[#707889]/20'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-mono text-[10px] font-bold ${isToday ? 'text-[#D97736]' : 'text-[#9A9593]'}`}>
                    {cell.day}
                  </span>
                  {dayEvents.length > 0 && <span className="w-1.5 h-1.5 bg-[#B4581B]" />}
                </div>

                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block px-1.5 py-0.5 text-[8.5px] sm:text-[9px] font-mono font-bold truncate bg-[#B4581B]/20 text-[#FEFEFE] border-l-2 border-[#B4581B] hover:bg-[#B4581B]/35"
                      title={ev.title}
                    >
                      {ev.title}
                    </Link>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-[8.5px] font-mono text-[#707889] px-1">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Selected Date Drawer */}
        {selectedEvents.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#707889]/25 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#D97736]">
              Events on Selected Date ({selectedEvents.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="bg-[#070605] border border-[#707889]/30 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[9px] uppercase tracking-wider font-bold text-[#D97736]">
                      {ev.type} · {ev.date}
                    </div>
                    <Link to={`/events/${ev.id}`} className="font-bold text-sm text-[#FEFEFE] hover:text-[#D97736] truncate block">
                      {ev.title}
                    </Link>
                    <div className="text-[10px] font-mono text-[#707889] truncate">{ev.location}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={buildGoogleCalendarUrl(ev)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] text-[9px] font-mono uppercase text-[#FEFEFE]"
                    >
                      GCal
                    </a>
                    <button
                      type="button"
                      onClick={() => downloadEventIcs(ev)}
                      className="px-2.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/35 hover:border-[#B4581B] text-[9px] font-mono uppercase text-[#FEFEFE]"
                    >
                      .ICS
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default EventCalendarView
