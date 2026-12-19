-- Attach the uploaded zips (product-files/<product id>/<file>), only where the file really exists.
update public.products p
set file_name = f.file
from (values
  ('groundwork-construction-html-template', 'groundwork-html-template.zip'),
  ('mezzaluna-restaurant-html-template', 'mezzaluna-html-template.zip'),
  ('offcut-portfolio-resume-html-template', 'offcut-html-template.zip')
) as f (slug, file)
where p.slug = f.slug and p.file_name is null
  and exists (select 1 from storage.objects o where o.bucket_id = 'product-files' and o.name = p.id || '/' || f.file);
