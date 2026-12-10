# Showcase v1 — QA notes (not an official episode; nothing marked rendered/published in data/)
Verified on the actual file `fate-roulette-showcase-v1.mp4` (ffprobe): H.264 1080x1920 @ 30 fps, 2670 frames = 89.0 s, AAC stereo 48 kHz.
Frames inspected from the encoded video: opening, both wheels (spin + landing), reveal, alley, forest, temple combat (contact frames), cliffhanger, ending. Iterations fixed: vignette dimming headings, subtitle/character overlap (ground line raised), off-screen serpent, strike arc pointing at floor, camera exposing edges.
NOT verified / known limits (disclosed):
- Audio was NOT listened to. Only generation and encoding were checked (AAC stream present, cues derived from wheel pegs/footfalls/contact frames).
- No narration/dialogue audio exists (no TTS available); subtitles are Vietnamese, timing flagged `draft`, `audio: null`.
- No character has an approved portrait or published appearance, so both wheels show silhouettes. Portrait rendering was verified only via the TEST FIXTURE (`WheelLabFixture`, placeholder art) and unit tests.
- Viewer design is a provisional rig, not an approved canonical design; warden/serpent/wraith are generic stand-ins, not registry characters.
- Serpent is small in frame in the forest/cliffhanger shots; wraith tatters are simple. Candidates for the next iteration.
- Frames were not reviewed on a physical phone. Rendered in a 2-core/1 GB sandbox (~22 min).
