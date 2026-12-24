import { useEffect, useState } from 'react'
import { getSupabase } from '../../lib/supabase'
import { BLOG_LIST_COLS, mergePosts, prerenderedBlogRows } from '../../data/blogStore'

/** Every published post; starts with what the page was built with, then loads the latest. */
export default function useBlogPosts() {
  const [rows, setRows] = useState(prerenderedBlogRows)
  useEffect(() => {
    let on = true
    getSupabase()
      .then((s) => s.from('blog_posts').select(BLOG_LIST_COLS).eq('status', 'published').lte('published_at', new Date().toISOString()).order('published_at', { ascending: false }).limit(200))
      .then(({ data, error }) => on && !error && data && setRows(data))
      .catch(() => {})
    return () => {
      on = false
    }
  }, [])
  return mergePosts(rows)
}
