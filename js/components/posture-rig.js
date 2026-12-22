import { CONFIG } from '../config.js';
import { I18N, LANG } from '../i18n.js';
import { profileValue } from '../profiles.js';
import { PlayFront } from '../core/play-front.js';
import { createTextPlane } from '../core/canvas-text.js';

// ---------------------------------------------------------------------
// posture-rig: lives on the #rig entity that holds the camera and both
// hands (index.html). The posture recenter of profiles with
// postureRecenterEnabled (Care), docs/GUIDELINES.md section 3: the game
// can be played seated, reclined or lying down.
//
// A recenter shows "look straight ahead" and waits until the head has
// stayed still (within postureStillToleranceDeg) for postureStillSeconds;
// any larger move restarts the wait. Then the rig turns so that the
// current gaze becomes the front (always world -Z, see play-front.js),
// with the eyes at postureEyeHeight:
// - seated (gaze within postureSeatedMaxPitchDeg of the horizontal):
//   turn only left and right, so the floor never tilts;
// - reclined or lying down: full turn, the head's whole orientation
//   becomes "upright, looking at the front".
// The world itself never moves, so snowmen already placed stay where
// they are, in front.
//
// What starts a recenter:
// - entering VR;
// - before the game starts, a gaze more than postureDriftAngleDeg away
//   from the front for postureDriftHoldSeconds (the headset went from
//   the adult to the player);
// - during the game, only the adult: button B (right controller), a
//   Quest system recenter (the reference space 'reset' event), or the R
//   key on desktop (for tests; mouse-look up, then R, acts like lying
//   down).
//
// While it runs, the scene has the 'posture-recentering' state (the
// automatic throw pauses, see head-aim.js) and gets
// 'posture-recenter-start'; when done it gets 'posture-recentered'.
// Profiles without it (Play) leave the rig untouched: real height and
// facing, as before. No per-frame allocation.
// ---------------------------------------------------------------------
AFRAME.registerComponent('posture-rig', {
  init: function () {
    var THREE = AFRAME.THREE;
    this.recentering = false;
    this.stillSince = 0;
    this.driftSince = null;
    this.messageAlpha = 0;
    this.boundSpace = null;
    this.anchorDir = new THREE.Vector3();
    this.headDir = new THREE.Vector3();
    this.worldDir = new THREE.Vector3();
    this.headPos = new THREE.Vector3();
    this.headQuat = new THREE.Quaternion();
    this.headScale = new THREE.Vector3();
    this.rigQuat = new THREE.Quaternion();
    this.rigInverse = new THREE.Matrix4();
    this.headMatrix = new THREE.Matrix4();
    this.yAxis = new THREE.Vector3(0, 1, 0);

    this.cameraEl = this.el.querySelector('[camera]');
    this.rightHand = this.el.querySelector('#rightHand');
    if (!this.cameraEl || !this.rightHand) {
      throw new Error('[posture-rig] Expected the camera and #rightHand inside the rig.');
    }

    // "Look straight ahead", fixed to the view: the front is not known
    // yet, so it cannot be placed in the world.
    this.message = createTextPlane({
      width: 0.9, height: 0.16,
      canvasWidth: 1152, canvasHeight: 205,
      text: I18N[LANG].postureLookAhead, align: 'center', color: '#E2FBF4', fontSize: 64,
      background: 'rgba(6, 32, 30, 0.7)', backgroundRadius: 32
    });
    var mat = this.message.mesh.material;
    mat.depthTest = false;
    mat.fog = false;
    mat.opacity = 0;
    // Above the game and the reticle (9000), below the landscape fade (10000).
    this.message.mesh.renderOrder = 9500;
    this.message.mesh.position.set(0, 0, -CONFIG.postureMessageDistance);
    this.message.mesh.visible = false;
    this.cameraEl.object3D.add(this.message.mesh);

    var scene = this.el.sceneEl;
    this.onEnterVR = () => {
      this.driftSince = null;
      if (profileValue('postureRecenterEnabled')) this.begin();
    };
    this.onExitVR = () => {
      this.cancel();
      this.resetRig();
    };
    this.onProfileChanged = () => {
      this.cancel();
      this.resetRig();
      if (profileValue('postureRecenterEnabled') && scene.is('vr-mode')) this.begin();
    };
    this.onAdultRecenter = () => {
      if (profileValue('postureRecenterEnabled')) this.begin();
    };
    this.onKeyDown = (evt) => {
      if (evt.code !== 'KeyR' || evt.repeat || evt.shiftKey || evt.ctrlKey || evt.altKey || evt.metaKey) return;
      evt.preventDefault();
      this.onAdultRecenter();
    };
    scene.addEventListener('enter-vr', this.onEnterVR);
    scene.addEventListener('exit-vr', this.onExitVR);
    scene.addEventListener('profile-changed', this.onProfileChanged);
    this.rightHand.addEventListener('bbuttondown', this.onAdultRecenter);
    window.addEventListener('keydown', this.onKeyDown);
  },

  // Starts (or restarts) a recenter.
  begin: function () {
    var scene = this.el.sceneEl;
    this.readHead();
    this.anchorDir.copy(this.headDir);
    this.stillSince = scene.time;
    this.driftSince = null;
    if (!this.recentering) {
      this.recentering = true;
      scene.addState('posture-recentering');
      scene.emit('posture-recenter-start');
    }
  },

  cancel: function () {
    if (!this.recentering) return;
    this.recentering = false;
    this.el.sceneEl.removeState('posture-recentering');
  },

  resetRig: function () {
    this.el.object3D.position.set(0, 0, 0);
    this.el.object3D.quaternion.identity();
  },

  // Head pose in the rig's own frame: what the headset (or desktop
  // mouse-look) gives, before the rig's turn. Read from world matrices,
  // since in VR the pose sits on the three.js camera inside the camera
  // entity, not on the entity itself.
  readHead: function () {
    var camera = this.el.sceneEl.camera;
    this.el.object3D.updateMatrixWorld(true);
    if (camera) camera.updateMatrixWorld();
    this.rigInverse.copy(this.el.object3D.matrixWorld).invert();
    this.headMatrix.multiplyMatrices(this.rigInverse, camera ? camera.matrixWorld : this.cameraEl.object3D.matrixWorld);
    this.headMatrix.decompose(this.headPos, this.headQuat, this.headScale);
    this.headDir.set(0, 0, -1).applyQuaternion(this.headQuat);
  },

  tick: function (time, delta) {
    var scene = this.el.sceneEl;
    this.bindResetEvent();
    this.updateMessage(Math.min(delta / 1000, 0.1));

    if (!this.recentering) {
      this.watchDrift(time);
      return;
    }
    this.readHead();
    if (!isFinite(this.headDir.x)) return;
    if (this.headDir.angleTo(this.anchorDir) * 180 / Math.PI > CONFIG.postureStillToleranceDeg) {
      this.anchorDir.copy(this.headDir);
      this.stillSince = time;
      return;
    }
    if (time - this.stillSince >= CONFIG.postureStillSeconds * 1000) this.apply();
  },

  // Turns the rig so the current gaze becomes the front (world -Z), with
  // the eyes at postureEyeHeight above the origin.
  apply: function () {
    var obj = this.el.object3D;
    var pitchDeg = Math.asin(Math.max(-1, Math.min(1, this.headDir.y))) * 180 / Math.PI;
    var seated = Math.abs(pitchDeg) <= CONFIG.postureSeatedMaxPitchDeg;
    if (seated) {
      var yaw = Math.atan2(-this.headDir.x, -this.headDir.z);
      this.rigQuat.setFromAxisAngle(this.yAxis, -yaw);
    } else {
      this.rigQuat.copy(this.headQuat).invert();
    }
    obj.quaternion.copy(this.rigQuat);
    this.headPos.applyQuaternion(this.rigQuat);
    obj.position.set(-this.headPos.x, CONFIG.postureEyeHeight - this.headPos.y, -this.headPos.z);
    obj.updateMatrixWorld(true);

    this.cancel();
    console.log('[posture-rig] recentered: ' + (seated ? 'seated (turn left/right only)' : 'reclined or lying (full turn)') +
      ', gaze pitch ' + pitchDeg.toFixed(0) + ' deg');
    this.el.sceneEl.emit('posture-recentered', { seated: seated });
  },

  // Before the game starts only: a gaze far from the front for a while
  // means the headset changed head, so recenter again.
  watchDrift: function (time) {
    var scene = this.el.sceneEl;
    var waves = scene.components['wave-director'];
    if (!profileValue('postureRecenterEnabled') || !scene.is('vr-mode') ||
        (waves && waves.gameStarted)) {
      this.driftSince = null;
      return;
    }
    var camera = scene.camera;
    if (!camera) return;
    camera.getWorldDirection(this.worldDir); // a camera's view direction (-Z)
    if (PlayFront.angleFromDeg(this.worldDir) <= CONFIG.postureDriftAngleDeg) {
      this.driftSince = null;
      return;
    }
    if (this.driftSince === null) this.driftSince = time;
    if (time - this.driftSince >= CONFIG.postureDriftHoldSeconds * 1000) this.begin();
  },

  // The Quest system recenter fires 'reset' on the XR reference space,
  // which only exists once the session has started (and may change).
  bindResetEvent: function () {
    var xr = this.el.sceneEl.renderer && this.el.sceneEl.renderer.xr;
    var space = xr && xr.isPresenting ? xr.getReferenceSpace() : null;
    if (space === this.boundSpace) return;
    if (this.boundSpace) this.boundSpace.removeEventListener('reset', this.onAdultRecenter);
    this.boundSpace = space;
    if (space) space.addEventListener('reset', this.onAdultRecenter);
  },

  updateMessage: function (dt) {
    var step = dt / CONFIG.postureMessageFadeSeconds;
    this.messageAlpha = this.recentering
      ? Math.min(1, this.messageAlpha + step)
      : Math.max(0, this.messageAlpha - step);
    this.message.mesh.visible = this.messageAlpha > 0;
    this.message.mesh.material.opacity = this.messageAlpha;
  },

  remove: function () {
    var scene = this.el.sceneEl;
    this.cancel();
    if (this.boundSpace) this.boundSpace.removeEventListener('reset', this.onAdultRecenter);
    scene.removeEventListener('enter-vr', this.onEnterVR);
    scene.removeEventListener('exit-vr', this.onExitVR);
    scene.removeEventListener('profile-changed', this.onProfileChanged);
    this.rightHand.removeEventListener('bbuttondown', this.onAdultRecenter);
    window.removeEventListener('keydown', this.onKeyDown);
    this.cameraEl.object3D.remove(this.message.mesh);
    this.message.mesh.geometry.dispose();
    this.message.mesh.material.map.dispose();
    this.message.mesh.material.dispose();
  }
});
