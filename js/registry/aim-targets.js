// ---------------------------------------------------------------------
// aimTargets: things other than snowmen that snowballs can hit and the
// head aim can lock on (today only the start flake, start-flake.js).
// Snowmen stay in copitoRegistry; this list is for the rest, so
// snowball-thrower and head-aim do not need to know each kind.
//
// Each entry provides:
// - alive: false while it must be ignored;
// - el: the entity that receives the 'snowball-hit' event;
// - containsPoint(pos): true if a snowball at pos hits it;
// - rayHit(origin, dir, pointOut): distance along the ray where the
//   aim outline should sit, or -1 if the ray misses; writes into
//   pointOut the point a snowball should be thrown at.
// ---------------------------------------------------------------------
export var aimTargets = [];
