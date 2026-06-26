---
title: Signal Flow, Tracks, and Device Chains
---

# Signal Flow, Tracks, and Device Chains

Understanding how audio flows through Live makes device choices and mixing much clearer.

## Track types

- **Audio tracks** play and record audio; they host audio effects.
- **MIDI tracks** hold MIDI clips and require an instrument to make sound; they can host MIDI effects (before the instrument) and audio effects (after it).
- **Return tracks** receive signal from other tracks' sends - the standard place for shared reverb/delay.
- **Master track** is the final stereo output where you place bus processing and a limiter.

## Device chain order

On a MIDI track, the chain flows left to right:

1. MIDI effects (e.g. Arpeggiator, Scale).
2. The instrument (e.g. Wavetable, Drum Rack).
3. Audio effects (e.g. EQ Eight, Compressor, Reverb).

On an audio track, only audio effects apply, processed left to right. Order matters - for example, EQ before vs after compression changes the result.

## Sends, returns, and routing

- Use a **Send** knob to route a copy of a track to a Return track (e.g. for reverb), keeping effects shared and CPU-efficient.
- Set a return effect's Dry/Wet to 100% since the dry signal stays on the original track.
- Tracks can also be routed into Group tracks for bus processing.

## Racks

- **Audio Effect Racks**, **Instrument Racks**, and **Drum Racks** let you build chains, parallel splits, and Macro controls.
- Macros map several parameters to one knob - great for performance and quick sound design.

## A typical processing order

A common single-track chain: corrective EQ -> compression -> saturation/tone -> tonal EQ -> time-based effects (delay/reverb, often via sends).
