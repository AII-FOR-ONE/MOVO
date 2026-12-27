# Circuit Rush

A Thai Arduino game for desktop and touch screens. Play a 21-job campaign or select one of five job types. The campaign covers 15 Arduino projects, three soldering challenges and three signal memory tests.

## Development

Use Node.js 22.12+ or 24. Run `npm ci` and `npm run dev`. Run `npm test` for the lesson and board checks. The Vercel project builds `dist/` with `npm run build`.

## Interaction

Each run starts with a short tutorial. Customer requests disappear after 3.6 seconds or on the first action. Tap a portrait to see the request again. Pick the indicated tool and tap both endpoints, or tap the first pin to select the suggested tool immediately. Tap the question mark for the active step and the complete order. Use the scanner to locate a fault. Tap a used endpoint to remove the part. Submit a valid assembly to see the output and a matching Arduino sketch.

- Standard orders let players wire the board freely. Components are checked on inspection or submission.
- Express orders pay double base points. Timed modes allow 65% of the standard duration. Easy remains untimed.
- Repair orders arrive with one to three miswired signals. Remove and replace the faulty parts.
- Soldering is an arcade timing exercise. Hold the button or Space, then release inside the green band.
- Signal exercises flash a pattern on a four-key panel. Tap the numbered buttons or press 1–4 to repeat it.

The scanner matches parts to a reference plan, accepting equivalent holes on a column or rail, interchangeable grounds and reversed nonpolar parts. It checks polarity for LEDs and piezos.

The board is a teaching model of the UNO R3 with a DIP ATmega328P. It uses a custom 16-column practice strip with five connected holes per column and continuous supply rails. This is a guided exercise with a scripted preview. It does not solve arbitrary circuits or compile sketches. Scores and preferences stay in the browser.

## Artwork and coordinates

The 3D models are built procedurally in Blender and rendered in advance so touch targets remain fixed. Run `blender -b -P art/render.py -- uno` in the project root, replacing `uno` with `hero`, `bread`, `parts`, `pads`, `iron` or `relay` for the other assets. Tested in Blender 4.3 on Linux with Liberation Sans and DejaVu Sans Mono. The UNO frame is 79 × 60 mm. The board and breadboard anchors in `board.js` use the same coordinates as the models. WebP renders are committed under `public/`. Client portraits are original SVG illustrations.

## References

- [Arduino UNO R3](https://docs.arduino.cc/hardware/uno-rev3/)
- [UNO R3 pinout](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf)
- [Arduino Blink](https://docs.arduino.cc/built-in-examples/basics/Blink/)
- [SparkFun breadboard overview](https://learn.sparkfun.com/tutorials/how-to-use-a-breadboard/all)
