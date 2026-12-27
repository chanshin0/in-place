# The pictures

Every picture on the site is a scene written in Python and rendered with Blender 5.2 (Cycles).
Nothing is downloaded: wood, cloth, plaster and paper are made in `kit.py`.

| File | Makes |
|---|---|
| `kit.py` | Materials, shapes, light, camera, outlines |
| `props.py` | The things: binder, screen, schedule, board, notebook, seal, people, trees |
| `room.py` | The front desk, wide and tall, in three lights and two languages, and the outlines of its tools |
| `porch.py` | The last page: the same doorway from outside |
| `club.py` | The Slow Walkers' room |
| `photos.py` | The five photographs on the notice board |
| `small.py`, `swatches.py` | The seal, the two still pictures, cork, cloth and wood |
| `textures/` | What is written on the papers and the screen (`sheets.html`, printed by `shoot.mjs` from the site's own data, in English and Korean) |
| `pack.py` | `art/out/` to `pictures/`, and the outlines to `js/room-map.js` |

```sh
PLAYWRIGHT=path/to/node_modules node art/textures/shoot.mjs
blender -b --factory-startup -P art/photos.py -- art/out        # the board in the room shows these
blender -b --factory-startup -P art/room.py -- art/out frame=wide lang=ko
blender -b --factory-startup -P art/room.py -- art/out frame=wide map=1   # outlines and paper corners
python art/pack.py                                             # needs Pillow 11.3 or later
```

`room.py`, `porch.py`, `club.py` and `small.py only=still` show papers, so they take `lang=en|ko`.
Any scene also takes `samples=16 scale=.5` for a draft, `eye=x,y,z to=x,y,z lens=` for another
camera, `exposure=`, and `paper.<name>.png=PATH` for other words on a paper. `part=.1,.2,.4,.7`
renders only that part, left, top, right and bottom, to lay over an earlier picture. `room.py` takes
`light=0,1,2` and `door=0..1`, from closed to open.
