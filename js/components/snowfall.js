import { CONFIG } from '../config.js';
import { profileValue } from '../profiles.js';

// ---------------------------------------------------------------------
// snowfall (stage 7): lives on <a-scene>. Slow falling snow around the
// player: one THREE.Points system (1 draw call), flakes in world
// coordinates, so they drift past during the walk instead of moving
// with the player. A flake that leaves the box around the eyes
// (snowfallHalfWidth to each side, snowfallHeight tall) comes back on
// the other side. Fogged like the rest of the scene. Active only in
// profiles with stopsEnabled (Care). No per-frame allocation.
// ---------------------------------------------------------------------
AFRAME.registerComponent('snowfall', {
  init: function () {
    var THREE = AFRAME.THREE;
    var count = CONFIG.snowfallCount;
    var half = CONFIG.snowfallHalfWidth;
    this.positions = new Float32Array(count * 3);
    this.phases = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      this.positions[i * 3] = (Math.random() * 2 - 1) * half;
      this.positions[i * 3 + 1] = Math.random() * CONFIG.snowfallHeight;
      this.positions[i * 3 + 2] = (Math.random() * 2 - 1) * half;
      this.phases[i] = Math.random() * Math.PI * 2;
    }
    var geometry = new THREE.BufferGeometry();
    this.positionAttribute = new THREE.BufferAttribute(this.positions, 3);
    this.positionAttribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.positionAttribute);
    this.material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: CONFIG.snowfallSize,
      sizeAttenuation: true,
      map: flakeTexture(),
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.el.object3D.add(this.points);
    this.eye = new THREE.Vector3();
    this.time = 0;

    this.onProfileChanged = () => { this.points.visible = profileValue('stopsEnabled'); };
    this.el.addEventListener('profile-changed', this.onProfileChanged);
    this.onProfileChanged();
  },

  tick: function (time, delta) {
    if (!this.points.visible || !this.el.camera) return;
    var dt = Math.min((delta || 0) / 1000, 0.1);
    this.time += dt;
    this.el.camera.getWorldPosition(this.eye);
    var half = CONFIG.snowfallHalfWidth;
    var height = CONFIG.snowfallHeight;
    var fall = CONFIG.snowfallSpeed * dt;
    var p = this.positions;
    for (var i = 0; i < this.phases.length; i++) {
      var ix = i * 3;
      p[ix] += Math.sin(this.time * 0.6 + this.phases[i]) * 0.08 * dt;
      p[ix + 1] -= fall;
      if (p[ix + 1] < 0) p[ix + 1] += height;
      // Wrap around the eyes, so the box follows the player.
      if (p[ix] < this.eye.x - half) p[ix] += 2 * half;
      else if (p[ix] > this.eye.x + half) p[ix] -= 2 * half;
      if (p[ix + 2] < this.eye.z - half) p[ix + 2] += 2 * half;
      else if (p[ix + 2] > this.eye.z + half) p[ix + 2] -= 2 * half;
    }
    this.positionAttribute.needsUpdate = true;
  },

  remove: function () {
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    this.el.object3D.remove(this.points);
    this.points.geometry.dispose();
    this.material.map.dispose();
    this.material.dispose();
  }
});

// A soft round flake.
function flakeTexture() {
  var size = 32;
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  var ctx = canvas.getContext('2d');
  var gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.7)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  var texture = new AFRAME.THREE.CanvasTexture(canvas);
  texture.colorSpace = AFRAME.THREE.SRGBColorSpace;
  return texture;
}
