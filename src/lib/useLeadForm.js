import { useEffect, useRef, useState } from 'react'
import { getAccessToken } from './supabase'

// Visually hidden but still in the DOM, so bots fill it and humans don't.
const HONEYPOT_STYLE = {
  position: 'absolute',
  left: '-10000px',
  top: 'auto',
  width: 1,
  height: 1,
  overflow: 'hidden',
}

// Supabase Edge Function (supabase/functions/lead): saves the lead to the `leads` table
// and emails it to contact@aeseller.com. Override with VITE_LEAD_ENDPOINT if needed.
const LEAD_ENDPOINT =
  import.meta.env.VITE_LEAD_ENDPOINT || 'https://bmsmomoaagrzmozayoqt.supabase.co/functions/v1/lead'

const FALLBACK_ERROR =
  "We couldn't send your message right now. Please try again, or email contact@aeseller.com directly."

/**
 * Shared state + submit logic for every lead form on the site.
 * Posts to the Supabase `lead` Edge Function (see supabase/functions/lead) with a
 * honeypot field and the time spent on the form for basic spam filtering.
 */
export default function useLeadForm(formName, initial, extra) {
  const [form, setForm] = useState(initial)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const startedAt = useRef(0)
  const honeypotRef = useRef(null)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setError('')
    try {
      // Signed-in clients: link the message to their account so it shows in their portal.
      const token = await getAccessToken().catch(() => null)
      const res = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          ...form,
          form: formName,
          page: extra?.page || window.location.pathname,
          website: honeypotRef.current?.value || '',
          elapsedMs: Date.now() - startedAt.current,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) throw new Error(data.error || FALLBACK_ERROR)
      setStatus('sent')
    } catch (err) {
      setStatus('error')
      setError(err instanceof TypeError ? FALLBACK_ERROR : err.message)
    }
  }

  // Clear the form for another message (used by the client portal).
  const reset = (next = initial) => {
    setForm(next)
    setStatus('idle')
    setError('')
    startedAt.current = Date.now()
  }

  return {
    reset,
    form,
    onChange,
    onSubmit,
    status,
    error,
    sending: status === 'sending',
    sent: status === 'sent',
    honeypotField: {
      wrapperProps: { 'aria-hidden': true, style: HONEYPOT_STYLE },
      inputProps: {
        ref: honeypotRef,
        type: 'text',
        name: 'ae_hp_confirm',
        tabIndex: -1,
        autoComplete: 'off',
        defaultValue: '',
      },
    },
  }
}
