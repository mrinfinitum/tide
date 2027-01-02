# social.frontierdrift.org: post approval

The owner reviews every social post here before it goes out. The social-media session adds drafts through the API.
The owner gets an email with one link, then accepts each post, rejects it with a change request, or rejects it
completely (the post is not to be posted in any version). The
owner can schedule an accepted Instagram picture, or an X post with its pictures or video, from the app, or post it at
once (below). Everything else is posted by hand (Claude in Chrome), and only after the exact version is approved.

Code: `src/lib/social/` (rules, hashing, storage), `src/app/api/social/` (API), `src/app/social/` (review pages),
`src/components/social/` (previews and buttons). Tables: `supabase/migrations/202701010029_social_review.sql`.

## What "approved" means

Each version of a post gets a **content hash**: SHA-256 over its media files' own hashes, sizes and alt text, every
caption, the YouTube title, the AI-label flag, the sources, the platforms and the planned time. It's computed by
`contentHash()` in `src/lib/social/content.ts`.

- An Accept counts for that one hash, and only while that version is the post's newest. A new version, or a later
  Reject, ends it.
- A post the owner sent back says **Not changed yet** until a newer version arrives, and accepting it as it is takes a
  second press. The server refuses an Accept on it without that.
- Decisions are only ever added, never changed. Each one stores the hash, the reviewer's account id and the time.
- **Edit copy** lets the owner change the words before accepting: each caption, the YouTube title and image alt text.
  Media, platforms, planned time, AI label and sources can't be edited there. Saving adds the edited copy as the next
  version, with the note "Edited by the owner in the review app from vN: …", and accepts that version in the same
  transaction. It's saved only while the version the owner was editing is still the newest.
- Media is stored in the database under the SHA-256 of the file that will be posted, and is never replaced. A still
  is stored whole, so the owner sees the exact file. A reel too large to send is stored as a light preview (a smaller
  clip or one frame). The approval still names the full reel's SHA-256, and `scripts/social-check.ts` refuses any file
  that doesn't match it. The app can't prove a preview was made from the full reel: that rests on the social-media
  session.

## Workflow for the social-media session

All calls send `Authorization: Bearer $SOCIAL_API_TOKEN`, and JSON except media uploads. The base URL is `https://social.frontierdrift.org`.

1. **Upload each file.** `POST /api/social/media?sha256=<SHA-256 of the file to be posted>` with the raw file as the
   body (Content-Type `image/jpeg`, `image/png` or `video/mp4`), at most 3 MB.
   - A file that fits (every still): send it as is. The server re-hashes it and reads its real type, width, height and
     duration.

     ```sh
     curl -H "Authorization: Bearer $SOCIAL_API_TOKEN" -H "Content-Type: image/jpeg" --data-binary @still.jpg \
       "$BASE/api/social/media?sha256=$(shasum -a 256 still.jpg | cut -c1-64)"
     ```
   - A reel over 3 MB: send a light preview clip and describe the full file with `mime`, `bytes`, `width`, `height`
     and `durationMs`. The clip must have the same shape and length (within half a second). One frame (a JPEG) is
     also accepted when motion doesn't matter. For example:

     ```sh
     ffmpeg -i reel.mp4 -vf scale=540:-2 -c:v libx264 -crf 30 -preset slow -c:a aac -b:a 64k -movflags +faststart preview.mp4
     curl -H "Authorization: Bearer $SOCIAL_API_TOKEN" -H "Content-Type: video/mp4" --data-binary @preview.mp4 \
       "$BASE/api/social/media?sha256=<reel's SHA-256>&mime=video/mp4&bytes=<reel's size>&width=1080&height=1920&durationMs=<reel's length>"
     ```
   Use the returned `media` values in the draft. A file already stored under that SHA-256 is never replaced.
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
5. **After a rejection.** A `reject` decision carries a change request: make the change, then
   `POST /api/social/posts/<id>/versions` with `{"content", "note"?}` and send the new version in a batch (step 3),
   which emails the owner again. A `drop` decision ("Reject completely", post state `rejected`, reason optional)
   means the post is not to be posted at all: make no new version unless the owner asks for one.
   **Withdraw** a post when what it was made for is gone, for example its booking was deleted:
   `POST /api/social/posts/<id>/withdraw` with `{"reason": "...", "versionId"?: "<newest version id>"}`. Nothing is
   deleted. The post leaves the owner's open queue (it's listed under "Withdrawn"), any approval of it ends, and the
   owner can't decide on it. A post already posted can't be withdrawn (409): take it down on the platform and mark it
   removed on the Posted page instead. To bring a withdrawn post back, add a new version and send it for review.
6. **Right before posting.** Run `node scripts/social-check.ts draft.json <files…>` with `SOCIAL_API_TOKEN` set. It
   checks that the local files are the ones in the draft, then asks `GET /api/social/approvals/<hash>`. Post only on
   `APPROVED`, and post exactly that text and those files. If the owner edited the copy, the check answers
   `NOT APPROVED` for the draft as it was, prints the accepted text and writes it to `<draft>.approved.json`: post
   that text, and run the check again on that file. (The API gives the same as `replacedBy` on
   `GET /api/social/approvals/<old hash>`, with `ownerEdit: true`.) Never post the old copy. If it prints
   `ALREADY POSTED on …` or `SCHEDULED BY THE OWNER on …` for Instagram or X, the app handles it on that platform: don't
   post or book it there, and delete any booking of it. The other platforms are still yours. (The API gives this as
   `app.instagram` and `app.x`, each with `scheduledAt` and `postingNow`.)
   For a reel that goes to X, also run `node scripts/social-upload-video.ts reel.mp4` once its preview is uploaded: the
   app can post only files it holds in full.
7. **After posting.** `POST /api/social/publications` with `{"versionId", "contentHash", "platform", "url", "postedAt"}`. This is
   refused unless that hash is approved for that platform. With the link, the post also appears on the Live posts page.
   `postedAt` is when it went live, with a time zone (`2027-01-02T09:00:00-06:00`). An X link carries its own time.
   Without one, the time of the report is used. Sending the same link again with `postedAt` corrects the time.

## Posted overview

`/posted` (social.frontierdrift.org/posted) shows everything posted on Instagram, X, Facebook and YouTube: counts per
platform, then one row per day (US Central), newest first, with a column per platform. Each post links to the live post.
The Grid view (`/posted?view=grid`) shows the same posts as small 4:5 pictures, newest first, so they can be lined up.
With one platform picked it is three across, like that platform's profile. Pictures come from `mediaSha256`: a post
with none shows its title instead. For imported posts, upload a small copy (a few hundred pixels wide is enough) of the
picture as it appears on the live post, and send its hash with the import.
Records are kept in `social_posted` (migration `202701010030_social_posted.sql`). A post taken down is marked with
`removedAt`, never deleted.

- Posts made through the app are added by step 7 above.
- Posts made before the app, or outside it, are imported with `POST /api/social/posted`:

  ```json
  {"posts": [{"platform": "instagram", "url": "https://www.instagram.com/p/…/", "postedOn": "2026-12-25",
              "postedAt": null, "label": "About", "kind": "carousel", "series": "other",
              "caption": "…", "aiLabel": false, "mediaSha256": null, "removedAt": null}]}
  ```

  `kind` is post, carousel, reel, story, short, reply or text. `postedOn` is the US Central date, and `postedAt` is set
  only when the exact time is known. An X post's time can be read from its id (`xPostTime()` in
  `src/lib/social/posted.ts`). `mediaSha256` must name a file already uploaded with `POST /api/social/media`. Sending a
  URL again updates that imported post. Posts the app recorded are not changed. `GET /api/social/posted` lists them all.

### Deleting a live post

The page is titled **Live posts**. Each live post has **Delete**, which asks the owner once more. Only the signed-in owner
can use it. The choice is kept in `social_takedowns` (migration 202701020036).

- An Instagram post is deleted right away when the key has `instagram_manage_contents`. It can't be undone.
- Any other post, or one Instagram refuses, waits for the social-media session to delete it by hand. Until then the
  owner can cancel.
- **For the session:** `GET /api/social/takedowns` lists what is still up. Read it right before deleting, since the owner
  may have canceled. Then `POST /api/social/takedowns` with `{"id", "result": "done"}` once it is down, which marks the
  post removed, or `{"id", "result": "problem", "detail": "why"}`, which the owner sees. Delete only what is listed.

Code: `src/lib/social/meta-delete.ts` and `src/app/social/takedown-actions.ts`.

## Live on Meta (read only)

`/meta` (social.frontierdrift.org/meta) and `GET /api/social/meta` show what Meta itself reports for the Facebook Page
and its Instagram account: live posts, scheduled Facebook posts, Instagram's AI label and the key's permissions. The code
is `src/lib/social/meta.ts`. It only makes GET requests, with `META_PUBLISH_TOKEN`.
Each post's picture comes through `/api/social/meta/picture`, which takes only addresses on Meta's own picture servers and
sends a small copy to the signed-in owner. Meta's addresses run out, so don't store them.

## Publishing Instagram pictures from the app

An accepted feed post with JPEG pictures shows **Publish to Instagram** on its own page (`/posts/<id>`). Only the
signed-in owner can use it: there is no API for it.

- **Schedule it** (the main option) sends it at its planned time. Vercel calls `/api/jobs/social-publish` on the hour,
  8 AM to 9 PM US Central (`schedules` in `vercel.json`, a Vercel beta feature), and on the free plan starts it up to 15
  minutes late. A planned time between hours goes out on the next hour. A missed run is caught up by the next one, but
  nothing goes out more than 3 hours late. **Cancel schedule** works until it starts. A newer version, a Reject or a
  withdrawal also stops it.
- **Post it now instead** is a separate option for right away.

Code: `src/lib/social/publish.ts` (checks and records), `meta-publish.ts` (Meta's API), `publish-times.ts`, and
`src/app/social/publish-actions.ts` (the buttons). Table: `social_publish_attempts` (migration 202701020034).

- It sends the accepted Instagram caption, pictures and alt text, and sets Instagram's AI label when the version has it
  on. It then records the publication and the Posted entry, as step 7 does.
- Against posting twice: the owner confirms there is no Business Suite booking (the app can't see those), a live post
  with the same caption stops it, and a unique index allows one scheduled, running or finished try per post.
- The queue page lists what is scheduled and what failed in the last 7 days. No email is sent about a failure.
- When Meta gives no clear answer, the post stays reserved. The next hourly run, or **Check what happened**, settles it by
  reading only.
- Meta fetches each picture from a signed link that lasts one hour (`src/lib/social/media-link.ts`).
- Instagram reels and stories, Facebook and YouTube are still posted by hand.

## Publishing to X from the app

Once the owner has connected X (Setup, step 6), an accepted post planned for X shows **Publish to X** on its page, next to
Instagram's. It works the same way: **Schedule it** first, **Post it now instead** as a separate choice, the same hourly
run, the same protection against posting twice. X has no scheduling field in its API, so the app holds the post until its
time. Nothing shows while X is not connected, or its tables are missing.

- It sends the accepted X words, up to 4 pictures with their alt text, or one video, and sets `made_with_ai` when the
  version has the AI label on.
- Before posting it looks at the account for a post with the same words, and stops if there is one.
- If X gives no clear answer, the app looks for the post on the account instead of sending again. A post that can't be
  settled stays reserved until the next run, or **Check what happened**.
- An X post with a link or a bare web address (Nippon.com counts) can't go out from the app, and is flagged in review. X
  charges $0.20 for a post with a link and $0.015 without (owner: no links, 2 Jan 2027).
- **Video.** The app normally keeps only a small preview of a reel. To post one to X it needs the exact file, sent in
  parts of 3 MB with `scripts/social-upload-video.ts`. It is stored only when its SHA-256 matches the accepted version, and
  checked again as it is sent. X's documents give 1280×1024 as the largest video in one place and 1080p for subscribers in
  another, so whether X takes a 1080×1920 reel this way is not known until the first one. If X refuses it, nothing is
  posted and the page says why.

Code: `src/lib/social/x-api.ts` (requests), `x-auth.ts` and `x-connection.ts` (sign-in and renewal), `x-publish.ts`,
`x-live.ts`, `x-store.ts`. Tables: migration 202701020035.

## Live on X

`/x` (social.frontierdrift.org/x) shows what is live on @frontier_drift, with a small picture of each post, and is where
the owner connects or disconnects X. `GET /api/social/x` gives the social-media session the same list. X charges for each
post read, so posts are read once, stored in `social_x_posts` and shown from there. The hourly run asks only for newer
ones. A deleted post stays listed until **Check every post again**, which reads them all and shows its cost first. X
doesn't report the AI label here, or posts scheduled by hand on X.

The rule flags are the playbook's standing rules:

- caption length, counting spaces and line breaks (owner, 2 Jan 2027): X 280, Instagram 125, Facebook 125 (Meta's
  primary-text spec), YouTube title 100 and YouTube description 280
- no hashtags
- no URLs in Instagram captions
- no links or bare web addresses in X posts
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
2. **Vercel environment variables** (Production). `SOCIAL_HOST` and `SOCIAL_REVIEW_EMAIL` were added 1 Jan 2027 (Config),
   and the Resend and sign-in variables were already there. `SOCIAL_API_TOKEN` is the owner's to add as a Secret: the
   same value goes in `~/.config/frontierdrift/social-api-token` (mode 600) for the social-media session.

   | Variable | Value |
   |---|---|
   | `SOCIAL_API_TOKEN` | a long random string, e.g. the output of `openssl rand -hex 32`, shared with the social-media session only |
   | `SOCIAL_REVIEW_EMAIL` | `social@frontierdrift.org` (owner's choice, 1 Jan 2027). It must exist in Proton Mail |
   | `SOCIAL_HOST` | `social.frontierdrift.org` |
   | `RESEND_API_KEY`, `EMAIL_FROM` | reuse the site's values if Vercel already has them (the Resend key named "Frontierdrift"), else add them |

   Sign-in also needs the site's existing account variables (`ACCOUNTS_ENABLED`, `ACCOUNT_RATE_KEY`,
   `EMAIL_HASH_KEY`, `ADMIN_EMAILS`).
3. **Domain**: done 1 Jan 2027. `social.frontierdrift.org` is on the `tide` project (Vercel team NSoul, Production), and
   Cloudflare (the login that holds frontierdrift.org, not The Dog Park Company) has `CNAME social ->
   e70cff576d8c6643.vercel-dns-017.com`, DNS only, the same target as `www`. Vercel shows it as a valid configuration.
   - If Cloudflare Turnstile is on for the sign-in forms, check that its widget allows the subdomain [verify].
4. **Database**: apply migration `202701010029_social_review.sql`. It adds seven tables and changes nothing else.
   Rehearse it on the `tide-dev` Neon project first, then run it on production with the owner's OK.
5. **Sign in** at https://social.frontierdrift.org with the same Frontier Drift account that opens `/admin`. It takes
   a password and two-step code, or a passkey. Stay signed in for 90 days.
6. **X** (done only when the owner wants it). Everything in this step is the owner's: the sign-up, X's terms, the card and
   the keys. Keys go only in Vercel, never in chat.
   1. Apply migration `202701020035_social_x.sql`. It adds four tables and lets `social_publish_attempts` hold X tries.
   2. At the X developer console, signed in as @frontier_drift, create an app. Set it to **Web App** (a confidential
      client) with **Read and write**, and give it exactly this callback address:
      `https://social.frontierdrift.org/api/social/x/callback`
   3. In Vercel (Production, as Secrets) add the app's OAuth 2.0 client id as `X_CLIENT_ID` and its client secret as
      `X_CLIENT_SECRET`, then redeploy. The other keys X shows (API key, bearer token, access token) are not used.
   4. On social.frontierdrift.org/x press **Connect X**. The app accepts only @frontier_drift. X's sign-in tokens are kept
      in the database, encrypted with a key made from `EMAIL_HASH_KEY`: changing that key means connecting again.

Cost of X, from its price list on 2 Jan 2027: $0.015 a post, $0.005 per picture's alt text, $0.001 per own post read and
$0.005 per picture read. Full-size reels also take space in Neon ($0.35 per GB a month).

Cost: $0 for Resend within its free tier (3,000 emails/month and 100/day, read 1 Jan 2027). Media adds a few MB a day
to Neon storage: a still is under 1 MB and a preview clip 1 to 2 MB. The app sends at most 20 review emails a day.
