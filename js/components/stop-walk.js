import { CONFIG } from '../config.js';
import { PlayFront } from '../core/play-front.js';

// ---------------------------------------------------------------------
// stop-walk (stage 7): lives on <a-scene>. Carries the player forward
// between two Care stops by moving #travel, the entity around the
// posture rig (index.html).
//
// Moving the player or moving the world look the same in the headset
// (a straight move, no turn); moving the player is simpler: snowmen,
// mounds and landed snowballs stay where they are in the world and pass
// by on their own. Two things follow the player instead, so nothing
// gives the trick away:
// - the ground disc (9.5 m) moves with #travel, and its texture offset
//   moves the other way, so the snow under the feet stays put in the
//   world and the disc's edge is never reached;
// - the far photo (<a-sky>) moves with #travel, so it never moves
//   relative to the eyes, as a real far horizon would.
//
// walk(): always toward the front (PlayFront), never toward the gaze,
// with a soft start and stop (velocity eased over walkRampSeconds) and
// a dark vignette at the edges of view. jump(): the same move at once,
// used while a fade is black (advanceMode 'fade'). resetTravel(): back
// to the origin, at a landscape change (also black).
// Emits 'walk-started' and 'walk-finished' on the scene.
// No per-frame allocation.
// ---------------------------------------------------------------------
AFRAME.registerComponent('stop-walk', {
  init: function () {
    this.travel = null;
    this.walking = false;
    this.walkStartedAt = 0;
    this.walkDistance = 0;
    this.walkDuration = 0;
    this.walkFrom = { x: 0, z: 0 };
    this.walkDir = { x: 0, z: -1 };
    this.vignette = null;
    this.vignetteOpacity = 0;
    this.lastTime = 0;

    this.onProfileChanged = () => {
      this.walking = false;
      this.resetTravel();
    };
    this.el.addEventListener('profile-changed', this.onProfileChanged);
    this.onSceneLoaded = () => this.setup();
    if (this.el.hasLoaded) this.setup();
    else this.el.addEventListener('loaded', this.onSceneLoaded, { once: true });
  },

  setup: function () {
    this.travel = this.el.querySelector('#travel');
    if (!this.travel) throw new Error('[stop-walk] Expected a #travel entity around the rig.');
    this.sky = this.el.querySelector('a-sky');
    this.ground = this.el.querySelector('a-circle');
    this.buildVignette();
  },

  isWalking: function () {
    return this.walking;
  },

  // Meters left to the end of the current walk (0 when not walking).
  remainingDistance: function () {
    if (!this.walking) return 0;
    return this.walkDistance - this.distanceAt((performance.now() - this.walkStartedAt) / 1000);
  },

  walk: function (distance) {
    if (!this.travel) return;
    var pos = this.travel.object3D.position;
    var v = CONFIG.walkSpeed;
    var ramp = Math.min(CONFIG.walkRampSeconds, distance / v);
    this.walkFrom.x = pos.x;
    this.walkFrom.z = pos.z;
    this.walkDir.x = PlayFront.x;
    this.walkDir.z = PlayFront.z;
    this.walkDistance = distance;
    this.walkRamp = ramp;
    // Each soft ramp covers v * ramp / 2; the rest is at full speed.
    this.walkDuration = 2 * ramp + (distance - v * ramp) / v;
    this.walkStartedAt = performance.now();
    this.walking = true;
    this.el.emit('walk-started', { distance: distance, seconds: this.walkDuration });
  },

  jump: function (distance) {
    if (!this.travel) return;
    var pos = this.travel.object3D.position;
    pos.x += PlayFront.x * distance;
    pos.z += PlayFront.z * distance;
    this.followTravel();
  },

  // During a walk through a landscape fade (black): moves the whole walk
  // so it ends at the origin, where the new landscape starts. The jump
  // happens while the view is black, so it is never seen.
  rebaseToOrigin: function () {
    var endX = this.walkFrom.x + this.walkDir.x * this.walkDistance;
    var endZ = this.walkFrom.z + this.walkDir.z * this.walkDistance;
    this.walkFrom.x -= endX;
    this.walkFrom.z -= endZ;
    var pos = this.travel.object3D.position;
    pos.x -= endX;
    pos.z -= endZ;
    this.followTravel();
  },

  resetTravel: function () {
    if (!this.travel) return;
    this.walking = false;
    this.travel.object3D.position.set(0, 0, 0);
    this.followTravel();
  },

  // Distance covered after t seconds: velocity rises as half a cosine
  // over the ramp (no jolt at the start), stays at walkSpeed, then falls
  // the same way.
  distanceAt: function (t) {
    var v = CONFIG.walkSpeed;
    var ramp = this.walkRamp;
    var total = this.walkDuration;
    if (t <= 0) return 0;
    if (t >= total) return this.walkDistance;
    if (t < ramp) return this.rampDistance(t);
    if (t <= total - ramp) return v * ramp / 2 + v * (t - ramp);
    return this.walkDistance - this.rampDistance(total - t);
  },

  // Distance covered u seconds into a ramp.
  rampDistance: function (u) {
    var ramp = this.walkRamp;
    return CONFIG.walkSpeed / 2 * (u - ramp / Math.PI * Math.sin(Math.PI * u / ramp));
  },

  tick: function (time, delta) {
    if (!this.travel) return;
    var dt = Math.min((delta || 0) / 1000, 0.1);
    if (this.walking) {
      var t = (performance.now() - this.walkStartedAt) / 1000;
      var d = this.distanceAt(t);
      var pos = this.travel.object3D.position;
      pos.x = this.walkFrom.x + this.walkDir.x * d;
      pos.z = this.walkFrom.z + this.walkDir.z * d;
      if (t >= this.walkDuration) {
        this.walking = false;
        this.el.emit('walk-finished');
      }
    }
    this.followTravel();
    this.updateVignette(dt);
  },

  // Ground and sky follow the player; the ground texture is shifted back
  // so the snow stays fixed in the world. Re-applied every frame: a
  // landscape change gives the ground a new texture with a zero offset.
  followTravel: function () {
    var pos = this.travel.object3D.position;
    if (this.sky) {
      this.sky.object3D.position.x = pos.x;
      this.sky.object3D.position.z = pos.z;
    }
    if (!this.ground) return;
    this.ground.object3D.position.x = pos.x;
    this.ground.object3D.position.z = pos.z;
    var mesh = this.ground.getObject3D('mesh');
    var map = mesh && mesh.material.map;
    if (!map) return;
    var radius = mesh.geometry.parameters.radius;
    // The disc lies flat (rotated -90 degrees on X): its texture's u runs
    // along world +x and v along world -z, repeat.x tiles over 2 * radius.
    map.offset.x = pos.x * map.repeat.x / (2 * radius);
    map.offset.y = -pos.z * map.repeat.y / (2 * radius);
  },

  // A head-locked ring, clear in the middle, darker toward the edges.
  // Peripheral motion is what most often causes motion sickness; the
  // ring hides part of it during the walk only.
  buildVignette: function () {
    var camera = this.el.querySelector('[camera]');
    if (!camera || CONFIG.walkVignetteOpacity <= 0) return;
    var THREE = AFRAME.THREE;
    var size = 256;
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    var gradient = ctx.createRadialGradient(size / 2, size / 2, size / 2 * CONFIG.walkVignetteClearRatio,
      size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(6, 18, 22, 0)');
    gradient.addColorStop(1, 'rgba(6, 18, 22, 1)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    var texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.vignetteMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      fog: false
    });
    // 1.6 m wide at 0.5 m reaches 58 degrees to each side, past the
    // Quest 2's field of view, so the dark edge is seen; the ring starts
    // at walkVignetteClearRatio of that radius (0.36: about 30 degrees).
    this.vignette = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), this.vignetteMaterial);
    this.vignette.position.z = -0.5;
    // Above the game and the reticle (9000), below the fade (10000).
    this.vignette.renderOrder = 9500;
    this.vignette.frustumCulled = false;
    this.vignette.visible = false;
    camera.object3D.add(this.vignette);
  },

  updateVignette: function (dt) {
    if (!this.vignette) return;
    var target = this.walking ? CONFIG.walkVignetteOpacity : 0;
    var step = CONFIG.walkVignetteOpacity * dt / CONFIG.walkVignetteFadeSeconds;
    if (this.vignetteOpacity < target) this.vignetteOpacity = Math.min(target, this.vignetteOpacity + step);
    else if (this.vignetteOpacity > target) this.vignetteOpacity = Math.max(target, this.vignetteOpacity - step);
    this.vignetteMaterial.opacity = this.vignetteOpacity;
    this.vignette.visible = this.vignetteOpacity > 0.001;
  },

  remove: function () {
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    this.el.removeEventListener('loaded', this.onSceneLoaded);
    if (this.vignette) {
      this.vignette.parent.remove(this.vignette);
      this.vignette.geometry.dispose();
      this.vignetteMaterial.map.dispose();
      this.vignetteMaterial.dispose();
    }
  }
});
