// Plain JavaScript, no libraries.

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

// Light / dark switch. Follows the visitor's system until they choose.
document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const root = document.documentElement
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  root.dataset.theme = dark ? 'light' : 'dark'
  try { localStorage.setItem('theme', root.dataset.theme) } catch { /* private mode */ }
})

// Resume: print or save as PDF
document.querySelector('[data-print]')?.addEventListener('click', () => window.print())
