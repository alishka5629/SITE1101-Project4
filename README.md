# After the Premiere

A playable SITE 1101 portfolio by Ali Dzhafarov. Follow a detective past a seaside cinema, through three project rooms, onto a theater stage, and out of a late-night screening into the end credits.

## Published pages

- [Interactive game](https://alishka5629.github.io/SITE1101-Project4/) with shareable chapter links and a portfolio shortcut.
- [Portfolio Home](https://alishka5629.github.io/SITE1101-Project4/portfolio/), [About](https://alishka5629.github.io/SITE1101-Project4/portfolio/about.html), and [Projects](https://alishka5629.github.io/SITE1101-Project4/portfolio/projects.html).
- [How Does Hardware Work?](https://alishka5629.github.io/SITE1101-Project4/portfolio/hardware.html), [Hour of Code](https://alishka5629.github.io/SITE1101-Project4/portfolio/hour-of-code.html), [LEGO EV3 Line-Following Robot](https://alishka5629.github.io/SITE1101-Project4/portfolio/robotics.html), and [EV3 Line Lab](https://alishka5629.github.io/SITE1101-Project4/portfolio/ev3-line-lab.html).

## Local preview

From the repository root, start a static server with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). On Windows, `py -m http.server 8000 --bind 127.0.0.1` also works if Python is available through the launcher. No installation or build step is required. The root can also be served directly by GitHub Pages.

Scroll down with a wheel, keyboard, or an upward touch swipe to walk forward. Scroll back up to retrace the route and the stage performance. Choose a chapter from the menu to jump there and put its shareable link in the address bar. At the credits, choose **Open Portfolio** or **Replay**. You can also open [the portfolio locally](http://127.0.0.1:8000/portfolio/).

With reduced motion enabled or on a short viewport, the chapters appear as regular sections with still illustrations and room to reach the controls. Use A and B to test the OR gate in The Archive. In The Robotics Lab, use **Run Again** to replay the EV3 demo. It advances in steps with reduced motion enabled.

## Extending the route

`main.js` owns the ordered route and translates native scroll position into character and camera positions. `artwork.js` draws the opening, the projection room, and the detective. `project-art.js` draws the project rooms, `projects.js` implements the OR gate and EV3 demo, and `narrative-art.js` draws the corridor displays, theater, and final screening. Scenes share one ground line so the character can keep walking as their edges meet.

The game and portfolio use the same optimized portrait. Other media live in `assets/`, including the simulator preview from the [EV3 Line Lab repository](https://github.com/alishka5629/ev3-line-lab/blob/HEAD/docs/preview.jpg). The Hour of Code page currently uses the game’s Workshop illustration as its lead image until the classroom photo is available as a file.

Movement reference: [`detectPageVerticalPosition()` and `moveLayers()`](https://github.com/huidge/Resume_Robby-Leonardi/blob/master/main.js#L134).
