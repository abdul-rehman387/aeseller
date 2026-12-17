export const STATUS_LABELS = { new: 'New', read: 'Read', replied: 'Replied', closed: 'Closed' }

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''
