-- The products read policy calls has_purchased() for every visitor; for anon it is simply false.
grant execute on function public.has_purchased(text) to anon;
