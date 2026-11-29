# After the Premiere

A playable SITE 1101 portfolio by Ali Dzhafarov. Follow a detective past a seaside cinema, through the project rooms, onto a theater stage, and into a late-night screening.

## Local preview

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). On Windows, `py -m http.server 8000 --bind 127.0.0.1` also works if Python is available through the launcher. No installation or build step is required. The root can also be served directly by GitHub Pages.

Scroll down with a wheel, keyboard, or an upward touch swipe to walk forward. Scroll back up to retrace the route and the stage performance. Choose a chapter from the menu to jump there and put its shareable link in the address bar. In The Archive, use A and B to test the OR gate. In The Robotics Lab, use **Run Again** to replay the illustrated EV3 demo.

With reduced motion enabled, the eight chapters appear as regular sections with still illustrations. The OR gate stays interactive, and the robot demo advances in steps when you choose **Run Again**.

## Extending the route

`main.js` owns the ordered route and translates native scroll position into character and camera positions. `artwork.js` draws the opening, the projection room, and the detective. `project-art.js` draws the project rooms, `projects.js` implements the OR gate and EV3 demo, and `narrative-art.js` draws the corridor displays, theater, and final screening. Scenes share one ground line so the character can keep walking as their edges meet.

To add an approved portrait, place the image in the project and add an image with the `projection-portrait` class and descriptive alt text before `.projection-copy` in `index.html`. The projector frames the caption and image together.

Movement reference: [`detectPageVerticalPosition()` and `moveLayers()`](https://github.com/huidge/Resume_Robby-Leonardi/blob/master/main.js#L134).
