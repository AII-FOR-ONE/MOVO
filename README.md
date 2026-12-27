# MOVO · Circuit Rush

A Thai-language Arduino wiring game built with Three.js, SVG and Vite. Select one of four difficulty levels, complete a three-page introduction, then build 15 circuits of increasing complexity.

## Development

Use Node.js 22.12+ or 24. Run `npm ci`, then `npm run dev`. Run `npm test` for lesson checks and `npm run build` to generate `dist/`. Vercel can use its Vite preset.

## Learning model

The board is a simplified teaching layout with UNO digital pins 2–13 and GND, one five-hole terminal strip per column, and a continuous negative rail. It is not a full board pinout. The player chooses a tool, then taps two connection points in the instructed order. The game checks the expected steps, not arbitrary equivalent circuits. After submission it previews the intended behavior and generates a matching sketch. No physical board or compiler is required.

The robot and boards are procedurally modeled in `models.js`. The WebP files are renders of these models for the fixed touch surface and reduced-motion fallback. Scores and settings are stored locally in the browser.

## References

- [Arduino UNO R3](https://docs.arduino.cc/hardware/uno-rev3/)
- [Arduino Blink](https://docs.arduino.cc/built-in-examples/basics/Blink/)
- [SparkFun breadboard overview](https://learn.sparkfun.com/tutorials/how-to-use-a-breadboard/all)
