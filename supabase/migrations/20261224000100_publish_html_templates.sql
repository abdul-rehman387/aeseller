-- Put the three HTML & CSS templates on sale (only when their download file is attached).
update public.products set status = 'published'
where status = 'draft' and file_name is not null
  and slug in ('groundwork-construction-html-template', 'mezzaluna-restaurant-html-template', 'offcut-portfolio-resume-html-template');
