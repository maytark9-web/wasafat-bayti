# Handoff: dish photos for wasafat-bayti

State at handoff: Saturday 26 December 2026, ~7:12 PM Cairo (commit `c49ad91` on `main`).

## What the job is

Both site versions must carry a photo for every dish, with **zero outbound links anywhere** and no attribution requirement. Dishes that had a Wikimedia photo (which needs credit) lost it and get a generated image instead. Dishes with a genuine public-domain / CC0 photo keep it. Where no image exists and none can be generated, the dish ships without a photo.

**Do not invent recipe text, do not watermark, do not add source lines or credits.** Recipe text, search, filters, saved recipes and design stay byte-identical. The only things a batch may change are: `photo`, `ai` fields in the data, the new `.webp` files, and the AI label (already in place).

## Where things stand

| | photos | of | breakdown |
|---|---|---|---|
| v1.4 (`/v14/`) | 367 | 1500 | 213 AI + 154 original images from the user's own commit `1312d62` |
| v1.3 (`/v13/`) | 169 | 169 | 16 genuine public-domain + 153 AI (complete) |

- v1.3 is finished. Do not touch its 16 PD photos: dishes present in both versions keep their PD photo in v1.3.
- v1.4 has 1133 dishes still to do, in the order set by `tools/gen/priority.json`.
- Link scan on the live pages: 0 links to other websites. The only tolerated `http` strings are the SVG namespace inside v1.3's favicon data URI and the v14 CSP `http-equiv` meta.

## The daily cap

`tools image create` allows **210 images per day per user**, resetting at the user's local midnight (Africa/Cairo). Hitting it returns `daily image limit reached (210 per day)`. Plan batches around it, and leave the repo clean when you run out.

## Pipeline, exactly as run

Paths used by the previous run: repo clone at `/workspace/wasafat-bayti`, working dir `/workspace/imgwork`, generated PNGs landing in `/downloads/<id>.png`. The scripts now default to the repo layout instead: `SITE_ROOT` defaults to `/workspace/wasafat-bayti`, `GEN_DIR` defaults to `tools/gen` next to the script, so a fresh agent can run them straight from the clone.

```bash
# 1. pick the next dishes and write their prompts (skips any dish that already has a photo)
cd /workspace/wasafat-bayti/tools
python3 gennext.py 12          # prints "prepared 12 missing_total 1133" and the id | name | category list
                               # writes tools/gen/next.json and tools/gen/prompts/<id>.txt

# 2. generate, one call per id (4:3, fast tier is what produced the accepted images)
for id in $(python3 -c "import json;print(' '.join(x['id'] for x in json.load(open('gen/next.json'))))"); do
  tools image create --aspect-ratio 4:3 --prompt-file /workspace/wasafat-bayti/tools/gen/prompts/$id.txt \
    --output-filename $id.png --async h_$id
done
tools async wait h_<id1> h_<id2> ...        # every job must report done

# 3. inspect every PNG (see the check rule below), then record the accepted ones
#    tools/gen/approved.json is a flat {"<dish id>": "/downloads/<dish id>.png"} map
python3 apply.py                # prints "applied v14 N v13 M" and skips dishes that already have a photo

# 4. commit and push (token: see "Deploy" below)
```

`apply.py` converts each source PNG to `v14/images/<id>.webp` (900 px, quality 80), sets `photo: "images/<id>.webp"` and `ai: true` in the data block inside `v14/index.html`, mirrors that file to `v14/wasafat-bayti.html`, and does the same for v1.3 via `v13/recipes.json` + `v13/app.js` + `v13/wasafat-bayti.html` (standalone rebuilt by `rebuild_standalone.py`, which `apply.py` calls). It is idempotent: re-running with an already-applied map prints `applied v14 0 v13 0` and changes nothing.

`prep.py` built `priority.json` once from the original site dump (`cache/data.json`, not in this repo). You do not need it: `tools/gen/priority.json` is the finished order and is committed. Order rule: v1.3 dishes first, then Egyptian, Levantine, Gulf, Iraqi, North African cuisines, and within each cuisine breakfast/supper and main courses before grilled, starters, breads, seafood, sweets, drinks.

## Style prompt

`gennext.py` composes every prompt as: dish name + its own Arabic description + `traditional <cuisine> <category kind>` + the first six ingredients + one fixed style suffix. Two suffixes, chosen by category:

- food: `three-quarter overhead view, natural window light from the left, warm wooden table, matte ceramic plate, shallow depth of field, soft shadows, rich appetizing colors, editorial food photography, no text, no watermark, no logos, no people, no hands.`
- drinks (`مشروبات`): `eye-level view, tall clear glass on a warm wooden table, natural window light from the left, condensation on the glass, shallow depth of field, soft shadows, rich appetizing colors, editorial drink photography, no text, no watermark, no logos, no people, no hands.`

Keep the suffix identical across dishes so the grid looks coherent. Naming the dish and giving its own description and ingredients is what makes the model produce the right dish; a bare transliterated name gives vague results.

## Per-image check rule (non-negotiable)

Open **every** generated PNG with `tools read --file-path /downloads/<id>.png` (max 5 images per bash call; more returns nothing) and compare it with that dish's own recipe entry: the right dish, the right cuisine, the ingredients that define it, plausible plating. Reject and regenerate anything that comes back as a different dish or another country's version of it, and count it.

**Rejection log, all batches so far: 1 rejection in 214 generated images.**
- `moussaka` (batch 1): first render came back as Greek moussaka with a béchamel top; regenerated as the Egyptian home-style version with red tomato sauce and aubergine. Accepted on the second render.
- Batches 2-22: zero rejections.

Also drop a result that has text, a watermark, a logo, hands or people in it, or a dish with a clearly wrong ingredient set.

## AI label rule

Fixed wording, set by the user, live on recipe pages in both versions:

```
صورة توضيحية مولّدة بالذكاء الاصطناعي، مش صورة حقيقية للطبق.
```

- Recipe page only, small muted text under the image, **no link, no credit line**.
- **No marker on home-grid cards** - the user asked for that explicitly.
- `apply.py` inserts it once (guarded by a `d.ai` marker string) into both the recipe view and the print sheet, plus a `.note` CSS rule. If you ever change the wording, change it in `apply.py`'s `LABEL` constant.
- Any page text that names where photos came from must stay true as AI images accumulate. The v14 footer already says «صورة للطبق» rather than naming Wikimedia, for exactly this reason. Check footer/summary strings when a batch lands.

## Deploy

```bash
cd /workspace/wasafat-bayti
git add -A
git -c user.name="Instinct" -c user.email="instinct@localhost" commit -m "Batch N: AI photos for ..."
U="$(cat /home/sandbox/.vault/github-deploy-token-78c715/username)"
P="$(cat /home/sandbox/.vault/github-deploy-token-78c715/password)"
git push "https://${U}:${P}@github.com/maytark9-web/wasafat-bayti.git" HEAD:main
```

- The token lives in the user's vault as item `github-deploy-token-78c715` (fields `username` / `password`). **Never commit it, never print it, never paste it into a file in this repo.** The command above reads it at push time only.
- A packfile error on push is harmless; the push still lands. Confirm with `git log --oneline -1` and the push summary line.
- GitHub Pages can serve a stale copy for ~30-40 s after a push. Poll instead of trusting the first read.

## Verifying the live site

No browser needed; plain HTTPS with a cache-buster:

```python
import urllib.request, re, json, time
u = "https://maytark9-web.github.io/wasafat-bayti/v14/?cb=%d" % int(time.time()*1000)
h = urllib.request.urlopen(u, timeout=20).read().decode('utf-8')
print('photos', len(set(re.findall(r'images/[a-z0-9-]+\.webp', h))), 'links', len(re.findall(r'https?://', h)))
r = urllib.request.urlopen("https://maytark9-web.github.io/wasafat-bayti/v13/recipes.json?cb=%d" % int(time.time()*1000), timeout=20).read()
d = json.loads(r); ph = [x for x in d if x.get('image')]; ai = [x for x in ph if x.get('ai')]
print('v13', len(ph), 'ai', len(ai), 'pd', len(ph)-len(ai))
```

Loop until the v14 photo count rises; then the deploy is live. Expected after a clean 12-dish batch: v14 +12, v13 unchanged at 169 with 16 PD.

Recipe page URL shape for a screenshot: `https://maytark9-web.github.io/wasafat-bayti/v14/#/recipe/<id>`.

## Next twelve, already queued in `tools/gen/next.json`

`warak-enab-zeit`, `bagilla`, `nakhi`, `zurbian-mea`, `saleeg-mea`, `mbashour`, `mathloutha`, `mudhghout`, `muqalqal`, `mashkak`, `qurs-aqili`, `lahoh`

Their prompt files are already written under `tools/gen/prompts/`. Run `gennext.py 12` again only after this batch lands, to move on to the following twelve.

## Constraints, once more

1. Zero outbound links in both versions, always. Scan after every deploy.
2. Recipe text, search, filters and design untouched.
3. No watermark, no text, no logos, no people in generated images.
4. Never claim an AI image is a real photo; the label goes on the recipe page, not on the cards.
5. v1.3 keeps its 16 genuine public-domain photos.
6. Report honestly after each batch: how many landed, how many rejected and why, live counts, link scan.
