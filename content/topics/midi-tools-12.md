---
title: MIDI Transformations and Generators
---

# MIDI Transformations and Generators

Live 12 introduced a powerful set of MIDI tools that live in the Note editor (Clip View). They fall into two groups: Generators that create new notes, and Transformations that reshape existing notes. They are available in Standard.

## Generators (create new MIDI)

- **Euclidean Generator** - spreads a number of hits evenly across a number of steps for classic euclidean rhythms.
- **Rhythm** - builds rhythmic patterns.
- **Shape** - draws melodic/rhythmic contours.
- **Seed** - generates pattern variations from a starting point.
- **Stacks** - creates chords/voicings from input.

Pick a generator, tweak its controls, and it writes notes into the clip that you can then edit.

## Transformations (reshape existing MIDI)

- **Arpeggiate** - turns chords into arpeggios with direction, rate, and steps.
- **Connect** - smoothly links notes (glides/lines between them).
- **Ornament** - adds grace notes and embellishments.
- **Quantize** - snaps timing to the grid (also available as a quick command).
- **Recombine** - shuffles and recombines pitches/rhythms.
- **Span** - changes note lengths.
- **Strum** - offsets chord notes in time for a strummed feel.
- **Time Warp** - reshapes timing/groove.
- **Velocity Shaper** - draws and reshapes velocities across the selection.

## Workflow

- Open a MIDI clip, select notes (or none for the whole clip), choose a tool, and adjust.
- Many tools have a "fold" / preview behavior so you can audition before committing.
- Combine generation and transformation - e.g. generate a euclidean rhythm, then Arpeggiate or Velocity-Shape it.

## Tips

- Use Scales (set the clip/song scale) so generated and edited notes stay in key.
- Generators are great for breaking writer's block; transformations are great for variations.
