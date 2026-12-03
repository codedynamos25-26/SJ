import { Router } from 'express'
import { db, gallery } from '../db'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const all = await db.select().from(gallery)
    const sorted = sortNewestFirst(all, (g) => g.date, (g) => g.year)
    res.json(sorted)
  } catch (err) {
    console.error('Gallery fetch error:', err)
    res.json([])
  }
})

export default router
