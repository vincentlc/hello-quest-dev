// ---------------------------------------------------------------------
// STOP_TABLE (stage 6): the Care profile's walk, as 3 landscapes of 3
// stops each. A stop holds one group of snowmen, or two: the second
// group (a "sub-stop") appears in the same place once the first one is
// cleared, with no fade. After the last stop the walk goes back to the
// first one, with no end screen (guideline 9).
//
// Written by hand on purpose, with no randomness: every loop is the
// same, and each stop can be checked in the browser.
// Sizes: S = small, M = medium, B = big (see STOP_SIZES).
// wave-director walks STOP_ROUNDS, the same table flattened to one
// entry per group; js/core/stop-placement.js places each group.
// ---------------------------------------------------------------------

// hits: hitsToExplode (1/3/5/7 system, see data/crack-slots.js).
// scale: body size. Small and medium used to have the same size; 0.8 and
// 1.1 tell them apart. Big is twice the size, like the old type 7.
export var STOP_SIZES = {
  S: { hits: 1, scale: 0.8, big: false },
  M: { hits: 3, scale: 1.1, big: false },
  B: { hits: 7, scale: 2, big: true }
};

// STOP_TABLE[landscape][stop] = list of groups, each a list of sizes.
export var STOP_TABLE = [
  [
    [['S', 'S']],
    [['S', 'S', 'S']],
    [['S', 'S', 'S'], ['M', 'M']]
  ],
  [
    [['S', 'M', 'S']],
    [['S', 'M', 'S', 'M']],
    [['M', 'S', 'M'], ['B']]
  ],
  [
    [['S', 'M', 'M', 'M']],
    [['S', 'M', 'S', 'M', 'M']],
    [['S', 'M', 'S', 'M', 'S', 'M'], ['B', 'S', 'S']]
  ]
];

// One entry per group, in play order:
// { landscape, stop (0-2 inside its landscape), stopNumber (1-9),
//   group (0 or 1), sizes: [{hits, scale, big}] }
export var STOP_ROUNDS = [];
export var STOP_COUNT = 0;

STOP_TABLE.forEach(function (stops, landscape) {
  stops.forEach(function (groups, stop) {
    STOP_COUNT++;
    groups.forEach(function (group, groupIndex) {
      STOP_ROUNDS.push({
        landscape: landscape,
        stop: stop,
        stopNumber: STOP_COUNT,
        group: groupIndex,
        sizes: group.map(function (key) { return STOP_SIZES[key]; })
      });
    });
  });
});
