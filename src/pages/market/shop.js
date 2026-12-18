// Cart + wishlist shared by every store screen.
// Signed-in users: rows in cart_items / wishlist_items (RLS: own rows only).
// Guests: product ids in localStorage, moved into the account on the next sign-in.
import { useEffect, useSyncExternalStore } from 'react'
import { getSupabase } from '../../lib/supabase'

const KEYS = { cart: 'aes-cart', wish: 'aes-wishlist' }
const TABLES = { cart: 'cart_items', wish: 'wishlist_items' }
const EMPTY = { ready: false, userId: null, cart: [], wish: [] }

let state = EMPTY
const listeners = new Set()
let started = false

function set(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function readLocal(kind) {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEYS[kind]) || '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 100) : []
  } catch {
    return []
  }
}
function writeLocal(kind, ids) {
  try {
    if (ids.length) window.localStorage.setItem(KEYS[kind], JSON.stringify(ids))
    else window.localStorage.removeItem(KEYS[kind])
  } catch {
    /* storage full or blocked: keep it in memory only */
  }
}

async function load() {
  const supabase = await getSupabase()
  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user?.id ?? null
  if (!userId) {
    set({ ready: true, userId: null, cart: readLocal('cart'), wish: readLocal('wish') })
    return
  }
  // Move anything saved while signed out into the account.
  for (const kind of ['cart', 'wish']) {
    const local = readLocal(kind)
    if (local.length) {
      const { error } = await supabase
        .from(TABLES[kind])
        .upsert(local.map((product_id) => ({ user_id: userId, product_id })), { ignoreDuplicates: true })
      if (!error) writeLocal(kind, [])
    }
  }
  const [c, w] = await Promise.all([
    supabase.from('cart_items').select('product_id').order('created_at'),
    supabase.from('wishlist_items').select('product_id').order('created_at'),
  ])
  set({
    ready: true,
    userId,
    cart: (c.data || []).map((r) => r.product_id),
    wish: (w.data || []).map((r) => r.product_id),
  })
}

function start() {
  if (started || typeof window === 'undefined') return
  started = true
  load().catch(() => set({ ready: true }))
  getSupabase().then((supabase) =>
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') load().catch(() => {})
    }),
  )
}

async function toggle(kind, productId, on) {
  const has = state[kind].includes(productId)
  const want = on ?? !has
  if (want === has) return want
  const next = want ? [...state[kind], productId] : state[kind].filter((id) => id !== productId)
  const prev = state[kind]
  set({ [kind]: next })
  if (!state.userId) {
    writeLocal(kind, next)
    return want
  }
  const supabase = await getSupabase()
  const table = supabase.from(TABLES[kind])
  const { error } = want
    ? await table.upsert({ user_id: state.userId, product_id: productId }, { ignoreDuplicates: true })
    : await table.delete().eq('user_id', state.userId).eq('product_id', productId)
  if (error) {
    set({ [kind]: prev })
    throw error
  }
  return want
}

export const shop = {
  toggleCart: (id, on) => toggle('cart', id, on),
  toggleWish: (id, on) => toggle('wish', id, on),
  /** After checkout the server already emptied the cart rows; mirror that here. */
  dropFromCart(ids) {
    const next = state.cart.filter((id) => !ids.includes(id))
    set({ cart: next })
    if (!state.userId) writeLocal('cart', next)
  },
  reload: () => load(),
}

const subscribe = (l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** { ready, userId, cart: ids[], wish: ids[] } — empty on the server and the first client render. */
export function useShop() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => state, () => EMPTY)
}
