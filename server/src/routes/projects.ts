import { Router } from 'express'
import { db, projects } from '../db'
import { getOrSetCache } from '../lib/cache'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const { data, hit } = await getOrSetCache('projects:all', 60, async () => {
      const all = await db.select().from(projects)
      return sortNewestFirst(all)
    })
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
    res.json(data)
  } catch (err) {
    console.error('Projects fetch error:', err)
    res.json([])
  }
})

export default router
