import { profileValue } from '../profiles.js';

// ---------------------------------------------------------------------
// PlayFront: the horizontal direction the player calls "the front".
//
// Since stage 5 the front is fixed by the posture rig
// (js/components/posture-rig.js): a recenter turns the rig so that the
// player's gaze becomes world -Z, so the front itself never changes.
// head-aim measures the gaze against it (pause beyond
// autoThrowPauseAngleDeg), posture-rig uses it to notice a headset that
// changed head, and profiles with postureRecenterEnabled (Care) place the
// start flake, the rounds and the round message toward it.
//
// Profiles without the rig (Play) keep placing things toward the gaze,
// as before: placementDirection() hides that difference from callers.
//
// A plain shared object, like DesktopAim: no component owns it.
// ---------------------------------------------------------------------
export var PlayFront = {
  x: 0,
  z: -1,

  // Angle in degrees between a unit 3D direction and the front.
  angleFromDeg: function (dir) {
    var dot = dir.x * this.x + dir.z * this.z;
    return Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI;
  }
};

// Writes into `out` (a THREE.Vector3) the horizontal unit direction to
// place things toward: the front with the posture rig, else the camera's
// current horizontal facing. Returns `out`.
export function placementDirection(camera, out) {
  if (profileValue('postureRecenterEnabled') || !camera) {
    return out.set(PlayFront.x, 0, PlayFront.z);
  }
  camera.updateMatrixWorld();
  camera.getWorldDirection(out);
  out.y = 0;
  if (out.lengthSq() < 1e-4) out.set(0, 0, -1);
  return out.normalize();
}
