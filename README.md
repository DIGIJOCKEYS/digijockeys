# DigiJockeys

Company site for DigiJockeys (websites, design, academic support), with an admin panel and a link hub.

- Public site: `/`, `/services`, `/portfolio`, `/testimonials`, `/about`, `/contact`, plus five service pages with prices, a page per project, privacy and terms, in Indonesian and English, light and dark theme.
- Link hub: `/links` (WhatsApp, Instagram, YouTube, email, website…), counts visits and clicks.
- Admin: `/admin` (login at `/login`): services, package prices, portfolio, testimonials, pages (FAQ, privacy, terms), settings, link analytics and link management.

Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, shadcn/base-ui and Supabase.

## Setup

1. `npm install`
2. Create `.env` with:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   NEXT_PUBLIC_SITE_URL=https://digijockeys.com
   ```
3. In the Supabase SQL Editor run, in order:
   1. `supabase/migration.sql` (tables, storage, admin rules)
   2. `supabase/link-hub.sql` (link hub and its analytics; safe to run again)
   3. `supabase/site-content.sql` (project pages, FAQ, privacy, terms and package prices; safe to run again)
   4. `supabase/invoices.sql` (clients, bank accounts, invoices, payments; safe to run again)
   5. `supabase/finance.sql` (other income and expenses; safe to run again)
   6. `supabase/google-calendar.sql` (connection to the admin's Google Calendar; safe to run again)

   A database made before reviews waited for approval also needs `supabase/testimonials-review-first.sql` once, after the new website is live.
4. `npm run dev`, then open http://localhost:3000

## Scripts

- `npm run dev`: development server
- `npm run build` then `npm start`: production build
- `npm run lint`: ESLint
- `npm test`: checks of the invoice, finance and calendar logic
