# Akanksha Sachan

Personal website with an interactive Lorenz attractor, a black and blue/pink/purple palette, public GitHub projects, and a butterfly-effect experiment.

Live site: https://sachha-naksha.github.io/

## Run locally

No installation or build step is required. Use a local web server because the JavaScript uses ES modules:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/. Run the numerical tests with Node 18 or newer:

```sh
npm test
```

## Edit the site

- `index.html`: name, bio, projects, social links, and scientific explanation.
- `styles.css`: responsive layout and color palette.
- `app.js`: canvas rendering and experiment controls.
- `lorenz.js`: pure numerical functions, separate from rendering.
- `tests/lorenz.test.mjs`: numerical checks, including convergence and sensitivity.

The opening portrait and personal bio were provided by Akanksha. Selected project descriptions and social links come from [the public GitHub profile](https://github.com/sachha-naksha). The MaxToki project is identified as a fork. The site has no analytics, cookies, external JavaScript libraries, or runtime API requests.

## Experiment

Trajectory A starts at `(x₀, y₀, z₀)`, and B at `(x₀ + ε, y₀, z₀)`. Choose ε = 0 for identical paths. The model uses σ = 10, ρ = 28, β = 8/3, and fourth-order Runge–Kutta with a fixed step of 0.005. The trajectory plot shows the x–z projection. Separation is the full three-dimensional Euclidean distance. Model time is dimensionless. Playback speed does not change integration accuracy.

The experiment only advances automatically while its panel is visible. The background orbit is a separate decorative visualization. Reduced-motion preferences initially pause both animations; the manual advance control still works. Trajectory memory is capped at the most recent 25 model units and separation history at 100 model units.

Separation need not grow monotonically; trajectories remain bounded, and numerical long-term paths are approximations. The origin is an equilibrium. Eight numerical tests cover the vector field, equilibria, purity, short-time convergence, reproducibility, divergence, boundedness, and argument validation.

References: [Lorenz system](https://en.wikipedia.org/wiki/Lorenz_system), [Lorenz (1963), Deterministic Nonperiodic Flow](https://journals.ametsoc.org/view/journals/atsc/20/2/1520-0469_1963_020_0130_dnf_2_0_co_2.xml).

## GitHub Pages

This buildless site is published from the `main` branch, repository root `/`. In repository **Settings → Pages**, choose **Deploy from a branch**, `main`, and `/ (root)`. `.nojekyll` serves the static files directly. Future pushes to `main` update the live site.
