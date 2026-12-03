import { Router } from 'express'
import { db, gallery } from '../db'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

const isLegacyGallerySchemaError = (error: unknown) => {
  const msg = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return msg.includes('event_title') || msg.includes('date')
}

router.get('/', async (_req, res) => {
  try {
    const all = await db.select().from(gallery)
    res.json(sortNewestFirst(all, (g) => g.date, (g) => g.year))
  } catch (err) {
    if (isLegacyGallerySchemaError(err)) {
      try {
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
        res.json(sortNewestFirst(legacyAll, undefined, (g) => g.year))
        return
      } catch (legacyErr) {
        console.error('Legacy gallery fetch error:', legacyErr)
      }
    }
    console.error('Gallery fetch error:', err)
    res.json([])
  }
})

export default router
