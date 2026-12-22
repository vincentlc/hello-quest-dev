import { CONFIG } from '../config.js';
import { profileValue } from '../profiles.js';
import { PlayFront } from '../core/play-front.js';

// ---------------------------------------------------------------------
// walk-guide (stage 7): a penguin that leads the walk between stops.
// Lives on its own entity, created by this component on <a-scene>.
// Active only in profiles with stopsEnabled (Care), once the game has
// started.
//
// - While walking it walks ahead of the player, in the center (the
//   automatic throw is paused then), facing the front: something to
//   follow, moving with the player.
// - At a stop it steps aside (guideStopOffset, about 30 degrees to the
//   right, out of the snowmen's 25 degree field), turns to the player
//   and waits (Idle). It is not a target: snowballs ignore it, and the
//   automatic throw holds while the outline is on it (head-aim.js asks
//   gazeHit). If the player keeps looking at it (guideReactLookSeconds)
//   it answers with one of its own gestures (shake, preen, bray; no
//   sound), at most once every guideReactCooldownSeconds.
// Its place follows #travel, so it moves exactly with the player; place
// and facing change smoothly (guideMoveSeconds).
//
// Model: CC-BY penguin (ASSETS.md), scaled at load from its own
// bounding box to CONFIG.guideHeight and set on the ground. Its Walk and
// Idle animations play through a THREE.AnimationMixer (A-Frame 1.7.0
// has no animation-mixer component of its own).
// No per-frame allocation.
// ---------------------------------------------------------------------
AFRAME.registerComponent('walk-guide', {
  init: function () {
    var THREE = AFRAME.THREE;
    this.guide = document.createElement('a-entity');
    this.guide.setAttribute('gltf-model', 'url(' + CONFIG.guideModel + ')');
    this.guide.object3D.visible = false;
    this.el.appendChild(this.guide);

    this.mixer = null;
    this.actions = {};
    // 'walk', 'idle' or a gesture name.
    this.animState = null;
    this.gesture = null;      // gesture playing, or null
    this.gestureIndex = 0;
    this.lookTime = 0;
    this.cooldown = 0;
    this.right = CONFIG.guideStopOffset.right;
    this.ahead = CONFIG.guideStopOffset.ahead;
    this.yaw = 0;
    this.placed = false;
    this.eye = new THREE.Vector3();
    this.gaze = new THREE.Vector3();

    this.onModelLoaded = () => this.setupModel();
    this.guide.addEventListener('model-loaded', this.onModelLoaded);
    this.onProfileChanged = () => { this.placed = false; };
    this.el.addEventListener('profile-changed', this.onProfileChanged);
  },

  setupModel: function () {
    var THREE = AFRAME.THREE;
    var model = this.guide.getObject3D('mesh');
    if (!model) return;
    var box = new THREE.Box3().setFromObject(model);
    var height = box.max.y - box.min.y;
    if (height > 0) {
      var scale = CONFIG.guideHeight / height;
      this.guide.object3D.scale.setScalar(scale);
      // On the ground, and centered on its own origin so it turns in place.
      model.position.x -= (box.min.x + box.max.x) / 2;
      model.position.y -= box.min.y;
      model.position.z -= (box.min.z + box.max.z) / 2;
    }
    model.rotation.y = CONFIG.guideModelYawDeg * Math.PI / 180;

    this.mixer = new THREE.AnimationMixer(model);
    (model.animations || []).forEach((clip) => {
      var name = clip.name.toLowerCase();
      if (name === 'walk' || name === 'idle') this.actions[name] = this.mixer.clipAction(clip);
      if (CONFIG.guideGestures.indexOf(name) !== -1) {
        var action = this.mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true; // holds the last pose for the cross-fade back
        this.actions[name] = action;
      }
    });
    this.onGestureFinished = (e) => {
      if (this.gesture && e.action === this.actions[this.gesture]) this.gesture = null;
    };
    this.mixer.addEventListener('finished', this.onGestureFinished);
    if (this.actions.walk) this.actions.walk.timeScale = CONFIG.guideWalkTimeScale;
    if (!this.actions.walk || !this.actions.idle) {
      console.warn('[walk-guide] Walk or Idle animation missing in ' + CONFIG.guideModel);
    }
    this.setAnimation('idle');
  },

  // Not named `play`: that is an A-Frame lifecycle method.
  setAnimation: function (state) {
    if (this.animState === state) return;
    var next = this.actions[state];
    var previous = this.animState && this.actions[this.animState];
    this.animState = state;
    if (!next) return;
    next.reset().play();
    if (previous) previous.crossFadeTo(next, CONFIG.guideCrossFadeSeconds, false);
  },

  // Distance along the gaze ray to the penguin (a vertical cylinder of
  // guideLookRadius around it, guideHeight tall), or -1 if the ray
  // misses it or it is hidden.
  gazeHit: function (eye, gaze) {
    if (!this.guide.object3D.visible) return -1;
    var pos = this.guide.object3D.position;
    var a = gaze.x * gaze.x + gaze.z * gaze.z;
    if (a < 1e-6) return -1;
    var ox = eye.x - pos.x;
    var oz = eye.z - pos.z;
    var r = CONFIG.guideLookRadius;
    var b = 2 * (ox * gaze.x + oz * gaze.z);
    var c = ox * ox + oz * oz - r * r;
    var disc = b * b - 4 * a * c;
    if (disc < 0) return -1;
    var mid = -b / (2 * a);
    if (mid <= 0) return -1;
    var y = eye.y + gaze.y * mid;
    if (y < pos.y || y > pos.y + CONFIG.guideHeight + 0.1) return -1;
    return Math.max((-b - Math.sqrt(disc)) / (2 * a), 0.3);
  },

  tick: function (time, delta) {
    var waves = this.el.components['wave-director'];
    var active = profileValue('stopsEnabled') && waves && waves.gameStarted && this.mixer;
    this.guide.object3D.visible = !!active;
    if (!active) return;
    var dt = Math.min((delta || 0) / 1000, 0.1);
    var walk = this.el.components['stop-walk'];
    var walking = walk && walk.isWalking();
    var travel = walk && walk.travel;
    if (!travel || !this.el.camera) return;

    // Place: ahead in the center while walking, aside at a stop.
    var target = walking ? CONFIG.guideWalkOffset : CONFIG.guideStopOffset;
    var k = this.placed ? 1 - Math.exp(-dt / (CONFIG.guideMoveSeconds / 3)) : 1;
    this.right += (target.right - this.right) * k;
    this.ahead += (target.ahead - this.ahead) * k;
    var fx = PlayFront.x, fz = PlayFront.z;
    this.el.camera.getWorldPosition(this.eye);
    this.el.camera.getWorldDirection(this.gaze);
    var base = travel.object3D.position;
    var pos = this.guide.object3D.position;
    pos.set(base.x + fx * this.ahead - fz * this.right, 0, base.z + fz * this.ahead + fx * this.right);

    // Facing: the front while walking; the way it goes while it changes
    // place (never walking backwards); the player once it stands still
    // at a stop.
    var targetYaw;
    var dRight = target.right - this.right;
    var dAhead = target.ahead - this.ahead;
    var moving = walking || dRight * dRight + dAhead * dAhead > 0.05 * 0.05;
    if (walking) {
      targetYaw = Math.atan2(fx, fz);
    } else if (moving) {
      targetYaw = Math.atan2(fx * dAhead - fz * dRight, fz * dAhead + fx * dRight);
    } else {
      targetYaw = Math.atan2(this.eye.x - pos.x, this.eye.z - pos.z);
    }
    var turn = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
    this.yaw += turn * k;
    this.guide.object3D.rotation.y = this.yaw;
    this.placed = true;

    this.updateGesture(moving, dt);
    this.setAnimation(moving ? 'walk' : (this.gesture || 'idle'));
    this.mixer.update(dt);
  },

  // Looking at the penguin while it waits starts a gesture; walking
  // away cuts it short.
  updateGesture: function (moving, dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (moving) {
      this.gesture = null;
      this.lookTime = 0;
      return;
    }
    this.lookTime = this.gazeHit(this.eye, this.gaze) > 0 ? this.lookTime + dt : 0;
    if (this.gesture || this.cooldown > 0 || this.lookTime < CONFIG.guideReactLookSeconds) return;
    var gestures = CONFIG.guideGestures;
    for (var i = 0; i < gestures.length; i++) {
      var name = gestures[(this.gestureIndex + i) % gestures.length];
      if (!this.actions[name]) continue;
      this.gestureIndex = (this.gestureIndex + i + 1) % gestures.length;
      this.gesture = name;
      this.cooldown = CONFIG.guideReactCooldownSeconds;
      this.lookTime = 0;
      return;
    }
  },

  remove: function () {
    this.guide.removeEventListener('model-loaded', this.onModelLoaded);
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    if (this.mixer) {
      this.mixer.removeEventListener('finished', this.onGestureFinished);
      this.mixer.stopAllAction();
    }
    this.guide.parentNode.removeChild(this.guide);
  }
});
