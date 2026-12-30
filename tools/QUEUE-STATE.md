# Queue state for the photo expansion (v1.4)

Last updated: Wednesday, December 30, 2026, 2:00 PM EET.

## Where it stands
- 576 of 1500 dishes have a photo (422 of them AI-generated). Live: https://maytark9-web.github.io/wasafat-bayti/v14/
- 924 dishes still have no photo.
- Last batches pushed: batch 35 `04af160` (562), batch 36 `ad149d3` (576), cuisine-prompt fix `3992fda`.

## The limit that sets the pace
Image generation is capped at 210 images per day per account, resetting at the user's local midnight (Africa/Cairo). The day's allowance is spent as of 1:48 PM Dec 30. 924 remaining at 210/day is roughly 4.5 more days of generation.

## How to resume
1. `cd tools && SITE_ROOT=/workspace/wb python3 gennext.py 16` - writes `gen/next.json` and `gen/prompts/<id>.txt` from `gen/priority.json` minus dishes that already have a photo.
2. For each id except `qurs-aqili`: `tools image create --aspect-ratio 4:3 --output-filename <id>.png --prompt-file /workspace/wb/tools/gen/prompts/<id>.txt` (launch them async; a batch of 15 takes about 4 minutes end to end).
3. Inspect every PNG with `tools read` (5 per call) against that dish's own name, description and ingredients. Reject a wrong dish or cuisine, any text, watermark, logo, people or hands.
4. Write the accepted ids to `tools/gen/approved.json`, run `SITE_ROOT=/workspace/wb python3 apply.py` (patches the v14 data and page, the `wasafat-bayti.html` copy, and v13's `app.js`/`style.css`/`recipes.json`, then rebuilds the standalone file).
5. Commit, push with the deploy token, then verify live with a cache-buster: dish count, photo count, ai count, `https?://` count 0, and a few webp 200s. GitHub Pages can serve stale for a minute or more; the repo-side count is the truth.

Deploy token: read `/home/sandbox/.vault/github-deploy-token-78c715/{username,password}` at push time, never print or commit them, delete after push. Recreate with `tools vault write-file` if a fresh sandbox dropped them.

## Standing rules from the user
- No links to other sites anywhere on the site, photo credits included. Every image must need no attribution.
- Images are AI-generated where a real one is missing, and each one is checked against its subject.
- The 16 genuine public-domain photos that came with v1.3 must not be touched.
- Test end to end at phone width before calling anything done.
- Keep a restorable copy before design changes.

## Held back
- `qurs-aqili` is not to be generated or altered until the user decides: its recipe text describes a bread while the dish is a Kuwaiti sweet cake.
- The 920 unreferenced webp files (~29 MB, publicly downloadable, restorable from git) under `v14/images/` stay in place unless the user says delete.

## Prompt generator note
`gennext.py` maps Arabic cuisine names to English for the image prompt. It used to cover 20 cuisines and fall back to "Arab" for everything else, which made 808 of the 1500 dishes read "a traditional Arab main course". It now covers all 128 cuisines in the data and adds no cuisine word when one is unmapped. Keep that fix.
