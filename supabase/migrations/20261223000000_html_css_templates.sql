-- HTML & CSS Templates: 3 products, added as drafts. The zip files are uploaded to the private
-- product-files bucket separately. Re-running is safe (existing slugs are left alone).
insert into public.products
  (slug, title, short_description, description, category, subcategory, product_type, industries, tags, price, currency,
   thumbnail_url, gallery, demo_url, seller_name, status)
values
  ('groundwork-construction-html-template', 'Groundwork - Construction Company HTML Template',
   'Five-page HTML and CSS website for builders, contractors and trades, with a project filter and quote form.',
   $d$A complete website for a construction company, builder or trade business. The line-drawn buildings are part of the design, so it looks finished before you have a single photo.

What's included:
- 5 pages: home, services, projects, about and quote request
- 6 building illustrations plus the large street drawing, as editable SVG
- Project gallery with a working filter (homes, commercial, public)
- Question and answer section, process steps and team section
- Documentation and licence

Good to know:
- Plain HTML, CSS and a small JavaScript file. Nothing to install
- Works on phones, tablets and desktops
- Change all colours from one place at the top of the stylesheet
- Fonts are included and load from your own site
- The form needs a form service or your own script to send email. The documentation explains how

Licence: one website for you or for one client.$d$,
   'website-development', 'html-css-templates', 'template', array['corporate']::text[],
   array['html template', 'css template', 'construction', 'builder', 'contractor', 'responsive']::text[], 29, 'USD',
   'https://aeseller.com/store-covers/groundwork-construction-html-template.webp',
   array['https://aeseller.com/store-covers/groundwork-construction-html-template-projects.webp', 'https://aeseller.com/store-covers/groundwork-construction-html-template-services.webp']::text[],
   'https://aeseller.com/demos/groundwork', 'AE Seller', 'draft'),

  ('mezzaluna-restaurant-html-template', 'Mezzaluna - Restaurant HTML Template',
   'Four-page HTML and CSS restaurant website with a full menu, table booking form and original food illustrations.',
   $d$A warm, colourful website for a restaurant, cafe, pizzeria or wine bar, with original cut-paper food illustrations.

What's included:
- 4 pages: home, menu, our kitchen and table booking
- Menu layout with prices and vegetarian and vegan marks
- Booking form with date, time and number of guests
- 4 food illustrations as editable SVG
- Documentation and licence

Good to know:
- Plain HTML, CSS and a small JavaScript file. Nothing to install
- Works on phones, tablets and desktops
- Change all colours and fonts from one place at the top of the stylesheet
- Fonts are included and load from your own site
- The booking form needs a form service or your own script to send requests. The documentation explains how

Licence: one website for you or for one client.$d$,
   'website-development', 'html-css-templates', 'template', array['corporate', 'ecommerce']::text[],
   array['html template', 'css template', 'restaurant', 'cafe', 'food', 'menu', 'responsive']::text[], 24, 'USD',
   'https://aeseller.com/store-covers/mezzaluna-restaurant-html-template.webp',
   array['https://aeseller.com/store-covers/mezzaluna-restaurant-html-template-menu.webp', 'https://aeseller.com/store-covers/mezzaluna-restaurant-html-template-book.webp']::text[],
   'https://aeseller.com/demos/mezzaluna', 'AE Seller', 'draft'),

  ('offcut-portfolio-resume-html-template', 'Offcut - Portfolio & Resume HTML Template',
   'Four-page HTML and CSS portfolio for designers, developers and freelancers, with dark mode and a printable resume.',
   $d$A bold, simple portfolio for designers, developers and freelancers. Your work gets the space, and your resume is built in.

What's included:
- 4 pages: work, case study, resume and contact
- Light and dark mode that follows the visitor's system and has a switch
- Resume page that prints, or saves as PDF, as a clean CV
- Case study page with writing prompts, ready to copy for each project
- Documentation and licence

Good to know:
- Plain HTML, CSS and a small JavaScript file. Nothing to install
- Works on phones, tablets and desktops
- Change all colours from one place at the top of the stylesheet
- The font is included and loads from your own site
- The contact form needs a form service or your own script to send email. The documentation explains how

Licence: one website for you or for one client.$d$,
   'website-development', 'html-css-templates', 'template', array['corporate', 'saas']::text[],
   array['html template', 'css template', 'portfolio', 'resume', 'cv', 'freelancer', 'dark mode']::text[], 19, 'USD',
   'https://aeseller.com/store-covers/offcut-portfolio-resume-html-template.webp',
   array['https://aeseller.com/store-covers/offcut-portfolio-resume-html-template-project.webp', 'https://aeseller.com/store-covers/offcut-portfolio-resume-html-template-resume.webp', 'https://aeseller.com/store-covers/offcut-portfolio-resume-html-template-dark.webp']::text[],
   'https://aeseller.com/demos/offcut', 'AE Seller', 'draft')
on conflict (slug) do nothing;
