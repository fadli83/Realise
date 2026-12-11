# Fatih media: preview videos and project paper

## Preview video (landscape 1280x720)
- Playwright `recordVideo`, drive the app through every role, and record scene timestamps (`mark(i)`) so narration clips can be aligned.
- Voiceover: ElevenLabs `creative_generate_speech`, voice `FGr8QGkaG37Ub1YI8tEG` (Mike Mills, English male around 30s), model `eleven_v4`. Check voices with `creative_list_voices` before assuming. Poll `creative_get_flow_run_status` until complete, then download the mp3.
- The audio host `elevenlabsusercontent.com` is blocked by default: request it through `create_environment` (the user approves), and watch for typos in signed URLs.
- Mix with ffmpeg (`mix.sh`): place each clip at its scene start, normalise, keep peaks under -2 dB. Narration audibility cannot be verified by you, only levels and timing: say so.
- Verify frames with a contact sheet of the video and look for frames showing the wrong role.

## Vertical 9:16 (TikTok, Reels, Facebook)
- Record at a 540x960 viewport. Playwright pads it onto a grey 1080x1920 canvas, so **crop `crop=540:960:0:0` first**, then scale to 1080x1920 with lanczos and a light unsharp.
- Playwright's encoder keeps writing after the script exits: wait for the `ffmpeg-linux` process to end before converting.
- Keep to about 50 to 60 seconds, big captions, 5 to 7 scenes.

## Project paper PDF (A4, about 10 pages)
- Write a self-contained `paper/index.html` (Inter via `@font-face` from a local woff2, brand gradient, logo, screenshots at DSF 2), render with Playwright `page.pdf({format:'A4', printBackground:true, preferCSSPageSize:true})`.
- Structure: cover; executive summary and the ask; problem; solution with phone screenshots; dashboard; measurement framework with Built/Planned badges; behaviour and value; roadmap and pilot; risks and decisions; appendix and glossary.
- Rasterise with `pdftoppm -r 40` into a contact sheet and then one page at `-r 70` to catch overflow. Fix pages where a screenshot spills over the footer by removing or shrinking it.
- Label all numbers as sample data, never invent budgets, and keep the "not yet live" and "no sign-in" warnings.
- Do not commit `.mp4` files or the contact-sheet folder.
