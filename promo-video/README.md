# Ripple promo video

A 60-second promo of Ripple (1920×1080, 30 fps), built with [Remotion](https://www.remotion.dev) from real screenshots of the app. It covers the problem, the idea, the three roles, Maya's projects, dependencies and a new project, the time-off story (Umar asks, Rahul approves, Maya's plan flags it and tells her), and the assistant suggesting cover. Colours and type follow the client deck: paper `#F7F6F4`, ink `#1F1D1C`, red `#C8102E`, Public Sans.

All names, dates and figures are the app's synthetic demo data. Music: the instrumental opening of "Nothing Burns Like the Cold" (Snoh Aalegra ft. Vince Staples), looped; it is a commercial track the team supplied, not licensed for publishing, so keep the video to private or classroom use.

## Commands

```sh
npm ci
npm run dev                                         # Remotion Studio, to preview and adjust
npx remotion render RipplePromo out/ripple-promo.mp4   # renders into out/ (git-ignored)
cp out/ripple-promo.mp4 ripple-promo.mp4                # the finished copy kept with the project
```

The finished video is `ripple-promo.mp4` in this folder.

## How it is put together

| Path | What it holds |
|---|---|
| `src/RipplePromo.tsx` | The six scenes in order, the fades between them, the whooshes |
| `src/scenes/Titles.tsx` | Intro, problem, "What if…", outro (deck style) |
| `src/scenes/Product.tsx` | The walk-through: one camera, one cursor, the screenshots in order |
| `src/scenes/AssistantScene.tsx` | The chat and cover list lifted out of the Assistant tab |
| `src/components/` | App window and camera, cursor with trail and click ripple, captions, rings |
| `public/music/intro-loop.wav` | The first 8 bars (0–27.45 s, before any singing) looped twice with 80 ms crossfades |
| `public/shots/` | 2.5× screenshots of the app (3600×2250; full-page ones are taller) |
| `scripts/capture.mjs` | Re-takes every screenshot and records the boxes the cursor moves to |
| `scripts/assistant-answer.txt` | The assistant's reply shown in the video |

Every coordinate in a scene script is in the app's own CSS pixels (1440×900), so a moment is moved by editing one number in `CAM`, `CURSOR` or `SHOTS`.

## The assistant scene

The Assistant runs on the visitor's own model key, so the capture answers the chat request itself: the status reads "Connected · your key" (no model is named), and the reply in `scripts/assistant-answer.txt` was written from the facts the app sends the model, the same cover it computes in its "Over 1 FTE" list (Rahul Menon, Aisha Rahman, Ben Carter for Umar's 30 hours in the week of 12 Apr). To show a reply from a real model instead, ask the question in the app with a key, paste the answer into that file and run the capture again.

## Re-taking the screenshots

1. Reset the local database: `cd backend && .venv/bin/python -m app.cli reset`, then start the API on :8000.
2. Build the app and serve it without the dev toolbar: `cd ripple-ui && npm run build && npx vite preview --port 5177`.
3. From `ripple-ui/`, run the command at the top of `scripts/capture.mjs` (it drives Google Chrome through Playwright).
4. The capture approves a time-off request, so reset the database again afterwards.
