# Beyond the Interface: a world made of code (exhibition)

The artist, 24 December 2026: "I think the exhibition section should hit even harder now. It's not hitting hard and need
to really re think that section from the beginning of the story til the end"; "as powerful now and bringing in even more
intense visuals and intense UXUI elements and experience"; his skills and his Pirates of the Caribbean work highlighted.
A moving mockup, then: "Approve the direction".

## The idea

One material: the code he writes. A page of living characters stands behind the whole chapter and becomes what he says:
six strings, his screens, the names of his brands, his painting, and at the end loose letters again. His own designs are
what it draws, and each scene has one thing for the hand to do.

## What was studied (observed, never copied)

- [Emotion Agency](https://tympanus.net/codrops/2026/12/18/emotion-agency/) and a
  [scroll-driven 3D world](https://tympanus.net/codrops/?p=114641): one world travelled through, not a set of slides.
- [The Hobbit on mobile WebGL](https://web.dev/case-studies/hobbit-front-end): the size of the canvas is a phone's main
  cost.
- [Jam3's lessons](https://medium.com/@Jam3/how-we-built-a-playful-webgl-experience-for-100-fwa-wins-12262265548d): the
  page keeps the words, WebGL the light; upload pictures before a transition.

## How it is made

- One instanced mesh of characters (as many as the screen can carry, about 19,000 at most), each finding its colour and
  brightness from a picture on the GPU: no work per character in JavaScript.
- Pictures go to the GPU one at a time, two beats ahead; those left behind are freed.
- The words are the page's own text, read by screen readers and the narrator; the world is decoration behind them.
- Reduced motion: every scene stands finished and still answers a tap.

## Checked, 24 December 2026

- Every one of the 68 paragraphs, once and in order; no duplicate id, no unnamed control.
- Chromium: 1440 x 900, 2200 x 1000, 820 x 1180, 440 x 830, 375 x 600, 844 x 390, and reduced motion at 1440 x 900.
- Real touches and a mouse: tap (next brand), drag (the compass's rooms), hold (the circuit, the face behind the
  interface), the tools, the names; a swipe up and the wheel still move the story.
- WebKitGTK, computer and phone sizes: ten scenes each, no errors.
- A beat moves on by itself; touched at 3 s, it waited until 13.7 s.
- The editorial story: 910 elements, none moved or restyled.
- Not known: its smoothness on a real iPhone (these checks draw in software).
