import { CONFIG } from '../config.js';

// ---------------------------------------------------------------------
// stop-mounds (stage 6): lives on <a-scene>. A fixed pool of low snow
// mounds that lift the far row of a big Care stop (see
// js/core/stop-placement.js), so the snowmen behind show above the near
// row. Built once; showing, sinking and hiding only change visibility
// and scale, so nothing is created during play.
//
// Unlit (MeshBasicMaterial), like the ground and the sky (lesson 1 in
// PROGRESS.md), with the current ground photo as texture and a light
// baked shading in the vertex colors so the dome does not read as a
// flat disc. Fogged like the ground.
//
// wave-director drives it: show() at the black moment of a stop fade
// (or with a short rise when no fade hides it), sink(i) after the
// snowman on mound i explodes, hideAll() on a profile switch.
// ---------------------------------------------------------------------
var POOL_SIZE = 6; // largest Care group (data/stop-table.js)

AFRAME.registerComponent('stop-mounds', {
  init: function () {
    var THREE = AFRAME.THREE;
    this.geometry = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    var normals = this.geometry.attributes.normal;
    var colors = new Float32Array(normals.count * 3);
    var light = new THREE.Vector3(0.4, 1, 0.3).normalize();
    for (var i = 0; i < normals.count; i++) {
      var shade = 0.9 + 0.1 * (normals.getX(i) * light.x + normals.getY(i) * light.y +
        normals.getZ(i) * light.z);
      colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = shade;
    }
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.material = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.textures = new Map(); // ground image -> its texture for the dome

    this.mounds = [];
    for (var m = 0; m < POOL_SIZE; m++) {
      var mesh = new THREE.Mesh(this.geometry, this.material);
      mesh.visible = false;
      mesh.scale.set(CONFIG.moundRadius, CONFIG.moundHeight, CONFIG.moundRadius);
      this.el.object3D.add(mesh);
      // state: hidden | rising | up | sinking
      this.mounds.push({ mesh: mesh, state: 'hidden', startedAt: 0 });
    }

    this.onProfileChanged = () => this.hideAll();
    this.el.addEventListener('profile-changed', this.onProfileChanged);
  },

  // positions: [{x, z}], at most POOL_SIZE. Hides every other mound.
  // rise: grow out of the snow (true) or appear at once (false, used
  // while the stop fade is black).
  show: function (positions, rise) {
    this.syncTexture();
    var now = performance.now();
    for (var i = 0; i < this.mounds.length; i++) {
      var mound = this.mounds[i];
      if (i >= positions.length) {
        this.hide(mound);
        continue;
      }
      mound.mesh.position.set(positions[i].x, 0, positions[i].z);
      mound.mesh.visible = true;
      mound.state = rise ? 'rising' : 'up';
      mound.startedAt = now;
      mound.mesh.scale.y = rise ? 0.001 : CONFIG.moundHeight;
    }
  },

  sink: function (index) {
    var mound = this.mounds[index];
    if (!mound || mound.state === 'hidden' || mound.state === 'sinking') return;
    mound.state = 'sinking';
    mound.startedAt = performance.now();
  },

  hideAll: function () {
    for (var i = 0; i < this.mounds.length; i++) this.hide(this.mounds[i]);
  },

  hide: function (mound) {
    mound.state = 'hidden';
    mound.mesh.visible = false;
  },

  // The dome uses the current ground photo, at a repeat that keeps the
  // snow grain close to the ground's (6 tiles over its 19 m width).
  syncTexture: function () {
    var ground = this.el.querySelector('a-circle');
    var groundMesh = ground && ground.getObject3D('mesh');
    var groundMap = groundMesh && groundMesh.material.map;
    if (!groundMap || !groundMap.image) return;
    var texture = this.textures.get(groundMap.image);
    if (!texture) {
      texture = groundMap.clone();
      texture.wrapS = texture.wrapT = AFRAME.THREE.RepeatWrapping;
      texture.repeat.set(2, 0.35);
      texture.needsUpdate = true;
      this.textures.set(groundMap.image, texture);
    }
    if (this.material.map !== texture) {
      this.material.map = texture;
      this.material.needsUpdate = true;
    }
  },

  tick: function () {
    var now = performance.now();
    for (var i = 0; i < this.mounds.length; i++) {
      var mound = this.mounds[i];
      if (mound.state !== 'rising' && mound.state !== 'sinking') continue;
      var seconds = mound.state === 'rising' ? CONFIG.moundGrowSeconds : CONFIG.moundSinkSeconds;
      var t = Math.min(1, (now - mound.startedAt) / 1000 / seconds);
      var eased = t * t * (3 - 2 * t);
      var amount = mound.state === 'rising' ? eased : 1 - eased;
      mound.mesh.scale.y = Math.max(0.001, amount * CONFIG.moundHeight);
      if (t < 1) continue;
      if (mound.state === 'rising') mound.state = 'up';
      else this.hide(mound);
    }
  },

  remove: function () {
    this.el.removeEventListener('profile-changed', this.onProfileChanged);
    for (var i = 0; i < this.mounds.length; i++) this.el.object3D.remove(this.mounds[i].mesh);
    this.geometry.dispose();
    this.material.dispose();
    this.textures.forEach(function (texture) { texture.dispose(); });
  }
});
