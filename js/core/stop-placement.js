import { CONFIG } from '../config.js';

// ---------------------------------------------------------------------
// pickStopLayout (stage 6): where one group of a Care stop stands.
// No randomness, so every stop can be checked in the browser.
//
// - The group is spread so the outer snowmen's bodies stay within
//   CONFIG.stopFieldHalfDeg of the front, keeping at least
//   stopMinSeparationDeg between neighbor centers. When both do not fit
//   (6 snowmen), the separation wins and only the centers stay inside
//   (stopFieldHalfDeg minus stopEdgeMarginDeg). Small groups are spread
//   less (stopMaxSeparationDeg), close to the front.
// - Groups of 1 to 3: one row at stopMidDistance, alternating a little
//   nearer and farther; the largest snowman in the center.
// - Groups of stopMoundMinGroup or more: two rows, alternating far and
//   near from left to right (far at the edges: farther looks narrower,
//   so the group fits better). The smaller snowmen go in the near row;
//   the larger ones stand behind, on mounds, so their head and upper
//   body show above the near row (eyes at 1.3 m, small snowmen 1.3 m
//   tall).
// - Big snowmen always stand at stopBigDistance (6 m or more), on the
//   ground.
//
// sizes: [{scale, big}] (see STOP_SIZES in data/stop-table.js).
// origin: the eyes' position (only x and z are used).
// forward: the horizontal front (play-front.js's placementDirection).
// Returns one {x, y, z, mound} per size, in the same order as `sizes`;
// y is the height the snowman stands at (the mound top or the ground).
// ---------------------------------------------------------------------
export function pickStopLayout(sizes, origin, forward) {
  var n = sizes.length;
  var twoRows = n >= CONFIG.stopMoundMinGroup;
  var slots = twoRows ? twoRowSlots(sizes) : oneRowSlots(sizes);
  for (var s = 0; s < n; s++) {
    var slotSize = sizes[slots[s].index];
    if (slotSize.big) {
      slots[s].distance = CONFIG.stopBigDistance;
      slots[s].mound = false;
    } else if (twoRows) {
      slots[s].mound = slots[s].far;
      slots[s].distance = slots[s].far ? CONFIG.stopFarDistance : CONFIG.stopNearDistance;
    } else {
      slots[s].mound = false;
      slots[s].distance = CONFIG.stopMidDistance +
        (s % 2 === 0 ? -1 : 1) * CONFIG.stopMidDistanceSpread;
    }
  }

  var spacing = 0;
  if (n > 1) {
    var edgeHalf = Math.max(bodyHalfDeg(sizes[slots[0].index], slots[0].distance),
      bodyHalfDeg(sizes[slots[n - 1].index], slots[n - 1].distance));
    var maxSpacing = 2 * (CONFIG.stopFieldHalfDeg - CONFIG.stopEdgeMarginDeg) / (n - 1);
    spacing = 2 * (CONFIG.stopFieldHalfDeg - edgeHalf) / (n - 1);
    spacing = Math.max(spacing, CONFIG.stopMinSeparationDeg);
    spacing = Math.min(spacing, CONFIG.stopMaxSeparationDeg, Math.max(maxSpacing, 0));
  }
  var firstAngle = -spacing * (n - 1) / 2;
  var fx = forward.x, fz = forward.z;
  var flatLength = Math.sqrt(fx * fx + fz * fz) || 1;
  fx /= flatLength;
  fz /= flatLength;

  var result = new Array(n);
  for (var slot = 0; slot < n; slot++) {
    var index = slots[slot].index;
    var mound = slots[slot].mound;
    var distance = slots[slot].distance;
    // Positive angles to the right of the front, seen from above.
    var angle = (firstAngle + slot * spacing) * Math.PI / 180;
    var cos = Math.cos(angle), sin = Math.sin(angle);
    var dx = fx * cos - fz * sin;
    var dz = fz * cos + fx * sin;
    result[index] = {
      x: origin.x + dx * distance,
      y: mound ? CONFIG.moundHeight : 0,
      z: origin.z + dz * distance,
      mound: mound
    };
  }
  return result;
}

// Slots left to right, largest snowman in the center.
function oneRowSlots(sizes) {
  var bySizeDown = sortedIndices(sizes, -1);
  var n = sizes.length;
  var center = Math.floor((n - 1) / 2);
  var order = [center];
  for (var step = 1; order.length < n; step++) {
    if (center + step < n) order.push(center + step);
    if (center - step >= 0 && order.length < n) order.push(center - step);
  }
  var slots = new Array(n);
  for (var i = 0; i < n; i++) slots[order[i]] = { index: bySizeDown[i], far: false };
  return slots;
}

// Half the width of a snowman's body, in degrees, seen from `distance`.
function bodyHalfDeg(size, distance) {
  return Math.atan(CONFIG.snowmanBodyHalfWidth * size.scale / distance) * 180 / Math.PI;
}

// Slots left to right, alternating far (even) and near (odd); the
// smaller half of the group in the near row.
function twoRowSlots(sizes) {
  var bySizeUp = sortedIndices(sizes, 1);
  var n = sizes.length;
  var nearCount = Math.floor(n / 2);
  var near = bySizeUp.slice(0, nearCount);
  var far = bySizeUp.slice(nearCount);
  var slots = [];
  for (var slot = 0; slot < n; slot++) {
    var isFar = slot % 2 === 0;
    slots.push({ index: isFar ? far.shift() : near.shift(), far: isFar });
  }
  return slots;
}

// Indices of `sizes` sorted by scale (direction 1 = up, -1 = down),
// keeping the table order between equal sizes.
function sortedIndices(sizes, direction) {
  return sizes.map(function (size, index) { return index; })
    .sort(function (a, b) {
      return (sizes[a].scale - sizes[b].scale) * direction || a - b;
    });
}
