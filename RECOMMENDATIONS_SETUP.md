# Community book and film recommendations

The Fun Corner page includes a recommendation form and an approved-recommendations wall. The site is hosted on GitHub Pages, so a hosted database is needed for submissions to be shared across visitors. This integration uses Supabase.

## 1. Create a Supabase project

1. Create a project at [Supabase](https://supabase.com/).
2. Open the project's **SQL Editor**.
3. Run the complete SQL in [supabase/recommendations.sql](supabase/recommendations.sql).
4. Confirm that the `public.recommendations` table exists and Row Level Security is enabled.

The SQL creates a table with these fields:

| Field | Purpose |
|---|---|
| `kind` | `book` or `movie` |
| `title` | Recommended title |
| `creator` | Author or director (optional) |
| `submitted_by` | Name or username supplied by the visitor |
| `note` | Why they recommend it (optional) |
| `status` | `pending`, `approved`, or `rejected` |
| `created_at` | Submission timestamp |

New submissions default to `pending`. The public page can read only approved rows. The anonymous role cannot approve, edit, or delete recommendations.

## 2. Connect the GitHub Pages frontend

1. In the Supabase project, open **Project Settings → API Keys** (or the project's Connect dialog).
2. Copy the **Project URL**.
3. Copy the **Publishable key** (`sb_publishable_...`). A legacy `anon` key also works.
4. Edit [recommendations-config.js](recommendations-config.js) and fill in the two blank values:

```js
window.RECOMMENDATION_CONFIG = {
  projectUrl: "https://YOUR_PROJECT_REF.supabase.co",
  publishableKey: "sb_publishable_YOUR_PUBLIC_KEY"
};
```

5. Commit and deploy the change to GitHub Pages.

The publishable key is designed for browser applications and is visible to site visitors. It is safe to expose only because the database has the RLS policies and restricted grants created by the supplied SQL.

**Never put a Supabase secret key (`sb_secret_...`) or legacy `service_role` key in the website, README, or any other public file.** Those keys bypass Row Level Security.

## 3. Review and approve recommendations

Open the Supabase **Table Editor → public.recommendations** table.

- Review new rows with status `pending`.
- Change a row's status to `approved` to publish it on the page.
- Change a row's status to `rejected` to keep it off the public wall.

Only approved rows are returned by the public page. Do not approve content until you have reviewed it.

You can also review pending submissions in the SQL Editor:

```sql
select id, kind, title, creator, submitted_by, note, created_at
from public.recommendations
where status = 'pending'
order by created_at desc;
```

Approve one submission by its UUID:

```sql
update public.recommendations
set status = 'approved'
where id = 'PASTE-RECOMMENDATION-UUID-HERE'
  and status = 'pending';
```

Reject one submission:

```sql
update public.recommendations
set status = 'rejected'
where id = 'PASTE-RECOMMENDATION-UUID-HERE'
  and status = 'pending';
```

These approval actions should be performed from the authenticated Supabase dashboard, not from the public website.

## 4. Test the full flow

1. Open the deployed Fun Corner page.
2. Submit a test book or movie recommendation.
3. Confirm the form says the recommendation is waiting for review.
4. Confirm the new row is `pending` in Supabase and does not appear publicly.
5. Change its status to `approved`.
6. Refresh the Fun Corner page and confirm it appears on the community shelf.

## Abuse prevention and privacy notes

- The form has browser-side field limits and a hidden honeypot field. These are basic friction, not a substitute for robust bot protection.
- Before promoting the form widely, consider adding a CAPTCHA/Turnstile check or routing submissions through a Supabase Edge Function with rate limiting.
- The visitor-provided name or username is not verified; it is displayed as supplied.
- Do not request or display email addresses or other personal information through this public form.
- If you receive spam, reject the rows in Supabase. The RLS policy keeps rejected and pending rows private from public reads.

## If the wall is not connected yet

With the configuration values blank, the form is intentionally disabled and displays setup instructions. The existing page remains usable, but shared recommendations will not be saved or displayed until the Supabase project is configured.
