// Plain JavaScript, no libraries.

// Mobile menu
const menuBtn = document.querySelector('.menu-btn')
const menu = document.querySelector('.menu')
if (menuBtn && menu) {
  const setOpen = (open) => {
    menu.classList.toggle('open', open)
    menuBtn.setAttribute('aria-expanded', String(open))
    menuBtn.textContent = open ? 'Close' : 'Menu'
  }
  menuBtn.addEventListener('click', () => setOpen(!menu.classList.contains('open')))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setOpen(false)
      menuBtn.focus()
    }
  })
}

// Current year in the footer
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear() })

// Forms: until you set a real "action" address, explain that instead of pretending to send.
document.querySelectorAll('[data-form]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    const action = form.getAttribute('action')
    if (action && action !== '#') return
    e.preventDefault()
    form.querySelector('.form-note').textContent = 'This form is not connected yet. See "Connect the form" in documentation.html.'
  })
})

// Bookings cannot be made for past dates
document.querySelectorAll('[data-today]').forEach((input) => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  input.min = d.toISOString().slice(0, 10)
})
