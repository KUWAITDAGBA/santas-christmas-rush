# Santa's Christmas Rush

A 3D Christmas arcade flight game built with **React Three Fiber**, **Three.js**, **TypeScript**, and **Tailwind CSS**.

Fly Santa's sleigh pulled by four animated reindeer (led by Rudolph) with a gift-throwing elf on the back across a snowy winter village. Automatically deliver presents to glowing rooftops while dodging flying birds, throwing rocks at patrolling Grinches, and racing the countdown clock!

## Gameplay & Features

- **Stylized 3D Winter Village:** 16 snow-covered houses across 5 architectural styles with glowing windows, chimney smoke, twinkling eaves lights, streetlamps, a town square Christmas tree, glowing moon, stars, and GPU falling snow.
- **Sleigh, Reindeer & Elf Crew:** Smooth sleigh-relative arcade flight (`W/S` forward/back, `A/D` turn left/right, `Q/E` altitude, `Shift` boost), 4 animated galloping reindeer, and an animated elf on the back platform throwing gifts onto rooftops.
- **Automatic Gift Delivery & Scoring:** Fly over glowing rooftop beacons to drop presents (`+100` pts, `+4s` bonus time, `+50` Perfect drop bonus, `+50` every 3-delivery streak).
- **Bird Obstacles & 5-Hit Crash:** Dynamic bird flocks scale with elapsed time; collisions deduct `8s` with a `1.5s` invulnerability window, and `5/5` hits trigger a dramatic crash sequence.
- **Ground Grinches & Sleigh Health:** 3 patrolling Grinches shoot upward at Santa's sleigh (`-20%` Sleigh HP per hit). Press `Space` (or tap `ROCK` on mobile) to drop rocks—2 hits knock a Grinch out for `25s` and award `+250` points.
- **Desktop & Mobile Ready:** Responsive HUD, Main Menu, How to Play, Game Over / replay reset, touch virtual joystick + `ROCK` / `BOOST` / altitude controls, and VARCO + Web Audio sound effects with mute toggle.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move Forward / Back | `W` / `S` or `↑` / `↓` | Left Virtual Joystick |
| Turn Left / Right | `A` / `D` or `←` / `→` | Left Virtual Joystick |
| Climb / Swoop | `E` / `Q` (or `Ctrl`) | `▲` / `▼` Buttons |
| Throw Rock (hit Grinches) | `Space` | `ROCK` Button |
| Speed Boost | `Shift` | `BOOST` Button |

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
npm run typecheck
npm run build
```
