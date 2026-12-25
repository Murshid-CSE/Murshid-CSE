# How the network diagrams work

Run `node tools/draw.mjs` from the repository root with Node.js 20 or later. It rebuilds the SVGs in `assets/network/` without dependencies or network access.

## Globe

The bit mask in `land.mjs` comes from my portfolio’s map build. It samples [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain land polygons along latitude rings. The renderer projects the visible hemisphere, draws city connections and animates a dash along each active path. The connections illustrate a network centered on Chennai. They do not represent live traffic or physical cables.

## Experiments

- [RouteProof](https://github.com/Murshid-CSE/RouteProof/blob/main/docs/CHANGE_GATE.md) shows the Meridian Campus example with a healthy link, a missing return path and a verified repair. The diagram groups endpoints and omits access switches.
- [RelayFlow](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/PIPELINING.md) illustrates recovery after the first 64 KiB of a 4 MiB file are committed. Each of the 64 segments represents one chunk. Playback timing is illustrative.

The SVGs use CSS animation with a static state for viewers who prefer reduced motion. The README uses a picture element to switch to larger labels on narrow screens. The graphics have no embedded scripts, external resources or tracking.
