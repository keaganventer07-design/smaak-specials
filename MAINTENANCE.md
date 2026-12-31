# Keeping Smaak fresh

## How freshness works without anyone touching it

- **Expiry is automatic.** A special with an `until` date disappears from listings the day after, in the browser, even if nobody rebuilds the site. The next build moves it to the archive.
- **Labels age automatically.** “Verified” turns into “Recently listed” after 30 days and “Check before you go” after 60 days unless re-checked. Old information can't masquerade as fresh.
- **Public holidays** are in `data/areas.js` (through 2027). Add 2028 dates before the end of 2027.
- **Bad data can't ship.** Cloudflare runs `npm run build`, which validates the data before building. Any validation error (unknown venue, malformed time, missing source, coordinates outside the region, duplicate) fails the deploy and the previous version stays live.
- **History is kept.** Every data change is a git commit; `data/changelog.json` records what changed in plain English; old ids are never reused.

## The scheduled research run

A Claude Code routine runs **daily at 05:00 SAST** against this repository:

1. **Every day:** research one slice of the map (rotating through all 27 areas in `data/areas.js`, Garden Route towns included, so each gets visited at least every ~10 days: do every area whose position in the list, counting from 0, has the same last digit as the day of the year), plus re-check the 15 specials with the oldest `checked` dates, starting with venues' own websites/menus/Instagram/booking pages.
2. Edit `data/*.js`: add new specials, update prices/times, set `until` on ended deals, update `checked` dates on sources that still show the deal, add `note` where sources conflict. Never invent fields.
3. Run `npm test`. If it fails, fix the data or drop the change. Never weaken validation to get green.
4. Run `npm run release-notes` and commit to the **`data-refresh`** branch, keeping one pull request open against `main`. Cloudflare builds a preview for it.
5. **Every day:** if the pull request's checks pass, squash-merge it into `main`. Cloudflare then publishes the changes. If checks fail, leave it open and say why in the PR.

So research happens daily and validated changes go live the same day. Interrupted runs lose nothing: work sits on the branch until the next run picks it up, and `main` only changes through a passing merge.

### Running it by hand

Ask Claude in the project: *“Run the Smaak data refresh for Sea Point and Green Point”* (or any area), or edit `data/*.js` yourself and run:

```bash
npm test                  # must pass
npm run release-notes     # writes the changelog entry
git commit -am "Data: …" && git push
```

### Cost and switching it off

Each run uses Claude usage on your plan; a daily run is roughly the cost of one medium research conversation. To reduce cost, change the routine to Mon/Wed/Fri, or pause it in Claude's scheduled tasks. The site keeps working (and keeps expiring old deals) with no runs at all; it just stops gaining new ones.

## Unconfirmed deals (`tip`)

Keagan wants Garden Route deals listed even when they can't be confirmed online, as long as the reader is told plainly. Those carry a `tip` and show as “Unconfirmed”.

- Only list one when there is a real lead: a post, a poster, an article. Never guess a deal into existence.
- Write the `tip` like you'd tell a friend: where we saw it and what might have changed. Two or three plain sentences, each one worded differently. No footnote style, no template.
- When an area comes round, look for fresh evidence. Confirmed again (a dated source under 60 days old that shows the deal): remove the `tip` and update the source. Found to be over: set `until` and say so in the `note`. Nothing new: leave it, unless the lead is over a year old, then end it.
- A normal Garden Route deal whose newest source passes 60 days shows “Check before you go” by itself. It doesn't need a `tip`.
- Garden Route sources that work: venue pages on foodyas.com (copies of their Facebook posts with dates), georgenow.co.za/deals, restaurants.co.za venue pages, food-blog.co.za/gardenroute, plett-tourism.co.za/specials-guide, and the venues' own sites. LiveSpecials doesn't cover the region.

## Research checklist for each special

- Is the source dated and recent? Prefer the venue's own site, menu PDF, Instagram/Facebook post or DinePlan listing.
- Which **branch**? A national promotion is only listed for branches a source names.
- Price, what it serves, inclusions, days, times, start/end dates, booking, eligibility, exclusions (public holidays!).
- Where sources disagree, use the venue's own figure and add a `note`.
- Coordinates: use the street address; if you can only place it in the suburb, set `pin: 'area'`.

## Known gaps to work on

- Many listings rely on directories (LiveSpecials, Secret Cape Town, The Happy Hours). Upgrading them to venue-verified is the single biggest quality win.
- Photos: every special shows its food or drink. `src/lib/special-photos.js` maps each special id to a photo in `public/photos/specials/` (WebP, at most 1200px wide); venue photos are in `src/lib/photos.js`. When you add a special, add its photo too: the venue's own photo of that dish or drink from its website or booking page if there is one; otherwise a real photo of the same kind of dish or drink from another restaurant's page or Wikimedia Commons, marked `similar: true`. Credit each one and link its source. No illustrations, AI images, logos or posters. Until a new special has its own entry, the card borrows a photo of the same kind of food or drink by tag (`photoOf` in `src/ui/render.js`).
- Some venue pins are approximate (dashed on the map).
