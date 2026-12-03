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

## Invitation CTA integration (source candidate, not activated)

Keep `/remix-cycle-invite/be-good-matt-suave` as the invitation landing URL. Its layout is not in this repository; this candidate does not supply or select one. On either approved layout, use this same-site link for the explicit CTA:

```html
<a href="/remixer-intake?invite=be-good-matt-suave">Request to join</a>
```

Only that destination opens the existing `soundr-interest` dialog directly on Remixers. The landing URL, homepage and support paths do not auto-open it. `_redirects` rewrites the exact intake path and trailing-slash variant to `index.html`; query parameters are read by the page. An unknown, missing or duplicated invitation key shows an error without attributing a request. Visitors can still explicitly choose ordinary Remixers intake.

The frozen `INVITATIONS` mapping in `public/index.html` issues website-local attribution, not upstream database IDs: invitation and cycle key `be-good-matt-suave`, referral key `matt-suave-be-good-invitation`, referring artist `Matt Suave`, referring track `Be Good`. These values identify this invitation permanently, not whichever cycle is current later. Do not recycle them for a future cycle. Caller-supplied artist/track/cycle/referral query values are ignored. This public key is attribution only, not proof of identity, permission, admission or entitlement to stems. Any future backend must validate its own rights and map these website keys explicitly.

The visitor's optional `artist-name` remains separate. Invitation-only phone, Instagram, SoundCloud and note live under a compact optional disclosure. All added fields are declared statically in the same Netlify form, disabled and excluded from ordinary role payloads. Switching roles clears the invitation and optional fields, including when returning to Remixers. Closing or completing the dialog clears them too; reopening from a homepage door is ordinary intake. Following the explicit invitation link again starts a fresh attributed session. Existing required email/first-name/last-name validation, retry behavior and request-session isolation are reused.

Verification here uses only intercepted local browser traffic and synthetic values. It does not establish live Netlify detection/retention, CRM receipt or public availability. Remaining activation steps, outside this task: independent source review; attach the link to the chosen approved landing; authorize the normal publication process; confirm Netlify detects the added fields after deployment; separately authorize a controlled receipt/retention check. No CRM forwarding is added. This candidate must not be pushed, merged or deployed as part of its source-only review.

## Publishing changes

Use a branch and pull request. Once Netlify is connected, updates merged to `main` trigger deployment automatically. Do not put credentials, private notes, or submitted personal data in this public repository.

## Local preview

Run `python3 -m http.server 8080 --directory public --bind 127.0.0.1` and open http://127.0.0.1:8080/. Font files and their licenses are included under `public/assets/fonts/`.

## Focused form checks

With an existing Playwright installation and its Chromium/WebKit browsers available, run `node tests/mobile-entry.cjs` and `node tests/intake.cjs`. Set `PLAYWRIGHT_MODULE` to the module path if it is not installed locally. Repeat with `BROWSER=webkit`. These checks intercept all network traffic, including mocked form submissions. Optional `EVIDENCE_DIR` captures form screenshots.

The supplied four-door design uses a native dialog with in-modal audience switching. The checks cover actual focus, keyboard containment, close/return focus, scroll cleanup, required fields, payloads, error/retry handling and reduced-height reachability. Zoom remains enabled. Headless checks do not establish native iPhone keyboard, autofill toolbar or actual Safari focus-zoom acceptance; those require an on-device recheck.

The suites return a failing exit code when a required contract is not met. Regression checks cover stale success, error and cleanup after close/reopen (including a newer pending request), >=16px touch inputs, and unclipped modal tabs/labels at 320px. Request completions are bound to their original path and modal session. Closing does not establish that Netlify did not receive the original submission. Preserve the supplied design and obtain the author's approval of the repair scope and current PR head before merging; merging `main` publishes the website automatically.
