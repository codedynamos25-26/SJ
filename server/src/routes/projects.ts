import { Router } from 'express'
import { db, projects } from '../db'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const all = await db.select().from(projects)
    res.json(sortNewestFirst(all))
  } catch (err) {
    console.error('Projects fetch error:', err)
    res.json([])
  }
})

export default router
