# Hyper Strike — Browser Car Soccer

A Rocket-League-style car-soccer game that runs entirely in the browser — no
install, no server, no CDN dependencies. Three.js is vendored locally so the
GitHub Pages build is fully self-contained.

**Play it:** [https://returntomonkeypartei-spec.github.io/orbital-drift/](https://returntomonkeypartei-spec.github.io/orbital-drift/)

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` | Accelerate / reverse |
| `A` / `D` | Steer |
| `Space` | Jump |
| `Shift` | Boost |
| `P` | Pause |
| `R` | Restart match |

## Rules

- 3:00 match, first to win in sudden death after the timer expires.
- Score on the orange goal. The red car is a simple AI (chase / shoot / defend).
- Boost pads (blue discs on the floor) refill your boost meter.
- Cars, ball, walls, crossbar and nets all have physics: momentum transfers,
  ball spin, bounces and goals.

## Tech

- [Three.js](https://three.js.org/) (vendored, `lib/three.module.min.js`)
- Single-file game logic: `game.js` (no build step, no bundler)
- Arcade car physics, sphere-ball collisions, chase camera, HUD, match timer,
  Web Audio beeps, star field + floodlight arena
