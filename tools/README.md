# How the network diagrams work

Run `node tools/draw.mjs` from the repository root with Node.js 20 or later. It rebuilds the SVGs in `assets/network/` without dependencies or network access.

## Contribution route

[The calendar generator](contributions.mjs) reads the [public GitHub calendar](https://github.com/users/Murshid-CSE/contributions) for Murshid-CSE. It keeps every date, count and activity level that GitHub displays. Empty squares stay visible. The packet visits active dates in chronological order, then the destination sends an acknowledgement back along the route. Movement and timing are illustrative.

The wide view keeps GitHub’s weekly columns. On mobile the same weeks wrap into two rows. Both versions include a static view for reduced motion.

The strip below the route counts contributions and active days over the displayed calendar dates. Public repository count comes from the [signed-out repository list](https://api.github.com/users/Murshid-CSE/repos?type=owner&per_page=100) at refresh time. The top three languages are ranked by the number of original public repositories with that primary language. Ties use alphabetical order. Forks and repositories with no detected language count toward the total only. If the repository lookup fails, the graphic shows only the verified calendar numbers.

Run with Node.js 22 or later from the repository root.

```sh
node --test tools/contributions.test.mjs
node tools/contributions.mjs generated
```

[The workflow](../.github/workflows/route.yml) runs daily at 19:17 UTC, on relevant code changes, or manually. It only publishes changed SVGs to the [packet-route branch](https://github.com/Murshid-CSE/Murshid-CSE/tree/packet-route). Invalid or incomplete data leaves the last successful rendering in place.

## Globe

The bit mask in `land.mjs` comes from my portfolio’s map build. It samples [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain land polygons along latitude rings. The renderer projects the visible hemisphere, draws city connections and animates a dash along each active path. The connections illustrate a network centered on Chennai. They do not represent live traffic or physical cables.

## Experiments

- [RouteProof](https://github.com/Murshid-CSE/RouteProof/blob/main/docs/CHANGE_GATE.md) shows the Meridian Campus example with a healthy link, a missing return path and a verified repair. The diagram groups endpoints and omits access switches.
- [RelayFlow](https://github.com/Murshid-CSE/RelayFlow/blob/main/benchmarks/PIPELINING.md) illustrates recovery after the first 64 KiB of a 4 MiB file are committed. Each of the 64 segments represents one chunk. Playback timing is illustrative.

The SVGs use CSS animation with a static state for viewers who prefer reduced motion. The README uses a picture element to switch to larger labels on narrow screens. The graphics have no embedded scripts, external resources or tracking.
