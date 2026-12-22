import { CONFIG } from '../config.js';
import { profileValue } from '../profiles.js';
import { placementDirection } from '../core/play-front.js';
import { getStartFlakeTexture } from '../core/textures.js';
import { aimTargets } from '../registry/aim-targets.js';

// ---------------------------------------------------------------------
// start-flake: lives on <a-scene>. The start of profiles with
// startFlakeEnabled (Care): instead of a text panel, a big snowflake
// floats in front of the player. head-aim throws at it on its own, so
// the player learns to aim with the head without reading anything.
// After startFlakeHits hits (hits, not throws: missing never starts the
// game by itself) it grows, fades out and emits 'start-game'.
//
// Each hit gets a soft answer, never a flash: a small pop, a turn and a
// slightly deeper ice tint, plus the usual impact sound.
//
// It never starts in the center of view, where the reticle already is
// (it would be hit at once, with no head movement): it starts to one
// side and, after each hit, glides to the next spot of
// startFlakeSpots, so the player turns the head three times.
//
// Spots are measured from the front (play-front.js) and the eyes when
// shown. Before the game starts, a posture recenter (posture-rig.js)
// hides it and shows it again, from its first spot, once the recenter
// is done: entering VR, or the headset passing to the player. A profile
// switch hides it, and shows it again if the new profile uses it.
// ---------------------------------------------------------------------
AFRAME.registerComponent('start-flake', {
  init: function () {
    var THREE = AFRAME.THREE;
    this.active = false;
    this.leaving = false;
    this.hits = 0;
    this.hitStartedAt = -Infinity;
    this.leaveStartedAt = 0;
    this.spin = 0;
    this.spinTarget = 0;
    this.lastTime = 0;
    this.scratch = new THREE.Vector3();
    this.origin = new THREE.Vector3();   // camera position when shown
    this.forward = new THREE.Vector3();  // horizontal front when shown
    this.moveFrom = new THREE.Vector3();
    this.moveTo = new THREE.Vector3();
    this.moveStartedAt = -Infinity;
    this.baseColor = new THREE.Color('#FFFFFF');
    this.tintColor = new THREE.Color(CONFIG.colors.startFlakeTint);

    // A child entity, so the 'snowball-hit' event has its own target.
    this.flakeEl = document.createElement('a-entity');
    this.el.appendChild(this.flakeEl);
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.startFlakeSize, CONFIG.startFlakeSize),
      new THREE.MeshBasicMaterial({
        map: getStartFlakeTexture(),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
      })
    );
    this.mesh.visible = false;
    this.flakeEl.object3D.add(this.mesh);

    var self = this;
    this.target = {
      el: this.flakeEl,
      // Not while gliding: each hit lands on its own spot, and the
      // automatic throw pauses during the glide.
      get alive() { return self.active && !self.leaving && !self.isMoving(); },
      containsPoint: (pos) => this.containsPoint(pos),
      rayHit: (origin, dir, out) => this.rayHit(origin, dir, out)
    };
    aimTargets.push(this.target);

    this.onHit = (evt) => this.registerHit(evt.detail && evt.detail.point);
    this.onProfileChanged = () => {
      this.hide();
      this.show();
    };
    this.onRecenterStart = () => {
      if (this.beforeGame()) this.hide();
    };
    this.onRecentered = () => {
      if (this.beforeGame()) this.show();
    };
    this.flakeEl.addEventListener('snowball-hit', this.onHit);
    this.el.addEventListener('profile-changed', this.onProfileChanged);
    this.el.addEventListener('posture-recenter-start', this.onRecenterStart);
    this.el.addEventListener('posture-recentered', this.onRecentered);

    var attach = () => { this.loadTimer = setTimeout(() => this.show(), 300); };
    if (this.el.hasLoaded) attach();
    else this.el.addEventListener('loaded', attach, { once: true });
  },

  show: function () {
    if (!profileValue('startFlakeEnabled')) return;
    // During a posture recenter the front is not known yet: it is shown
    // when the recenter ends ('posture-recentered').
    if (this.el.is('posture-recentering')) return;
    var camera = this.el.camera;
    if (!camera) return;
    camera.updateMatrixWorld();
    camera.getWorldPosition(this.origin);
    placementDirection(camera, this.forward);

    this.spotPosition(0, this.moveTo);
    this.moveFrom.copy(this.moveTo);
    this.moveStartedAt = -Infinity;
    this.placeAt(this.moveTo);

    this.hits = 0;
    this.leaving = false;
    this.spin = this.spinTarget = 0;
    this.hitStartedAt = -Infinity;
    this.mesh.rotation.z = 0;
    this.mesh.scale.set(1, 1, 1);
    this.mesh.material.opacity = 1;
    this.mesh.material.color.copy(this.baseColor);
    this.mesh.visible = true;
    this.active = true;
  },

  // The flake belongs to the time before the game: not leaving (its
  // last hit already counted) and no round started yet.
  beforeGame: function () {
    if (!profileValue('startFlakeEnabled') || this.leaving) return false;
    var waves = this.el.components['wave-director'];
    return !(waves && waves.gameStarted);
  },

  isMoving: function () {
    return this.moveStartedAt !== -Infinity;
  },

  // World position of spot `index` of startFlakeSpots.
  spotPosition: function (index, out) {
    var spots = CONFIG.startFlakeSpots;
    var spot = spots[Math.min(index, spots.length - 1)];
    var a = spot[0] * Math.PI / 180;
    // Right of the front, on the ground plane: (-forward.z, 0, forward.x).
    var dx = this.forward.x * Math.cos(a) - this.forward.z * Math.sin(a);
    var dz = this.forward.z * Math.cos(a) + this.forward.x * Math.sin(a);
    out.set(
      this.origin.x + dx * CONFIG.startFlakeDistance,
      this.origin.y + spot[1],
      this.origin.z + dz * CONFIG.startFlakeDistance
    );
    return out;
  },

  // Moves the flake (before the bob) and turns it to face the player.
  placeAt: function (pos) {
    var obj = this.flakeEl.object3D;
    obj.position.copy(pos);
    obj.rotation.set(0, Math.atan2(this.origin.x - pos.x, this.origin.z - pos.z), 0);
    this.baseY = pos.y;
  },

  hide: function () {
    this.active = false;
    this.leaving = false;
    this.mesh.visible = false;
  },

  // A snowball hits inside a sphere around the flake's center.
  containsPoint: function (pos) {
    var r = CONFIG.startFlakeSize * 0.5 * CONFIG.startFlakeHitRadiusRatio;
    return pos.distanceToSquared(this.flakeEl.object3D.position) <= r * r;
  },

  // Ray against the same sphere; the outline sits on the flake's plane
  // (the ray's closest point to its center), and the ball goes there.
  rayHit: function (origin, dir, out) {
    var c = this.flakeEl.object3D.position;
    var r = CONFIG.startFlakeSize * 0.5 * CONFIG.startFlakeHitRadiusRatio;
    this.scratch.copy(c).sub(origin);
    var mid = this.scratch.dot(dir);
    if (mid <= 0) return -1;
    var distSq = this.scratch.lengthSq() - mid * mid;
    if (distSq > r * r) return -1;
    out.copy(origin).addScaledVector(dir, mid);
    return mid;
  },

  registerHit: function (point) {
    if (!this.active || this.leaving) return;
    this.hits++;
    this.hitStartedAt = this.lastTime;
    this.spinTarget += CONFIG.startFlakeHitTurnDeg * Math.PI / 180;
    var amount = Math.min(1, this.hits / CONFIG.startFlakeHits);
    this.mesh.material.color.copy(this.baseColor).lerp(this.tintColor, amount);
    var sound = this.el.components['sound-manager'];
    if (sound && point) sound.playImpact(point, CONFIG.volume.hit, 0);
    if (this.hits >= CONFIG.startFlakeHits) {
      this.leaving = true;
      this.leaveStartedAt = this.lastTime;
      return;
    }
    // Glide to the next spot, from wherever it is now.
    this.moveFrom.copy(this.flakeEl.object3D.position);
    this.moveFrom.y = this.baseY;
    this.spotPosition(this.hits, this.moveTo);
    this.moveStartedAt = this.lastTime;
  },

  tick: function (time, delta) {
    this.lastTime = time;
    if (!this.active) return;
    var dt = Math.min(delta / 1000, 0.1);
    var obj = this.flakeEl.object3D;

    // Glide between spots, eased in and out (smoothstep).
    var m = (time - this.moveStartedAt) / 1000 / CONFIG.startFlakeMoveSeconds;
    if (m >= 0 && m < 1) {
      var e = m * m * (3 - 2 * m);
      this.scratch.copy(this.moveFrom).lerp(this.moveTo, e);
      this.placeAt(this.scratch);
    } else if (m >= 1 && this.moveStartedAt !== -Infinity) {
      this.placeAt(this.moveTo);
      this.moveStartedAt = -Infinity;
    }

    // Gentle float, and the turn of each hit eased in.
    obj.position.y = this.baseY + CONFIG.startFlakeBobAmplitude *
      Math.sin(time / 1000 * Math.PI * 2 / CONFIG.startFlakeBobPeriod);
    this.spin += (this.spinTarget - this.spin) * Math.min(1, dt * 6);
    this.mesh.rotation.z = this.spin;

    var scale = 1;
    var hitAge = (time - this.hitStartedAt) / 1000;
    if (hitAge < CONFIG.startFlakeHitPopSeconds) {
      scale += CONFIG.startFlakeHitPopScale * Math.sin(Math.PI * hitAge / CONFIG.startFlakeHitPopSeconds);
    }

    if (this.leaving) {
      var t = (time - this.leaveStartedAt) / 1000 / CONFIG.startFlakeLeaveSeconds;
      if (t >= 1) {
        this.hide();
        this.el.emit('start-game');
        return;
      }
      scale *= 1 + (CONFIG.startFlakeLeaveScale - 1) * t;
      this.mesh.material.opacity = 1 - t;
    }
    this.mesh.scale.set(scale, scale, 1);
  },

  remove: function () {
    clearTimeout(this.loadTimer);
    var i = aimTargets.indexOf(this.target);
    if (i !== -1) aimTargets.splice(i, 1);
    this.flakeEl.removeEventListener('snowball-hit', this.onHit);
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    this.el.removeEventListener('posture-recenter-start', this.onRecenterStart);
    this.el.removeEventListener('posture-recentered', this.onRecentered);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
});
