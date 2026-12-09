# Soundr website

Static website for soundr.app. Plain HTML, CSS, JavaScript and bundled fonts. No package installation or build command is required.

## Connect the existing Netlify site

Connect this repository to the existing soundr.app site, not a new site.

- Production branch: `main`
- Base directory: repository root (leave blank)
- Build command: leave blank
- Publish directory: `public` (also set in `netlify.toml`)
- Enable automatic form detection in the Netlify Forms dashboard, then deploy.
- Preserve the existing custom domains and DNS. This setup does not require changing beta.soundr.app.
- The `public/_redirects` file preserves `/support` and `/support/` as 200 rewrites to the page's support section.

## Form activation

The launch configuration uses Netlify Forms on HTTPS soundr.app and www.soundr.app. Other hosts, including localhost and deploy previews, stay in preview mode and do not send submissions.

The `soundr-intake-mode` meta value in `public/index.html` is `netlify`. Set it to `preview` to disable browser submissions in a subsequent deployment.

Before declaring intake live, verify that Netlify detects the `soundr-interest` form and retains actual authorized test submissions for each path: `artist`, `label`, `remixer`, and `producer-dj-waitlist` (the visible DJ waitlist). Email, first name and last name are required. Label name is validated on the Labels path only; role and artist/DJ name are optional. Check these fields, the combined hidden `name`, and hidden audience/path values. Check the spam folder as well as accepted submissions. A browser success message alone does not establish receipt. Monday lead forwarding is not connected by this repository.

## Permanent Remix Invites (not activated by this change)

The first share path is `/remix-invite/be-good-matt-suave`. Share the canonical HTTPS soundr.app URL without a slash or query, only after launch approval. Netlify serves checked-in HTML for the canonical and trailing-slash URLs; unissued paths within `/remix-invite` return a scoped HTTP 404. Do not share the backing HTML path or the modal URL. Static Open Graph metadata advertises the track and inviter, and includes an image only when a verified cover has been supplied.

The landing's only primary action, **Request to join**, goes to `/remixer-intake?invite=be-good-matt-suave` and opens the real `soundr-interest` Remixers dialog. Unknown, missing or duplicate intake keys show an error and can never populate attribution. Requests are reviewed manually; the page and form do not promise admission, downloads, an account, or that a cycle is still accepting remixes.

The catalog emits the frozen attribution mapping in `public/index.html`. The first invitation and cycle keys are both `be-good-matt-suave`; its referral key is `matt-suave-be-good-invitation`. Matt Suave is the inviter; Be Good is the track. Caller-supplied artist, track, cycle or referral values are ignored. These are public attribution labels, not upstream IDs or proof of access. The visitor's optional `artist-name` remains separate. The five attribution fields and optional phone, Instagram, SoundCloud and note are declared in the existing static Netlify form. None are sent on an ordinary role path or after switching roles or closing and reopening the regular form.

### Add an issued cycle

1. Append one approved entry to `tools/remix-invites.json`: `slug`, `invitation`, `cycle`, `referral`, `artist` (inviter), and `track`. Use fresh, distinct keys across cycles, even for the same artist or track. Never delete or reassign a previously issued row. Keys are lowercase ASCII words separated by hyphens.
2. If authorized, add local raster cover and optional portrait files under `public/assets/remix-invite/`. Set the optional `cover` and `portrait` fields to their site-root paths. Use a share-sized square cover, check crop and readability, strip embedded metadata, and record the approver, source, applicable credit and file hashes in the approval record. Obtain permission for both website display and social previews. Do not publish signed URLs or hotlink DSP thumbnails. Omit unverified assets.
3. Generate with `node tools/remix-invites.cjs --against <last-issued-catalog-ref>` and verify with `node tools/remix-invites.cjs --check --against <last-issued-catalog-ref>`. Use a Git ref containing the last approved catalog, not the edited tree. The generator rejects issued identity changes, key collisions, missing media and unexpected old output. Review the manifest, static pages, route rules and intake mapping together. Commit those generated outputs with the manifest. No build command or new dependency is needed on Netlify.

### Launch checklist (separate authorization)

- Obtain the release artwork approved for this website and social preview, or get explicit approval to launch with the neutral fallback. The Workshop B lantern artwork is a sample; its portrait is not verified for web use. Morrison Media's Be Good release announcement confirms Matt Suave feat. VINCINT and points to press assets; a press download or DSP listing alone does not establish permission. Until verified, this candidate uses no cover, no portrait and no `og:image`. Portrait is optional. If artwork is added, review the new exact head and verify the served image and share metadata before distributing links.
- Review the exact candidate in a non-submitting Netlify deploy preview. Check the canonical and slash paths, actual HTTP 404 on unissued slugs, static share tags, support, and the actual CTA. Verify the preview form says nothing was sent or saved and makes no POST. Do not merge or share invitations until explicitly authorized.
- After the authorized production deployment, verify that `soundr-interest` is detected with all invite fields and the intended limited-access follow-up owner and retention policy are in place. Only with separate approval, submit a controlled test referral; verify the stored record and exact fields in Netlify (including spam review), verify ordinary intake carries no invite fields, and remove test records per the agreed policy. A browser confirmation or intercepted POST does not establish Netlify receipt or retention. No automatic forwarding is included.

## Publishing changes

Use a branch and pull request. Once Netlify is connected, updates merged to `main` trigger deployment automatically. Do not put credentials, private notes, or submitted personal data in this public repository.

## Local preview

Run `python3 -m http.server 8080 --directory public --bind 127.0.0.1` and open http://127.0.0.1:8080/. Font files and their licenses are included under `public/assets/fonts/`.

Python's static server does not interpret Netlify's `_redirects`. For the full local invite journey and status-code checks, use the focused route-aware browser suite below.

## Focused form checks

With an existing Playwright installation and its Chromium/WebKit browsers available, run `node tests/mobile-entry.cjs`, `node tests/intake.cjs` and `node tests/remix-invite.cjs`. Set `PLAYWRIGHT_MODULE` to the module path if it is not installed locally. Repeat with `BROWSER=webkit`. Allow at least 180 seconds per intake run because it exercises real browser timeout deadlines. These checks intercept all network traffic, including mocked form submissions. `EVIDENCE_DIR` optionally captures screenshots. The invite suite uses the real checked-in landing and form, reads `_redirects` in a local route adapter, and generates extra fixture cycles only in a temporary publish directory. This is not a hosted Netlify routing test.

The supplied four-door design uses a native dialog with in-modal audience switching. The checks cover actual focus, keyboard containment, close/return focus, scroll cleanup, required fields, payloads, error/retry handling and reduced-height reachability. Zoom remains enabled. Headless checks do not establish native iPhone keyboard, autofill toolbar or actual Safari focus-zoom acceptance; those require an on-device recheck.

The suites return a failing exit code when a required contract is not met. Regression checks cover stale success, error and cleanup after close/reopen (including a newer pending request), >=16px touch inputs, and unclipped modal tabs/labels at 320px. Request completions are bound to their original path and modal session. Closing does not establish that Netlify did not receive the original submission. Preserve the supplied design and obtain the author's approval of the repair scope and current PR head before merging; merging `main` publishes the website automatically.
