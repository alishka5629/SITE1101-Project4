# After the Premiere

A playable SITE 1101 portfolio by Ali Dzhafarov. The opening follows a detective from a seaside cinema marquee into a projection room.

## Local preview

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). On Windows, `py -m http.server 8000 --bind 127.0.0.1` also works if Python is available through the launcher. No installation or build step is required. The root can also be served directly by GitHub Pages.

Scroll down with a wheel, keyboard, or an upward touch swipe to walk forward. Scroll back up to retrace the route. The scene links jump to the corresponding part of the walk. With the operating system’s reduced-motion setting enabled, the two illustrated scenes appear as regular sections.

## Extending the route

`main.js` owns the ordered route and translates native scroll position into character and camera positions. Scene art lives in `artwork.js` and draws in coordinates relative to each scene’s start. To add The Archive, The Workshop, The Robotics Lab, and End Credits, append scene definitions, give each scene its own painter and chapter link, and update the route’s final stop. Scenes share one ground line so the character can keep walking as their edges meet.

Movement reference: [`detectPageVerticalPosition()` and `moveLayers()`](https://github.com/huidge/Resume_Robby-Leonardi/blob/master/main.js#L134).
