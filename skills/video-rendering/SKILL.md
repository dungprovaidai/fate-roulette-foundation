---
name: video-rendering
description: Implement and render a code-driven vertical animated video using the selected engine, including Remotion when requested.
---
# video-rendering

Read storyboard, audio cues and existing engine documentation. No engine is installed in this foundation. If implementation is requested, choose the user-specified stack, preserve existing project and use official Remotion agent skills if using Remotion (see ../../references/external-tools.md). Use frame-derived deterministic motion, reusable character rigs/scenes/effects, shared timing and asset references. Avoid frame-dependent randomness, network dependencies during rendering and unnecessary rebuilds. Preflight assets/fonts/audio, composition size, fps, exact total frame count and dependencies. Render short representative segments first, fix genuine defects, then render final MP4 with compatible video/audio codecs. Verify actual file with ffprobe and inspect output via video-qa. Return requested artifacts, not just source or a fake render claim.
