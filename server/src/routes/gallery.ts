import { Router } from 'express'
import { db, gallery } from '../db'
import { getOrSetCache } from '../lib/cache'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

const isLegacyGallerySchemaError = (error: unknown) => {
  const msg = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return msg.includes('event_title') || msg.includes('date')
}

router.get('/', async (_req, res) => {
  try {
    const { data, hit } = await getOrSetCache('gallery:all', 60, async () => {
      try {
        const all = await db.select().from(gallery)
        return sortNewestFirst(all, (g) => g.date, (g) => g.year)
      } catch (err) {
        if (isLegacyGallerySchemaError(err)) {
          const legacyAll = await db
            .select({
              id: gallery.id,
              tag: gallery.tag,
              year: gallery.year,
              label: gallery.label,
              span: gallery.span,
              img: gallery.img,
              driveUrl: gallery.driveUrl,
            })
            .from(gallery)
          return sortNewestFirst(legacyAll, undefined, (g) => g.year)
        }
        throw err
      }
    })
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
    res.json(data)
  } catch (err) {
    console.error('Gallery fetch error:', err)
    res.json([])
  }
})

export default router
