import { CONFIG } from '../config.js';
import { profileValue } from '../profiles.js';
import { PlayFront } from '../core/play-front.js';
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
// Placed once in front of the camera's horizontal facing (and set as
// the front, see play-front.js); placed again when entering VR before
// the first hit, since the head pose only arrives then. A profile switch
// hides it, and shows it again if the new profile uses it.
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
      get alive() { return self.active && !self.leaving; },
      containsPoint: (pos) => this.containsPoint(pos),
      rayHit: (origin, dir, out) => this.rayHit(origin, dir, out)
    };
    aimTargets.push(this.target);

    this.onHit = (evt) => this.registerHit(evt.detail && evt.detail.point);
    this.onProfileChanged = () => {
      this.hide();
      this.show();
    };
    this.onEnterVR = () => {
      if (this.vrTimer) clearTimeout(this.vrTimer);
      this.vrTimer = setTimeout(() => {
        this.vrTimer = null;
        if (this.active && !this.leaving && this.hits === 0) this.show();
      }, CONFIG.startFlakeVRPlaceDelayMs);
    };
    this.flakeEl.addEventListener('snowball-hit', this.onHit);
    this.el.addEventListener('profile-changed', this.onProfileChanged);
    this.el.addEventListener('enter-vr', this.onEnterVR);

    var attach = () => { this.loadTimer = setTimeout(() => this.show(), 300); };
    if (this.el.hasLoaded) attach();
    else this.el.addEventListener('loaded', attach, { once: true });
  },

  show: function () {
    if (!profileValue('startFlakeEnabled')) return;
    var camera = this.el.camera;
    if (!camera) return;
    var THREE = AFRAME.THREE;
    var camPos = new THREE.Vector3();
    var forward = new THREE.Vector3();
    camera.updateMatrixWorld();
    camera.getWorldPosition(camPos);
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
    forward.normalize();
    PlayFront.setFromDirection(forward);

    var obj = this.flakeEl.object3D;
    obj.position.copy(camPos).addScaledVector(forward, CONFIG.startFlakeDistance);
    obj.position.y = camPos.y + CONFIG.startFlakeHeightOffset;
    obj.rotation.set(0, Math.atan2(camPos.x - obj.position.x, camPos.z - obj.position.z), 0);
    this.baseY = obj.position.y;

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
    }
  },

  tick: function (time, delta) {
    this.lastTime = time;
    if (!this.active) return;
    var dt = Math.min(delta / 1000, 0.1);
    var obj = this.flakeEl.object3D;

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
    clearTimeout(this.vrTimer);
    var i = aimTargets.indexOf(this.target);
    if (i !== -1) aimTargets.splice(i, 1);
    this.flakeEl.removeEventListener('snowball-hit', this.onHit);
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    this.el.removeEventListener('enter-vr', this.onEnterVR);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
});
