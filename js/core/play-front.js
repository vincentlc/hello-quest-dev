// ---------------------------------------------------------------------
// PlayFront: the horizontal direction the player calls "the front", used
// by head-aim to pause the automatic throw when the player looks more
// than autoThrowPauseAngleDeg away from it (for example, to talk to
// someone).
//
// Until the posture rig exists (stage 5), the front is renewed every time
// something is placed in front of the player: wave-director sets it at
// the start of each round, from the same camera direction it uses to
// place that round's snowmen, so the throw zone always matches where the
// snowmen are. Stage 5 replaces this with the rig's front.
//
// A plain shared object, like DesktopAim: no component owns it.
// ---------------------------------------------------------------------
export var PlayFront = {
  x: 0,
  z: -1,

  // Keeps only the horizontal part of `dir` (a THREE.Vector3 or any
  // {x, z}). Ignored if `dir` points straight up or down.
  setFromDirection: function (dir) {
    var len = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
    if (len < 1e-4) return;
    this.x = dir.x / len;
    this.z = dir.z / len;
  },

  // Angle in degrees between a unit 3D direction and the front.
  angleFromDeg: function (dir) {
    var dot = dir.x * this.x + dir.z * this.z;
    return Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI;
  }
};
