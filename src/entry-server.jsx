// Server entry used only by scripts/prerender.mjs at build time.
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'
import { setPrerenderedList, setPrerenderedProduct } from './pages/market/prerendered.js'

export { ROUTES, PRIVATE_ROUTES, NOT_FOUND_ROUTE, getSeo, buildHeadTags, productSeo, storePageProducts } from './seo/routes.js'
export { PRODUCT_LIST_COLS } from './pages/market/catalog.js'
export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './lib/supabase.js'

export function render(url, { product = null, list = null } = {}) {
  setPrerenderedProduct(product)
  setPrerenderedList(list)
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  )
}
