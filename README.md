# After the Premiere

A playable SITE 1101 portfolio by Ali Dzhafarov. Follow a detective from a seaside cinema into a projection room, a film archive, a classroom workshop, and a robotics lab.

## Local preview

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). On Windows, `py -m http.server 8000 --bind 127.0.0.1` also works if Python is available through the launcher. No installation or build step is required. The root can also be served directly by GitHub Pages.

Scroll down with a wheel, keyboard, or an upward touch swipe to walk forward. Scroll back up to retrace the route. The scene links jump to the corresponding part of the walk. In The Archive, use A and B to test the OR gate. In The Robotics Lab, use **Run Again** to replay the illustrated EV3 demo.

With reduced motion enabled, the five scenes appear as regular sections. The OR gate stays interactive, and the robot demo advances in steps when you choose **Run Again**.

## Extending the route

`main.js` owns the ordered route and translates native scroll position into character and camera positions. `artwork.js` draws the opening, the projection room, and the detective. `project-art.js` draws the project rooms, and `projects.js` implements the OR gate and illustrated robot demo. To add End Credits, append a scene definition, add its painter and navigation link, and update the route’s final stop. Scenes share one ground line so the character can keep walking as their edges meet.

Movement reference: [`detectPageVerticalPosition()` and `moveLayers()`](https://github.com/huidge/Resume_Robby-Leonardi/blob/master/main.js#L134).
