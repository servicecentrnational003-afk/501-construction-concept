# 501 Construction Company

A concept site for a made-up house builder in Canmore, Alberta. The logo becomes the front of a real house, the house lifts apart into its eight layers, and then you go in through the zero.

- Hold the button: the house comes apart in mid-air. Pick a layer to see who builds it, how long it takes and what share of the price it is. Drag to walk round it.
- Scroll or press "Go inside": the camera flies through the round window and the rooms slide past from right to left. Scroll, drag, swipe or use the arrow keys.

Plain HTML, CSS and JavaScript, no build step. Run it with any static server, for example `python -m http.server`.

| File | What it does |
| --- | --- |
| `js/main.js` | opening titles, the house and its layers, the flight through the window |
| `js/rooms.js` | the strip of rooms |
| `js/crew.js` | texts and figures of the layers (all invented) |
| `js/place.js` | where things are in the photos |
| `tools/cut.py` | cuts the photo of the open house into layers |
| `tools/logo.py` | draws the logo files in `logo/` |

## The app

The same company also has a design for a client app, for iPhone and Android, drawn and animated in Figma (there is no app code). It shows a house while it is being built: what stands is a photo, what is still to come hangs above it as white outlines. The film is in `promo/501-app-film.mp4`, the screens in `promo/app-1.jpg` to `app-4.jpg`.

The company, the prices and the people are invented. The pictures were made with AI.
