import { CONFIG } from '../config.js';
import { profileValue } from '../profiles.js';
import { solveLaunchVelocity } from '../core/ballistics.js';
import { PlayFront } from '../core/play-front.js';
import { getSnowflakeReticleTexture } from '../core/textures.js';
import { copitoRegistry } from '../registry/copito-registry.js';
import { aimTargets } from '../registry/aim-targets.js';

// ---------------------------------------------------------------------
// head-aim: lives on <a-scene>. The hands-free input of the Care profile
// (docs/GUIDELINES.md, section 3): a snowflake outline stays in the
// center of view, and a snowball leaves on its own every
// autoThrowInterval seconds toward where it points.
//
// - Aim: the gaze ray from the camera. It targets the snowman it
//   crosses (the point of the ray closest to that snowman's axis) or
//   another aim target (the start flake, registry/aim-targets.js), else
//   the ground it reaches, else a point autoAimMaxDistance away.
// - The outline is drawn at the distance of what is looked at (so the
//   eyes do not have to refocus) and scaled to keep reticleSizeDeg.
//   While it is on a snowman it turns a deeper ice blue and grows a
//   little (reticleOnTargetScale): a steady change, never a blink.
// - The ball leaves from low and to the side of the head (headThrowOffset),
//   never in front of the face, with a launch velocity solved so it
//   lands on the aimed point (js/core/ballistics.js: the drop over the
//   distance is compensated).
// - The throw pauses, and the outline fades out, when the profile has
//   no automatic throw, when neither a round nor the start flake is
//   running, while the end panel
//   is up, during a landscape fade, during the posture recenter
//   (posture-rig.js), and when the gaze is more than
//   autoThrowPauseAngleDeg away from the front (js/core/play-front.js).
// - The throw also holds, with the outline still shown, while it rests
//   on the walk guide penguin (walk-guide.js gazeHit) with no snowman
//   in front of it: the penguin is a friend, never a target.
//
// Throws go through snowball-thrower.spawn() with source 'head', so
// hits and landed snowballs work as for any other throw (with no throw
// sound: see sound-manager.js). No per-frame allocation: every vector is a scratch one.
// ---------------------------------------------------------------------
AFRAME.registerComponent('head-aim', {
  init: function () {
    var THREE = AFRAME.THREE;
    this.sinceLastThrow = 0;
    this.reticleAlpha = 0;
    this.eye = new THREE.Vector3();
    this.gaze = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.up = new THREE.Vector3();
    this.camQuat = new THREE.Quaternion();
    this.aimPoint = new THREE.Vector3();
    this.launchOrigin = new THREE.Vector3();
    this.launchVelocity = new THREE.Vector3();
    this.snowmanPos = new THREE.Vector3();
    this.targetPoint = new THREE.Vector3();
    this.aim = { point: this.aimPoint, reticleDistance: 0, onTarget: false };

    this.reticle = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: getSnowflakeReticleTexture(false),
        transparent: true,
        opacity: 0,
        depthTest: false, // stays visible on the snowman it is drawn on
        depthWrite: false,
        fog: false
      })
    );
    // Above every game object, below the landscape fade overlay (10000).
    this.reticle.renderOrder = 9000;
    this.reticle.frustumCulled = false;
    this.reticle.visible = false;
    this.el.object3D.add(this.reticle);
  },

  // True while the automatic throw may run (outline shown).
  isActive: function () {
    if (!profileValue('autoThrowEnabled')) return false;
    var waves = this.el.components['wave-director'];
    if (!(waves && waves.gameStarted) && !this.anyAimTargetAlive()) return false;
    var end = this.el.components['end-screen'];
    if (end && end.active) return false;
    var landscape = this.el.components['landscape-director'];
    if (landscape && landscape.transitionStartedAt !== null) return false;
    var walk = this.el.components['stop-walk'];
    if (walk && walk.isWalking()) return false;
    if (this.el.is('posture-recentering')) return false;
    return PlayFront.angleFromDeg(this.gaze) <= CONFIG.autoThrowPauseAngleDeg;
  },

  anyAimTargetAlive: function () {
    for (var i = 0; i < aimTargets.length; i++) {
      if (aimTargets[i].alive) return true;
    }
    return false;
  },

  tick: function (time, delta) {
    var camera = this.el.camera;
    if (!camera) return;
    var dt = Math.min(delta / 1000, 0.1);

    camera.updateMatrixWorld();
    camera.getWorldPosition(this.eye);
    camera.getWorldDirection(this.gaze);
    camera.getWorldQuaternion(this.camQuat);
    if (!isFinite(this.gaze.x)) return;

    var active = this.isActive();
    this.updateReticleAlpha(active, dt);

    if (!active) {
      this.sinceLastThrow = 0;
      if (this.reticleAlpha <= 0) return;
    }

    this.findAimPoint();
    var onGuide = this.checkGuide();
    this.placeReticle();

    if (!active) return;
    if (onGuide) {
      this.sinceLastThrow = 0;
      return;
    }
    this.sinceLastThrow += dt;
    if (this.sinceLastThrow >= CONFIG.autoThrowInterval) {
      this.sinceLastThrow -= CONFIG.autoThrowInterval;
      this.throwAtAimPoint();
    }
  },

  // True if the gaze rests on the walk guide before any snowman; the
  // outline is then drawn on the penguin, in its plain (not target) look.
  checkGuide: function () {
    var guide = this.el.components['walk-guide'];
    var d = guide ? guide.gazeHit(this.eye, this.gaze) : -1;
    if (d <= 0 || (this.aim.onTarget && d >= this.aim.reticleDistance)) return false;
    this.aim.onTarget = false;
    this.aim.reticleDistance = d;
    return true;
  },

  // Soft fade in and out (reticleFadeSeconds) instead of popping.
  updateReticleAlpha: function (active, dt) {
    var step = dt / CONFIG.reticleFadeSeconds;
    this.reticleAlpha = active
      ? Math.min(1, this.reticleAlpha + step)
      : Math.max(0, this.reticleAlpha - step);
    this.reticle.visible = this.reticleAlpha > 0;
    this.reticle.material.opacity = CONFIG.reticleOpacity * this.reticleAlpha;
  },

  // Fills this.aim: the point the ball should land on, and the distance
  // the outline is drawn at.
  findAimPoint: function () {
    var maxDist = CONFIG.autoAimMaxDistance;
    this.aim.onTarget = this.nearestSnowmanOnRay(maxDist);
    var limit = this.aim.onTarget ? this.aim.reticleDistance : maxDist;
    for (var i = 0; i < aimTargets.length; i++) {
      if (!aimTargets[i].alive) continue;
      var d = aimTargets[i].rayHit(this.eye, this.gaze, this.targetPoint);
      if (d <= 0 || d >= limit) continue;
      limit = d;
      this.aimPoint.copy(this.targetPoint);
      this.aim.reticleDistance = d;
      this.aim.onTarget = true;
    }
    if (this.aim.onTarget) return;

    var dist = maxDist;
    if (this.gaze.y < -1e-3) {
      var groundDist = -this.eye.y / this.gaze.y;
      if (groundDist < dist) dist = groundDist;
    }
    this.aimPoint.copy(this.eye).addScaledVector(this.gaze, dist);
    this.aim.reticleDistance = dist;
  },

  // Gaze ray against each alive snowman's hit cylinder (same radius and
  // height as snowball-thrower's hit check). Aims at the point of the
  // ray closest to the snowman's axis; the outline sits on the front of
  // the cylinder. Returns true if a snowman was found.
  nearestSnowmanOnRay: function (maxDist) {
    var found = false;
    var bestEntry = maxDist;
    for (var i = 0; i < copitoRegistry.length; i++) {
      var snowman = copitoRegistry[i];
      if (!snowman.alive) continue;
      snowman.el.object3D.getWorldPosition(this.snowmanPos);
      var r = CONFIG.snowballHitRadius * snowman.sizeScale;
      var height = (CONFIG.snowmanHeight + CONFIG.hitHeightMargin) * snowman.sizeScale;
      var ox = this.eye.x - this.snowmanPos.x;
      var oz = this.eye.z - this.snowmanPos.z;
      var a = this.gaze.x * this.gaze.x + this.gaze.z * this.gaze.z;
      if (a < 1e-6) continue;
      var b = 2 * (ox * this.gaze.x + oz * this.gaze.z);
      var c = ox * ox + oz * oz - r * r;
      var disc = b * b - 4 * a * c;
      if (disc < 0) continue;
      var mid = -b / (2 * a);
      var entry = (-b - Math.sqrt(disc)) / (2 * a);
      if (mid <= 0 || entry >= bestEntry) continue;
      var midY = this.eye.y + this.gaze.y * mid;
      if (midY < this.snowmanPos.y || midY > this.snowmanPos.y + height) continue;
      bestEntry = Math.max(entry, 0.3);
      this.aimPoint.copy(this.eye).addScaledVector(this.gaze, mid);
      this.aim.reticleDistance = bestEntry;
      found = true;
    }
    return found;
  },

  placeReticle: function () {
    var d = this.aim.reticleDistance;
    this.reticle.position.copy(this.eye).addScaledVector(this.gaze, d);
    this.reticle.quaternion.copy(this.camQuat);
    var size = 2 * d * Math.tan(CONFIG.reticleSizeDeg * Math.PI / 360);
    if (this.aim.onTarget) size *= CONFIG.reticleOnTargetScale;
    this.reticle.scale.set(size, size, 1);
    var map = getSnowflakeReticleTexture(this.aim.onTarget);
    if (this.reticle.material.map !== map) {
      this.reticle.material.map = map;
      this.reticle.material.needsUpdate = true;
    }
  },

  // The ball leaves from low and to the side of the head, in the
  // camera's own frame, then flies to the aimed point.
  throwAtAimPoint: function () {
    var thrower = this.el.components['snowball-thrower'];
    if (!thrower) return;
    var off = CONFIG.headThrowOffset;
    this.right.set(1, 0, 0).applyQuaternion(this.camQuat);
    this.up.set(0, 1, 0).applyQuaternion(this.camQuat);
    this.launchOrigin.copy(this.eye)
      .addScaledVector(this.right, off.right)
      .addScaledVector(this.up, -off.down)
      .addScaledVector(this.gaze, off.forward);
    solveLaunchVelocity(this.launchOrigin, this.aimPoint, CONFIG.throwSpeed, CONFIG.gravity, this.launchVelocity);
    thrower.spawn(this.launchOrigin, this.gaze, 'head', this.launchVelocity);
  },

  remove: function () {
    this.el.object3D.remove(this.reticle);
    this.reticle.geometry.dispose();
    this.reticle.material.dispose();
  }
});
