/**
 * Card payments (Visa / Mastercard).
 *
 * Safety rule: a real card number must never reach our own server or database. When the payment
 * company is chosen, its secure card fields (or its hosted payment page) take the place of the
 * test fields in src/pages/market/CardPayment.jsx, and only the one-time token it gives back is
 * sent to a Supabase function that charges the card with the secret key (kept in Supabase, never
 * in this code).
 *
 * Until that is connected CARD_LIVE stays false: buyers see the card option as "Coming soon",
 * and admins (or anyone on /cart?demo=1) can try the form with the test cards below. Nothing
 * typed in test mode leaves the page.
 */
export const CARD_LIVE = false

export const TEST_CARDS = [
  { number: '4242424242424242', label: 'Visa - approved', ok: true },
  { number: '5555555555554444', label: 'Mastercard - approved', ok: true },
  { number: '4000000000000002', label: 'Visa - declined', ok: false },
]

export const TEST_BALANCE = 500

/** 'visa' | 'mastercard' | null, from the first digits. */
export function cardBrand(digits) {
  if (/^4/.test(digits)) return 'visa'
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/.test(digits)) return 'mastercard'
  return null
}

/** Luhn checksum, the check digit every real card number has. */
export function luhnOk(digits) {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let d = +digits[digits.length - 1 - i]
    if (i % 2) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return digits.length >= 12 && sum % 10 === 0
}

/** "4242424242424242" -> "4242 4242 4242 4242" */
export const groupCard = (digits) => digits.replace(/(\d{4})(?=\d)/g, '$1 ')

/** Typed text -> "MM/YY" while typing. */
export function formatExpiry(text) {
  const d = text.replace(/\D/g, '').slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

/** Error message for an expiry date, or '' when it is fine. */
export function expiryError(mmYY, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(mmYY)
  if (!m) return 'Enter the expiry date as MM/YY.'
  const month = +m[1]
  const year = 2000 + +m[2]
  if (month < 1 || month > 12) return 'The expiry month must be 01 to 12.'
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) return 'This card has expired.'
  return ''
}
