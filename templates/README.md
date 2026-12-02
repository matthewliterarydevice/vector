# Question templates

A template is a question with **random numbers**. Each match gets a fresh version
(new masses, speeds, angles, distances), the answer and the wrong choices are
recomputed to match, and nothing you write can ship unless the tests prove it
produces valid questions.

To add a question, add one object to its unit file (`templates/K.js`, `F.js`, …
one per unit) and match its id to exactly one subtopic rule in
`question-topics.js`. Tests verify that every subtopic has MC and FRQ templates
at every difficulty.

```
node scripts/preview-templates.js K-catch-up 5    # see 5 samples while you write it
npm test                                          # prove every template is valid
```

## 1. Numeric multiple choice

```js
{ type: "mc", id: "K-brake-accel", unit: "K", diff: "h",
  gen: r => ({ a: r.pick([2, 4, 5, 8]), v: r.pick([20, 30, 40]) }),   // random numbers
  ok:  p => isInt(p.v * p.v / (2 * p.a)),                              // keep only feasible ones
  example: { a: 5, v: 30 },                                            // optional: one known-good draw
  text:   p => `A car brakes from ${p.v} m/s to rest over ${n(p.v * p.v / (2 * p.a))} m. Its acceleration is:`,
  answer: p => p.a,                                                    // the correct number
  wrong:  p => [p.a / 2, 2 * p.a, 3 * p.a],                            // typical mistakes
  suffix: "m/s²" }
```

## 2. Text multiple choice (concepts, or numbers inside words)

```js
{ type: "mc", id: "K-vector", unit: "K", diff: "e",
  text: "Which of the following quantities is a vector?",
  correct: "displacement", wrong: ["distance", "speed", "time interval"] }
```
`text`, `correct` and `wrong` can each be a plain value or a function of the params
(`p => ...`), and `gen` is optional. Use this form for "doubles / quadruples" answers.

## 3. Free response

```js
{ type: "frq", id: "K-throw-up-height", unit: "K", diff: "h", label: "m",
  gen: r => ({ height: r.pick([2, 4, 6, 8, 10]), elevatorSpeed: r.pick([1, 2, 3, 4, 5]), v: r.pick([10, 12, 15, 18, 20]) }),
  text: p => `An elevator rises at ${p.elevatorSpeed} m/s from ${p.height} m above the ground. A stone is thrown upward at ${p.v} m/s relative to it. What maximum height above ground does the stone reach?`,
  answer: p => p.height + (p.v + p.elevatorSpeed) ** 2 / 20 } // tol: 0.02 unless you set tol
```
Players are marked right when they are within `tol` of the answer, so extra decimals are fine.

## Optional question diagrams

Use `diagram: p => ({ ... })` for a small, data-only illustration that changes
with the question's parameters. Supported SVG diagram types in `public/question-diagrams.mjs`:
`velocity-time`, `horizontal-projectile`, `vector-addition`, `velocity-change`,
`force-diagram`, `energy-transfer`, `collision-track`, `torque-arm`, `oscillation`,
`fluid-depth`, `incline-plane`, `pulley-system`, `connected-blocks`,
`circular-motion`, `elevator`, `xy-graph`, `pendulum`, `fluid-pipe`,
`linear-motion`, `rotational-system`, and `fluid-system`.
Each diagram also needs a concise `description`. Use `null` for an unknown
projectile height or range. Do not return raw SVG or HTML, and make sure
labels do not reveal the requested answer.

## Fields

| field | meaning |
|---|---|
| `type` | `"mc"` or `"frq"` |
| `id` | unique name, e.g. `"E-spring-launch"` (shown in test errors and by the preview tool) |
| `unit` | `K F E P R L O W` (Kinematics, Forces, Energy, Momentum, Rotation, Rotational energy & angular momentum, Oscillations, Fluids) |
| `diff` | `"e"` easy, `"m"` medium, `"h"` hard |
| `question-topics.js` | Match each template id to exactly one AP Physics 1 subtopic |
| `gen(r)` | returns the random numbers as an object. `r.int(min, max, step)`, `r.pick(list)`, `r.dec(min, max, places)`, `r.chance()`, `r.shuffle(list)` |
| `ok(p)` | optional. Return false to throw the draw away and re-roll |
| `example` | optional. A known-good set of numbers; the tests check it builds |
| `text` | question text (string, or `p => string`) |
| `answer` | numeric answer (`p => number`). For MC also give `wrong` |
| `wrong` | MC: the wrong choices (3 or more; extras are dropped, too few are padded) |
| `correct` | MC text form: the right choice, instead of `answer` |
| `suffix` / `fmt` | MC numeric form: unit shown after each number, and how the number prints (default `n`) |
| `label` / `tol` | FRQ: unit next to the box, and relative tolerance (default 0.02) |
| `replaces` | optional index of an old hand-written variant to override (same unit and diff) |
| `diagram` | optional static object or `p => object` describing a supported SVG diagram |

Formatters (import from `../template-engine`): `n` (drops trailing zeros), `n2`, `f1`/`f2`/`f3`
(fixed decimals), `int`, `commas`, `sci` (1.5 × 10³), `pi` (4π), `ORD` (third, fourth), `aan` ("a" / "an").
Checks for `ok`: `isInt(x)`, `dp(x, places)` ("at most that many decimals"), `sciExact(x)`.

## Making numbers feasible

1. **Pick the answer-side numbers first, then derive the rest** so everything is tidy:
   choose the launch speed and spring constant, then solve for the mass
   (see `springGen` in `E.js`, or `T = v1 / a` in `K-reversal-distance`).
2. **Pick from short lists** of sensible values instead of wide ranges.
3. **Use `ok`** to reject the rest ("the car must actually slow down", "mass is not zero",
   "answer has at most 2 decimals"). The tests fail if more than about 1 draw in 25 is rejected, so keep the lists friendly.
4. **Angles:** use 37°/53° (sin and cos are 0.6/0.8, printed in the question), 30°/60°, or 45°.
5. **Give the wrong choices real mistakes** (forgot g, used the wrong formula, off by 2), not random numbers.
   Duplicates are removed automatically and padded if needed.

## What the engine does for you

* appends each template to the question bank at startup (old question numbers never move),
* makes **every** question, old and new, count as randomized, so plain questions are never hidden,
* shuffles the choices, formats the numbers, and re-rolls infeasible draws.
