// ---------------------------------------------------------------------
// ballistics: the launch velocity that carries a snowball from `origin`
// to `target` at a fixed `speed` under `gravity` (the same physics as
// snowball-thrower's tick). Used by head-aim so a ball lands where the
// snowflake outline points: the drop over the distance is compensated
// by throwing a little higher.
//
// Picks the low arc (the flatter of the two solutions). If the target
// is out of reach at this speed, throws at 45 degrees (the longest
// reach) toward it and returns false.
//
// Pure function on plain {x, y, z} objects, no THREE or A-Frame needed,
// so it can be unit-tested with `node --test` later. Writes into `out`
// (no allocation).
// ---------------------------------------------------------------------
export function solveLaunchVelocity(origin, target, speed, gravity, out) {
  var dx = target.x - origin.x;
  var dz = target.z - origin.z;
  var h = target.y - origin.y;
  var d = Math.sqrt(dx * dx + dz * dz);

  if (d < 1e-4) {
    out.x = 0;
    out.y = h >= 0 ? speed : -speed;
    out.z = 0;
    return true;
  }

  var v2 = speed * speed;
  var disc = v2 * v2 - gravity * (gravity * d * d + 2 * h * v2);
  var reachable = disc >= 0;
  var tan = reachable ? (v2 - Math.sqrt(disc)) / (gravity * d) : 1;
  var cos = 1 / Math.sqrt(1 + tan * tan);
  var sin = tan * cos;

  out.x = (dx / d) * speed * cos;
  out.y = speed * sin;
  out.z = (dz / d) * speed * cos;
  return reachable;
}
