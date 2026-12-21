import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Download, FileText, Image as ImageIcon, Paperclip, Send, Smile, X } from 'lucide-react'
import { friendlyError } from '../../lib/useAuth'

const MAX_FILE = 10 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const DOC_TYPES = [
  'application/pdf', 'text/plain', 'text/csv', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/x-zip-compressed',
]
const DOC_ACCEPT = '.pdf,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip'
const EMOJI = ['😀', '😂', '😊', '😍', '🙏', '👍', '👌', '👏', '🙌', '🎉', '✅', '❤️', '🔥', '⭐', '💯', '🤝', '😅', '🤔', '😎', '😢', '😮', '👀', '💡', '📌', '📎', '📄', '💰', '🚀', '⏰', '📞', '✉️', '🛒']
const POLL_MS = 8000

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
function dayLabel(iso) {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en', { day: 'numeric', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}
const fileSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
const isImage = (type) => IMAGE_TYPES.includes(type)

/**
 * WhatsApp-style conversation on one lead: text, emoji, pictures and documents.
 * Files go to the private chat-files bucket (only this chat's client and admins can open them).
 */
export default function Chat({ supabase, lead, userId, asAdmin, onChange, head }) {
  const [messages, setMessages] = useState(null)
  const [urls, setUrls] = useState({})
  const [body, setBody] = useState('')
  const [file, setFile] = useState(null)
  const [emoji, setEmoji] = useState(false)
  const [attach, setAttach] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [drag, setDrag] = useState(false)
  const scroller = useRef(null)
  const input = useRef(null)
  const photoPick = useRef(null)
  const docPick = useRef(null)
  const count = useRef(0)

  const load = useCallback(async () => {
    const { data, error: e } = await supabase
      .from('lead_messages')
      .select('id, body, from_admin, created_at, file_path, file_name, file_type, file_size')
      .eq('lead_id', lead.id)
      .order('created_at')
    if (e) return setError(friendlyError(e))
    setMessages(data || [])
    const paths = (data || []).map((m) => m.file_path).filter(Boolean)
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('chat-files').createSignedUrls(paths, 3600)
      setUrls(Object.fromEntries((signed || []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl])))
    }
  }, [supabase, lead.id])

  // New replies show up while the chat is open.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() only sets state after awaiting the network
    load()
    const t = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    const n = messages?.length ?? 0
    if (n !== count.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight
    count.current = n
  }, [messages])

  const pick = (f) => {
    setAttach(false)
    setError('')
    if (!f) return
    if (f.size > MAX_FILE) return setError('Files can be up to 10 MB.')
    if (![...IMAGE_TYPES, ...DOC_TYPES].includes(f.type)) return setError('Send pictures (JPG, PNG, WebP, GIF) or documents (PDF, Word, Excel, PowerPoint, TXT, CSV, ZIP).')
    setFile(f)
    input.current?.focus()
  }

  const send = async (e) => {
    e?.preventDefault()
    const text = body.trim()
    if ((!text && !file) || busy) return
    setBusy(true)
    setError('')
    let meta = {}
    if (file) {
      const safe = file.name.replace(/[^\w.-]+/g, '_').slice(-80) || 'file'
      const path = `${lead.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`
      const { error: up } = await supabase.storage.from('chat-files').upload(path, file, { contentType: file.type, upsert: false })
      if (up) {
        setBusy(false)
        return setError(friendlyError(up))
      }
      meta = { file_path: path, file_name: file.name.slice(0, 200), file_type: file.type, file_size: file.size }
    }
    const { error: e2 } = await supabase.from('lead_messages').insert({ lead_id: lead.id, sender_id: userId, from_admin: asAdmin, body: text, ...meta })
    setBusy(false)
    if (e2) {
      if (meta.file_path) supabase.storage.from('chat-files').remove([meta.file_path]).then(() => {}, () => {})
      return setError(friendlyError(e2))
    }
    setBody('')
    setFile(null)
    await load()
    onChange?.()
  }

  const canReply = asAdmin ? Boolean(lead.user_id) : lead.status !== 'closed'
  // The first message of a lead is stored on the lead itself.
  const all = [
    ...(lead.message ? [{ id: 'first', body: lead.message, from_admin: false, created_at: lead.created_at }] : []),
    ...(messages || []),
  ]
  let lastDay = ''

  return (
    <div
      className={`wa-chat${drag ? ' drag' : ''}`}
      onDragOver={(e) => { if (canReply) { e.preventDefault(); setDrag(true) } }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (canReply) pick(e.dataTransfer.files?.[0]) }}
    >
      {head}
      <div className="wa-scroll" ref={scroller} aria-live="polite">
        {messages === null ? null : all.length === 0 ? (
          <p className="wa-chip">No messages yet</p>
        ) : (
          all.map((m) => {
            const mine = asAdmin ? m.from_admin : !m.from_admin
            const day = dayLabel(m.created_at)
            const showDay = day !== lastDay
            lastDay = day
            const url = m.file_path && urls[m.file_path]
            return (
              <div key={m.id} className="wa-row-wrap">
                {showDay && <p className="wa-chip">{day}</p>}
                <div className={`wa-row ${mine ? 'me' : 'them'}`}>
                  <div className="wa-bubble">
                    {!mine && <span className="wa-who">{m.from_admin ? 'AE Seller' : asAdmin ? lead.name : 'You'}</span>}
                    {m.file_path && isImage(m.file_type) && (
                      url ? <a href={url} target="_blank" rel="noopener noreferrer" className="wa-img"><img src={url} alt={m.file_name || 'Picture'} loading="lazy" /></a> : <span className="wa-img wa-img-wait" />
                    )}
                    {m.file_path && !isImage(m.file_type) && (
                      <a className="wa-doc" href={url || undefined} target="_blank" rel="noopener noreferrer" download={m.file_name}>
                        <FileText size={26} />
                        <span><b>{m.file_name}</b><small>{fileSize(m.file_size || 0)} · {(m.file_name?.split('.').pop() || 'file').toUpperCase()}</small></span>
                        <Download size={18} />
                      </a>
                    )}
                    {m.body && <span className="wa-text">{m.body}</span>}
                    <span className="wa-time">{time(m.created_at)}{mine && <Check size={13} aria-label="Sent" />}</span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {canReply ? (
        <form className="wa-compose" onSubmit={send}>
          {file && (
            <div className="wa-file">
              {isImage(file.type) ? <ImageIcon size={18} /> : <FileText size={18} />}
              <span>{file.name}</span><small>{fileSize(file.size)}</small>
              <button type="button" onClick={() => setFile(null)} aria-label="Remove file"><X size={16} /></button>
            </div>
          )}
          {emoji && (
            <div className="wa-emoji" role="group" aria-label="Emoji">
              {EMOJI.map((em) => <button key={em} type="button" onClick={() => { setBody((b) => b + em); input.current?.focus() }}>{em}</button>)}
            </div>
          )}
          {attach && (
            <div className="wa-attach">
              <button type="button" onClick={() => photoPick.current.click()}><span className="wa-ic photo"><ImageIcon size={18} /></span>Photo</button>
              <button type="button" onClick={() => docPick.current.click()}><span className="wa-ic doc"><FileText size={18} /></span>Document</button>
            </div>
          )}
          <div className="wa-bar">
            <button type="button" className={`wa-tool${emoji ? ' on' : ''}`} onClick={() => { setEmoji((v) => !v); setAttach(false) }} aria-label="Emoji" aria-expanded={emoji}><Smile size={22} /></button>
            <button type="button" className={`wa-tool${attach ? ' on' : ''}`} onClick={() => { setAttach((v) => !v); setEmoji(false) }} aria-label="Attach a photo or document" aria-expanded={attach}><Paperclip size={21} /></button>
            <textarea
              ref={input}
              value={body}
              rows={1}
              maxLength={5000}
              placeholder={file ? 'Add a caption (optional)' : 'Type a message'}
              aria-label="Message"
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e)
              }}
              onPaste={(e) => {
                const f = [...(e.clipboardData?.files || [])][0]
                if (f) {
                  e.preventDefault()
                  pick(f)
                }
              }}
            />
            <button className="wa-send" disabled={busy || (!body.trim() && !file)} aria-label="Send">{busy ? <span className="wa-spin" /> : <Send size={19} />}</button>
          </div>
          <input ref={photoPick} type="file" accept={IMAGE_TYPES.join(',')} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <input ref={docPick} type="file" accept={DOC_ACCEPT} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </form>
      ) : (
        <p className="wa-closed">
          {asAdmin ? "This visitor has no account, so they can't see chat replies. Reply by email instead." : 'This conversation is closed. Start a new chat if you need more help.'}
        </p>
      )}
      {error && <p className="form-error wa-error" role="alert">{error}</p>}
    </div>
  )
}
