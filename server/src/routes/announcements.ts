import { Router } from 'express'
import { eq } from 'drizzle-orm'
import { db, announcements } from '../db'
import { getOrSetCache } from '../lib/cache'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const { data, hit } = await getOrSetCache('announcements:active', 30, async () => {
      const all = await db.select().from(announcements).where(eq(announcements.active, true))
      all.sort((a, b) => b.id.localeCompare(a.id))
      return all
    })
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45')
    res.json(data)
  } catch (err) {
    console.error('Announcements fetch error:', err)
    res.json([])
  }
})

export default router
