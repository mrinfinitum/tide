# social.frontierdrift.org: post approval

The owner reviews every social post here before it goes out. The social-media session adds drafts through the API.
The owner gets an email with one link, then accepts each post or rejects it with a change request. The app never
posts to any network: posting stays by hand (Claude in Chrome), and only after the exact version is approved.

Code: `src/lib/social/` (rules, hashing, storage), `src/app/api/social/` (API), `src/app/social/` (review pages),
`src/components/social/` (previews and buttons). Tables: `supabase/migrations/202701010029_social_review.sql`.

## What "approved" means

Each version of a post gets a **content hash**: SHA-256 over its media files' own hashes, sizes and alt text, every
caption, the YouTube title, the AI-label flag, the sources, the platforms and the planned time. It's computed by
`contentHash()` in `src/lib/social/content.ts`.

- An Accept counts for that one hash, and only while that version is the post's newest. A new version, or a later
  Reject, ends it.
- Decisions are only ever added, never changed. Each one stores the hash, the reviewer's account id and the time.
- Media files are stored under their own SHA-256 in a private R2 bucket, so a stored file can't change.

## Workflow for the social-media session

All calls send `Authorization: Bearer $SOCIAL_API_TOKEN` and JSON. The base URL is `https://social.frontierdrift.org`.

1. **Upload each file.** `POST /api/social/media` with `{"sha256", "mime", "bytes"}`. The answer holds
   `upload.url` and `upload.headers`: PUT the file there within 15 minutes, for example
   `curl -X PUT -H "Content-Type: image/jpeg" --data-binary @still.jpg "<upload.url>"`. Then call
   `POST /api/social/media/<sha256>/verify` with `{"mime"}`. The server re-hashes the file and reads its real width,
   height and duration. Use those values in the draft. Files take JPEG, PNG or MP4, up to 100 MB.
2. **Add the post.** `POST /api/social/posts` with `{"label", "content", "note"?}`. The content looks like this:

   ```json
   {
     "series": "2045",
     "placement": "feed",
     "platforms": ["instagram", "x"],
     "plannedAt": "2027-01-06T12:00:00-06:00",
     "captions": {"instagram": "…", "x": "…"},
     "media": [{"sha256": "…", "mime": "image/jpeg", "width": 1080, "height": 1350, "durationMs": null, "alt": "…"}],
     "aiLabel": true,
     "sources": []
   }
   ```

   - `series` is `2045`, `news` or `other`. `placement` is `feed`, `reel` or `story`.
   - Each target platform needs a caption (`instagram`, `x`, `facebook`, `youtube`).
   - A YouTube Short also needs `youtubeTitle`.
   - News sources are `{"title", "publisher", "url", "publishedAt", "accessedAt"?}`.

   The answer gives the `version` with its `contentHash` and the rule `flags` the owner will see.
3. **Send it for review.** `POST /api/social/batches` with `{"versionIds": [...]}`. This records the batch and emails
   the owner one link to review them all. It answers with `email`: `sent`, `not-configured`, `daily-limit` or `failed`.
4. **Read decisions.** `GET /api/social/decisions?since=<ISO time>` lists them oldest first. `stillCurrent: false`
   means a later decision or a newer version replaced it. `GET /api/social/posts` is the queue, and
   `GET /api/social/posts/<id>` is one post's full record.
5. **After a rejection.** Make the change, then `POST /api/social/posts/<id>/versions` with `{"content", "note"?}`.
   Send the new version in a batch (step 3), which emails the owner again.
6. **Right before posting.** Run `node scripts/social-check.ts draft.json <files…>` with `SOCIAL_API_TOKEN` set. It
   checks that the local files are the ones in the draft, then asks `GET /api/social/approvals/<hash>`. Post only on
   `APPROVED`, and post exactly that text and those files.
7. **After posting.** `POST /api/social/publications` with `{"versionId", "contentHash", "platform", "url"?}`. This is
   refused unless that hash is approved for that platform.

The rule flags are the playbook's standing rules:

- no hashtags
- no URLs in Instagram captions
- American spelling
- no AI wording
- alt text
- vertical 4:5 or 9:16 sizes
- Facebook gets no 2045 photos and no video
- AI label on 2045 images
- dated sources on news
- the 12 PM, 6 PM and Tue/Thu/Sat 9 AM Central cadence

They are warnings, not blocks: the owner decides.

## Setup (owner steps, not done yet)

Each step is the owner's to do or approve. Nothing here has been created.

1. **Resend**: done before this app. `send.frontierdrift.org` has been verified in the owner's Resend account since
   25 Dec 2026, with its records in Cloudflare, and open and click tracking are off. The app sends through the site's
   existing `RESEND_API_KEY` and `EMAIL_FROM` (an address at `send.frontierdrift.org`). Nothing new is needed here.
2. **Cloudflare R2**: turn on R2 (Cloudflare may ask for a card even on the free tier). Create a private bucket, for
   example `frontierdrift-social`, with no public access and no custom domain. Then make an R2 API token limited to
   that bucket, with Object Read & Write.
3. **Vercel environment variables** (Production):

   | Variable | Value |
   |---|---|
   | `SOCIAL_API_TOKEN` | a long random string, e.g. the output of `openssl rand -hex 32`, shared with the social-media session only |
   | `SOCIAL_REVIEW_EMAIL` | `social@frontierdrift.org` (owner's choice, 1 Jan 2027). It must exist in Proton Mail |
   | `SOCIAL_HOST` | `social.frontierdrift.org` |
   | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | from step 2 |
   | `RESEND_API_KEY`, `EMAIL_FROM` | reuse the site's values if Vercel already has them (the Resend key named "Frontierdrift"), else add them |

   Sign-in also needs the site's existing account variables (`ACCOUNTS_ENABLED`, `ACCOUNT_RATE_KEY`,
   `EMAIL_HASH_KEY`, `ADMIN_EMAILS`).
4. **Domain**: in Vercel, add `social.frontierdrift.org` to the `tide` project. In Cloudflare DNS, add the CNAME
   Vercel shows for `social`, set to DNS only (grey cloud).
   - If Cloudflare Turnstile is on for the sign-in forms, check that its widget allows the subdomain [verify].
5. **Database**: apply migration `202701010029_social_review.sql`. It adds six tables and changes nothing else.
   Rehearse it on the `tide-dev` Neon project first, then run it on production with the owner's OK.
6. **Sign in** at https://social.frontierdrift.org with the same Frontier Drift account that opens `/admin`. It takes
   a password and two-step code, or a passkey. Stay signed in for 90 days.

Cost: $0 within the free tiers (Resend: 3,000 emails/month and 100/day; R2: 10 GB-month with free egress; both read
1 Jan 2027). The app sends at most 20 review emails a day.
