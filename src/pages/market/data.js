// Shared marketplace helpers (no React here).

export const CATEGORIES = [
  'Web Development',
  'Mobile Apps',
  'Custom Software',
  'POS & ERP',
  'E-Commerce',
  'AI & Automation',
  'Bots',
  'Blockchain & Web3',
  'Cloud & DevOps',
  'Game Development',
  'UI/UX Design',
  'SEO & Digital Marketing',
  'Other',
]

export const SELLER_STATUS = {
  approved: 'Live on the marketplace',
  pending: 'On hold',
  rejected: 'Not approved',
  hidden: 'Hidden by admin',
}

/** Services and portfolio projects: each one is checked by an admin. */
export const POST_STATUS = {
  pending: 'Waiting for admin check',
  approved: 'Live',
  rejected: 'Not approved',
}

export const money = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined || amount === '') return ''
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `${currency} ${amount}`
  }
}

export const sellerPath = (slug) => `/seller/${slug}`

/** "8:54 am" in the seller's time zone, or '' when it is unknown. */
export const localTime = (timeZone) => {
  if (!timeZone) return ''
  try {
    return new Date().toLocaleTimeString('en', { timeZone, hour: 'numeric', minute: '2-digit' }).toLowerCase()
  } catch {
    return ''
  }
}

export const youtubeId = (url) =>
  String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1] || null

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

export const splitList = (s) =>
  String(s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

/** Only http(s) links are rendered, so profile data can't inject javascript: URLs. */
export const safeUrl = (u) => {
  if (!u) return null
  const v = /^https?:\/\//i.test(u) ? u : `https://${u}`
  try {
    const url = new URL(v)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

export const digits = (s) => String(s || '').replace(/[^\d]/g, '')

const MAX_BYTES = 2 * 1024 * 1024
const MAX_SOURCE_BYTES = 12 * 1024 * 1024
const MAX_SIDE = 1600
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Smaller WebP copy of a picture. Returns the original if that is already smaller or the browser cannot convert it. */
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file)
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * k)
    canvas.height = Math.round(bmp.height * k)
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close()
    const out = await new Promise((done) => canvas.toBlob(done, 'image/webp', 0.82))
    // Browsers that cannot write WebP return a PNG instead.
    return out?.type === 'image/webp' && out.size < file.size ? out : file
  } catch {
    return file
  }
}

/** Shrink an image and upload it to the public `marketplace` bucket under the user's folder; returns its URL. */
export async function uploadImage(supabase, userId, original) {
  if (!TYPES.includes(original.type)) throw new Error('Please choose a JPG, PNG or WebP image.')
  if (original.size > MAX_SOURCE_BYTES) throw new Error('Image must be 12 MB or smaller.')
  const file = await shrinkImage(original)
  if (file.size > MAX_BYTES) throw new Error('Image must be 2 MB or smaller.')
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const bucket = supabase.storage.from('marketplace')
  const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: false })
  if (error) throw error
  return bucket.getPublicUrl(path).data.publicUrl
}

/** Delete an image we uploaded earlier (ignores URLs from elsewhere). */
export async function removeImage(supabase, url) {
  const marker = '/storage/v1/object/public/marketplace/'
  const i = url ? url.indexOf(marker) : -1
  if (i < 0) return
  await supabase.storage.from('marketplace').remove([url.slice(i + marker.length)])
}
