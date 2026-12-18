import { CONFIG } from '../config.js';

// ---------------------------------------------------------------------
// crackGlowTexture: a soft cross-section gradient (transparent edges,
// glow color rising toward the middle, bright white-hot at the dead
// center) painted once and shared by every crack ribbon -- mapped
// along each ribbon's width (v: 0 to 1 edge to edge) and repeated
// uniformly along its length (u), it's what actually gives the ribbon
// its shine/glow. The earlier ribbon version used a flat solid color
// instead of this gradient and read as dull/flat by comparison even
// with identical hex colors -- a true soft falloff is what reads as
// "glowing", not just the right hue.
// ---------------------------------------------------------------------
var crackGlowTexture = null;
export function getCrackGlowTexture() {
  if (crackGlowTexture) return crackGlowTexture;
  var hex = CONFIG.colors.crackGlow;
  var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  var glow = (a) => 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  var h = 128;
  var canvas = document.createElement('canvas');
  canvas.width = 8; canvas.height = h;
  var ctx = canvas.getContext('2d');
  var grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.00, glow(0));
  grad.addColorStop(0.12, glow(0.25));
  grad.addColorStop(0.32, glow(0.55));
  grad.addColorStop(0.46, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.50, 'rgba(255,255,255,1)');
  grad.addColorStop(0.54, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.68, glow(0.55));
  grad.addColorStop(0.88, glow(0.25));
  grad.addColorStop(1.00, glow(0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 8, h);
  crackGlowTexture = new AFRAME.THREE.CanvasTexture(canvas);
  crackGlowTexture.wrapS = AFRAME.THREE.ClampToEdgeWrapping;
  crackGlowTexture.wrapT = AFRAME.THREE.ClampToEdgeWrapping;
  return crackGlowTexture;
}

// ---------------------------------------------------------------------
// circleSpriteTexture: a small soft-edged white circle, painted once on
// a canvas and shared by every trajectory-preview instance. WebGL point
// sprites render as plain squares unless given a `map` texture (with
// alphaTest to cut out the corners) -- this is that texture, round
// instead of square.
// ---------------------------------------------------------------------
var circleSpriteTexture = null;
export function getCircleSpriteTexture() {
  if (circleSpriteTexture) return circleSpriteTexture;
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  var ctx = canvas.getContext('2d');
  var gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  circleSpriteTexture = new AFRAME.THREE.CanvasTexture(canvas);
  return circleSpriteTexture;
}

// ---------------------------------------------------------------------
// snowflakeReticleTexture: the head-aim reticle (docs/GUIDELINES.md,
// section 3), chosen with Vincent from real snowflake photos: an open
// ring in the center (where the snowball goes through) and six arms,
// each with two pairs of branches that shrink toward a pointed tip, like
// a real ice crystal. Drawn in three layers so it reads as ice on white
// snow and on a dark sky alike: a thin dark edge, an icy blue body and a
// white core line. Players are 9 to 16: clean, not cartoonish.
//
// Two versions, painted once each and shared: the normal one and the
// "on a target" one (a deeper icy blue), swapped by head-aim with no
// blinking.
// ---------------------------------------------------------------------
var snowflakeReticleTextures = {};
export function getSnowflakeReticleTexture(onTarget) {
  var key = onTarget ? 'on' : 'off';
  if (snowflakeReticleTextures[key]) return snowflakeReticleTextures[key];
  var size = 256;
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  var ctx = canvas.getContext('2d');
  // Drawing units: 1 = arm tip radius (0.95) plus room for the stroke.
  ctx.setTransform(size / 2 / 1.06, 0, 0, size / 2 / 1.06, size / 2, size / 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  var ring = 0.42;
  var branchAngle = Math.PI / 3.2;
  var branches = [[0.58, 0.2], [0.74, 0.12]]; // [distance from center, length]

  function flakePath() {
    ctx.beginPath();
    ctx.moveTo(ring, 0);
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 - Math.PI / 2;
      var ux = Math.cos(a), uy = Math.sin(a);
      ctx.moveTo(ux * (ring + 0.06), uy * (ring + 0.06));
      ctx.lineTo(ux * 0.95, uy * 0.95);
      for (var b = 0; b < branches.length; b++) {
        var at = branches[b][0], len = branches[b][1];
        for (var side = -1; side <= 1; side += 2) {
          var ba = a + side * branchAngle;
          ctx.moveTo(ux * at, uy * at);
          ctx.lineTo(ux * at + Math.cos(ba) * len, uy * at + Math.sin(ba) * len);
        }
      }
    }
  }

  var layers = [
    [CONFIG.colors.reticleEdge, 0.15],
    [onTarget ? CONFIG.colors.reticleIceOnTarget : CONFIG.colors.reticleIce, 0.09],
    [CONFIG.colors.reticleCore, 0.035]
  ];
  layers.forEach(function (layer) {
    ctx.strokeStyle = layer[0];
    ctx.lineWidth = layer[1];
    flakePath();
    ctx.stroke();
  });

  var texture = new AFRAME.THREE.CanvasTexture(canvas);
  texture.colorSpace = AFRAME.THREE.SRGBColorSpace;
  snowflakeReticleTextures[key] = texture;
  return texture;
}

// ---------------------------------------------------------------------
// startFlakeTexture: the big snowflake of the Care start (start-flake.js).
// Same family as the reticle (ice blue body, white core, thin dark edge,
// branches that shrink toward pointed tips), with three pairs of
// branches and a small hexagonal plate in the middle, since it is seen
// large and up close. Painted once, shared.
// ---------------------------------------------------------------------
var startFlakeTexture = null;
export function getStartFlakeTexture() {
  if (startFlakeTexture) return startFlakeTexture;
  var size = 512;
  var canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(size / 2 / 1.04, 0, 0, size / 2 / 1.04, size / 2, size / 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  var plate = 0.2;
  var branchAngle = Math.PI / 3.2;
  var branches = [[0.4, 0.22], [0.58, 0.17], [0.75, 0.1]];

  function hexagon(r) {
    for (var i = 0; i <= 6; i++) {
      var a = i * Math.PI / 3 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  }

  function flakePath() {
    ctx.beginPath();
    hexagon(plate);
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 - Math.PI / 2;
      var ux = Math.cos(a), uy = Math.sin(a);
      ctx.moveTo(ux * plate, uy * plate);
      ctx.lineTo(ux * 0.96, uy * 0.96);
      for (var b = 0; b < branches.length; b++) {
        var at = branches[b][0], len = branches[b][1];
        for (var side = -1; side <= 1; side += 2) {
          var ba = a + side * branchAngle;
          ctx.moveTo(ux * at, uy * at);
          ctx.lineTo(ux * at + Math.cos(ba) * len, uy * at + Math.sin(ba) * len);
        }
      }
    }
  }

  // Pale ice plate behind the strokes.
  ctx.beginPath();
  hexagon(plate);
  ctx.fillStyle = 'rgba(191, 224, 242, 0.55)';
  ctx.fill();

  [
    [CONFIG.colors.reticleEdge, 0.075],
    [CONFIG.colors.reticleIce, 0.045],
    [CONFIG.colors.reticleCore, 0.017]
  ].forEach(function (layer) {
    ctx.strokeStyle = layer[0];
    ctx.lineWidth = layer[1];
    flakePath();
    ctx.stroke();
  });

  startFlakeTexture = new AFRAME.THREE.CanvasTexture(canvas);
  startFlakeTexture.colorSpace = AFRAME.THREE.SRGBColorSpace;
  return startFlakeTexture;
}
