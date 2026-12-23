# Current Status

## Application

ATS Resume Builder is a React, TypeScript, Vite, Tailwind CSS, Supabase, and `@react-pdf/renderer` app.

## Persistence

- Real accounts authenticate with Supabase Auth.
- Real account resumes are saved in `public.resumes`.
- Account cover letters are saved separately in `public.cover_letters`. Guest letters stay in memory until logout or refresh.
- Row Level Security scopes every resume to the logged-in user.
- Guest mode is session-only and does not use Supabase or localStorage.
- Refreshing the browser clears guest progress.

## Database

For a new database, run both scripts in order in the Supabase SQL editor. Existing resume deployments only need the second script.

```text
supabase/schema.sql
supabase/cover_letters.sql
```

ERD:

```text
supabase/ERD.md
```

## Resume Storage

The app stores each resume as one document row with JSONB fields for editable sections:

- personal info
- work experience
- technical skills
- education
- projects
- certifications
- awards
- layout and PDF settings

This keeps autosave simple and avoids multi-table rewrites on every edit.

## Cover letters

Each letter stores its title, sender, recipient, date, role, company and body in a JSONB content field. The editor autosaves after 800 ms and saves pending edits before returning to the dashboard. The AI prompt stays in the editor until dismissed. The user copies it to an external tool and pastes the resulting body into the letter.

The preview generates a plain A4 PDF and one JPEG per page. Both download options use the latest completed preview.
