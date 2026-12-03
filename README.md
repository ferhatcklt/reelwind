# Reelwind

A Chrome extension that adds the video controls Instagram's web app is missing: a seek bar, skip buttons, a volume slider that goes up to **300%**, mute and playback speed. It works on Reels, Stories and feed videos, and remembers your settings across browser restarts.

[Türkçe](README.tr.md)

<!-- Add a screenshot or GIF here, e.g. ![Reelwind on a Reel](docs/demo.gif) -->

## Features

- **Seek bar** with current time and duration: jump to any point of a Reel or Story
- **Skip back / forward** by 2, 5 or 10 seconds
- **Volume up to 300%** using the Web Audio API, plus mute
- **Playback speed** from 0.5x to 2x
- **Remembers settings** (volume, mute, speed) for every video and after the browser is restarted
- **Keyboard shortcuts** that don't clash with Instagram's own arrow-key navigation
- Settings popup: default volume, maximum boost, skip step, bar position (top / bottom of the video)
- Light / dark popup, no tracking, no network requests

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Shift` + `←` / `→` | Skip back / forward |
| `Shift` + `↑` / `↓` | Volume up / down by 10% |
| `Shift` + `M` | Mute / unmute |
| `Shift` + `K` | Play / pause |
| `Shift` + `.` | Change speed |
| Mouse wheel over the bar | Volume |

## Install

The extension is not on the Chrome Web Store yet. To install it:

1. Download `reelwind-x.y.z.zip` from the [latest release](https://github.com/ferhatcklt/reelwind/releases/latest) and unzip it (or clone this repository).
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `reelwind` folder.
4. Open [instagram.com](https://www.instagram.com) and play a video.

It also works in other Chromium browsers (Brave, Edge, Vivaldi, Arc).

## How it works

A few problems had to be solved to make this work on Instagram:

**Clicking the bar must not skip the Story.** Instagram moves to the next Story when you tap the video and pauses it while you hold. Instead of placing the controls inside Instagram's DOM, the bar is a single `position: fixed` element appended to `document.body`, outside Instagram's React tree, and it follows the active video's bounding box every frame. A capture-phase listener on `window` stops pointer, mouse, touch and key events that start inside the bar, so they never reach Instagram's document-level handlers.

**Volume above 100%.** `HTMLMediaElement.volume` is capped at 1.0. For a higher level the video is routed through the Web Audio API: `MediaElementAudioSourceNode → GainNode → destination`. This only works for `blob:` (MediaSource) videos, which is what Instagram uses; for a cross-origin MP4 without CORS the browser would output silence, so the boost is disabled there and the slider stops at 100%.

**Autoplay rules.** Chrome won't unmute a video or start an `AudioContext` before the user has interacted with the page. Instagram also starts Reels muted on its own. The extension therefore:
- only saves a mute change when it comes from a real user gesture (`navigator.userActivation.isActive`), so Instagram's automatic muting doesn't overwrite your preference,
- doesn't create the audio graph until the page has user activation (a suspended `AudioContext` would silence the video completely),
- re-applies your saved volume, including the boost, on your first click or key press.

**Finding the active video.** Every 400 ms the visible `<video>` elements are scored by visible area, with playing videos weighted higher. The highest score gets the bar, and saved volume and speed are applied when the video changes.

## Project structure

```
manifest.json   Manifest V3, content script for instagram.com only, "storage" permission
content.js      Control bar, active-video detection, Web Audio boost, shortcuts
content.css     Bar styles
popup.html/js   Settings, saved to chrome.storage.local
popup.css       Popup styles (light / dark)
icons/          Extension icons
```

## Privacy

The extension only runs on `www.instagram.com`, sends nothing anywhere and only stores your settings locally in `chrome.storage.local`. See the full [privacy policy](PRIVACY.md).

## Disclaimer

This is an independent project and is not affiliated with, endorsed by or sponsored by Instagram or Meta.

## License

[MIT](LICENSE)
