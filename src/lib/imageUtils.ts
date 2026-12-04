/**
 * Auto-converts Google Drive file/view links to direct high-speed CDN image URLs.
 */
export const formatDriveImageUrl = (url: string): string => {
  if (!url) return ''
  const formatted = url.trim()
  if (formatted.includes('drive.google.com/file/d/')) {
    const id = formatted.split('/d/')[1]?.split('/')[0]?.split('?')[0]
    if (id) return `https://lh3.googleusercontent.com/d/${id}`
  }
  if (formatted.includes('drive.google.com/open?id=') || formatted.includes('drive.google.com/uc?id=')) {
    const id = formatted.split('id=')[1]?.split('&')[0]
    if (id) return `https://lh3.googleusercontent.com/d/${id}`
  }
  return formatted
}

/**
 * Fast client-side image compressor & converter.
 * Resizes and compresses uploaded images to lightweight WebP/JPEG format.
 */
export const compressImage = (file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.8): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      reject(new Error('SVG images are not allowed for profile photos. Please choose PNG, JPG, or WebP.'))
      return
    }

    const isAllowedDirectRaster = /^image\/(png|jpe?g|webp|gif)$/i.test(file.type)
    if (isAllowedDirectRaster && file.size <= 150 * 1024) {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = (err) => reject(err)
      reader.readAsDataURL(file)
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        let width = img.width
        let height = img.height

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          } else {
            width = Math.round((width * maxHeight) / height)
            height = maxHeight
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(event.target?.result as string)
          return
        }

        ctx.drawImage(img, 0, 0, width, height)

        const compressed = canvas.toDataURL('image/webp', quality)
        if (compressed && compressed.length > 50 && compressed.startsWith('data:image/webp')) {
          resolve(compressed)
        } else {
          resolve(canvas.toDataURL('image/jpeg', quality))
        }
      }
      img.onerror = () => resolve(event.target?.result as string)
      img.src = event.target?.result as string
    }
    reader.onerror = (err) => reject(err)
    reader.readAsDataURL(file)
  })
}
