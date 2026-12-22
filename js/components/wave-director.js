import { CONFIG } from '../config.js';
import { getWaveConfig } from '../data/wave-table.js';
import { pickSpawnPoints } from '../core/spawn-placement.js';
import { createTextPlane } from '../core/canvas-text.js';
import { I18N, LANG } from '../i18n.js';
import { profileValue } from '../profiles.js';
import { placementDirection } from '../core/play-front.js';
import { STOP_ROUNDS, STOP_COUNT } from '../data/stop-table.js';
import { pickStopLayout } from '../core/stop-placement.js';

// ---------------------------------------------------------------------
// wave-director (step 5 bis, new -- not in the original spec): lives on
// <a-scene>. Turns the single always-present snowman into a wave-based
// level: waves 1-2 spawn one snowman each at a different point; from
// wave 3 on, several spawn at once and the mix gets tougher (see
// data/wave-table.js's WAVE_TABLE/getWaveConfig). Reacts only to the
// 'snowman-destroyed' and 'snowman-cleared' events, plus the
// snowball-thrower events used for accuracy scoring -- never reaches
// into copito's internals beyond reading its hitsToExplode for scoring.
//
// Owns a pool of `copito` entities, keyed by type (hitsToExplode),
// created lazily and reused across waves by activating/deactivating
// them (copito.activateForWave) rather than creating/destroying DOM
// nodes per wave -- same no-create/destroy-per-use budget as every
// other pool in this project (snowball pool, explosion chunks, etc.),
// and it sidesteps having to tear down a managed instance's own
// per-type three.js objects (chunk InstancedMeshes, burst Points,
// explosion PointLight) that live directly on the scene's object3D.
//
// Profiles with stopsEnabled (Care, stage 6) walk STOP_ROUNDS
// (data/stop-table.js) instead of the wave table: each round is one
// group of a stop, placed by core/stop-placement.js, with mounds from
// stop-mounds.js. A stop's second group follows after a short pause;
// a new stop of the same landscape comes after a short walk forward
// (stop-walk.js, stage 7; or a short fade with advanceMode 'fade'), a
// new landscape after a fade (landscape-director's prepareForStop). The
// HUD and the round message count stops, not groups. Play keeps the
// wave table, as before.
// ---------------------------------------------------------------------
AFRAME.registerComponent('wave-director', {
  // The only per-frame work is advancing the small pool of floating
  // score popups. Wave state itself remains event- and timer-driven.
  init: function () {
    this.waveIndex = -1;
    this.score = 0;
    this.aliveThisWave = 0;
    this.waveStartAt = 0;
    this.gameStarted = false;
    this.waveThrows = 0;
    this.waveHits = 0;
    this.waveThrowIds = new Set();
    this.waveHitIds = new Set();
    this.waveDestroyScore = 0;
    this.pools = {}; // hitsToExplode -> [{el, inUse}], see getPoolEntity
    this.nextWaveTimer = null;
    this.pendingLandscapeHandler = null;
    this.pendingStopIndex = -1; // stop round waiting for its fade
    this.pendingStopNewLandscape = false;
    this.pendingStopLayout = null; // {index, layout}, placed at the black moment
    this.buildScorePopups();

    this.el.addEventListener('snowman-destroyed', (evt) => this.onSnowmanDestroyed(evt));
    this.el.addEventListener('snowman-cleared', (evt) => this.onSnowmanCleared(evt));
    this.el.addEventListener('snowball-thrown', (evt) => this.onSnowballThrown(evt));
    this.el.addEventListener('snowball-hit-registered', (evt) => this.onSnowballHit(evt));
    this.el.addEventListener('start-game', () => this.startFirstWave());
    this.el.addEventListener('restart-game', () => this.restart());
    this.el.addEventListener('profile-changed', () => this.resetGame());
    this.el.addEventListener('landscape-black', (evt) => this.onLandscapeBlack(evt));
  },

  stopsActive: function () {
    return profileValue('stopsEnabled');
  },

  buildScorePopups: function () {
    this.scorePopups = [];
    for (var i = 0; i < CONFIG.waveMaxConcurrentSnowmen; i++) {
      var popup = createTextPlane({
        width: 0.8,
        height: 0.3,
        canvasWidth: 768,
        canvasHeight: 192,
        color: '#FFF5A6',
        fontSize: 72,
        bold: true,
        background: 'rgba(8, 39, 35, 0.88)',
        backgroundRadius: 28
      });
      popup.mesh.visible = false;
      popup.mesh.material.depthTest = false;
      popup.mesh.material.depthWrite = false;
      popup.mesh.material.fog = false;
      this.el.object3D.add(popup.mesh);
      this.scorePopups.push({ mesh: popup.mesh, setText: popup.setText, startedAt: 0 });
    }
  },

  startFirstWave: function () {
    if (this.gameStarted) return;
    this.gameStarted = true;
    this.startWave(0);
  },

  showScorePopup: function (snowman, text) {
    var now = performance.now();
    var popup = this.scorePopups.find((item) => !item.mesh.visible) ||
      this.scorePopups.reduce((oldest, item) => item.startedAt < oldest.startedAt ? item : oldest);
    snowman.el.object3D.getWorldPosition(popup.mesh.position);
    popup.mesh.position.y += CONFIG.snowmanHeight * snowman.sizeScale + CONFIG.scorePopupHeight;
    popup.startY = popup.mesh.position.y;
    popup.mesh.material.opacity = 1;
    popup.setText(text);
    popup.startedAt = now;
    popup.mesh.visible = true;
  },

  updateScorePopups: function () {
    var camera = this.el.camera;
    var now = performance.now();
    for (var i = 0; i < this.scorePopups.length; i++) {
      var popup = this.scorePopups[i];
      if (!popup.mesh.visible) continue;
      var age = (now - popup.startedAt) / 1000;
      if (age >= CONFIG.scorePopupDuration) {
        popup.mesh.visible = false;
        continue;
      }
      popup.mesh.position.y = popup.startY + age * 0.2;
      popup.mesh.material.opacity = 1 - age / CONFIG.scorePopupDuration;
      if (camera) camera.getWorldQuaternion(popup.mesh.quaternion);
    }
  },

  tick: function () {
    this.updateScorePopups();
  },

  // Finds a free pool entity of the given type, or grows that type's
  // pool by one if every existing one is currently in use.
  // sizeScale 0 keeps the snowman's own size rule (see snowman-core.js);
  // each type and size has its own pool, as the size is set at init.
  getPoolEntity: function (type, sizeScale) {
    var key = type + '@' + (sizeScale || 0);
    if (!this.pools[key]) this.pools[key] = [];
    var pool = this.pools[key];
    for (var i = 0; i < pool.length; i++) {
      if (!pool[i].inUse) return pool[i];
    }
    var el = document.createElement('a-entity');
    el.setAttribute('copito', 'hitsToExplode: ' + type + '; managed: true; sizeScale: ' +
      (sizeScale || 0));
    var entry = { el: el, inUse: false };
    el.wavePoolEntry = entry; // so onSnowmanCleared can free the right entry
    this.el.appendChild(el);
    pool.push(entry);
    return entry;
  },

  // Positions + activates a pool entry's copito instance. Newly created
  // entries haven't finished attaching their component yet (A-Frame
  // initializes a dynamically appended entity's components
  // asynchronously), so this waits for 'loaded' the first time; reused
  // entries are already loaded and activate immediately.
  // A profile switch (resetGame) can land before 'loaded': the
  // listener then only activates the entry if it is still in use, at
  // its latest requested position.
  activateEntry: function (entry, position) {
    entry.pendingPosition = position;
    if (entry.el.hasLoaded) {
      entry.el.components.copito.activateForWave(position);
      return;
    }
    if (entry.waitingForLoad) return;
    entry.waitingForLoad = true;
    entry.el.addEventListener('loaded', () => {
      entry.waitingForLoad = false;
      if (entry.inUse) entry.el.components.copito.activateForWave(entry.pendingPosition);
    }, { once: true });
  },

  startWave: function (index) {
    if (this.stopsActive()) {
      this.startStopRound(index);
      return;
    }
    this.waveIndex = index;
    this.waveStartAt = performance.now();
    this.waveThrows = 0;
    this.waveHits = 0;
    this.waveThrowIds.clear();
    this.waveHitIds.clear();
    this.waveDestroyScore = 0;
    var waveCfg = this.capWave(getWaveConfig(index));

    var camera = this.el.camera;
    var origin = new AFRAME.THREE.Vector3(0, 0, 0);
    var forward = new AFRAME.THREE.Vector3(0, 0, -1);
    if (camera) {
      camera.updateMatrixWorld();
      camera.getWorldPosition(origin);
    }
    origin.y = 0;
    // Around the rig's front in Care, around the gaze in Play
    // (see play-front.js).
    placementDirection(camera, forward);

    var points = pickSpawnPoints(waveCfg.count, origin, forward, waveCfg.types);

    this.aliveThisWave = waveCfg.count;
    // Remembered for scheduleNextWave's time-bonus calc below --
    // aliveThisWave itself is decremented to 0 by the time that runs,
    // so the snowman count needs its own copy.
    this.waveSnowmanCount = waveCfg.count;
    for (var i = 0; i < waveCfg.count; i++) {
      var type = waveCfg.types[i % waveCfg.types.length];
      var entry = this.getPoolEntity(type, 0);
      entry.inUse = true;
      entry.moundIndex = -1;
      this.activateEntry(entry, points[i]);
    }

    console.log('[wave-director] wave ' + (index + 1) + ' started: ' +
      waveCfg.count + ' snowman(s), types [' + waveCfg.types.join(',') + ']');
    this.emitState();
  },

  // Stage 6: one group of a Care stop. The layout was computed at the
  // fade's black moment (its mounds already stand there); otherwise
  // (first stop, second group) it is computed now and mounds rise.
  // ahead: meters in front of the eyes to place the group from (the end
  // of the walk that is about to start, stage 7), 0 to place it here.
  startStopRound: function (index, ahead) {
    this.waveIndex = index;
    this.resetRoundCounters();
    var round = STOP_ROUNDS[index];
    var sizes = round.sizes.slice(0, profileValue('maxSnowmenPerRound'));
    var layout;
    if (this.pendingStopLayout && this.pendingStopLayout.index === index) {
      layout = this.pendingStopLayout.layout;
    } else {
      layout = this.stopLayout(sizes, ahead || 0);
      this.showMounds(layout, true);
    }
    this.pendingStopLayout = null;

    this.aliveThisWave = sizes.length;
    this.waveSnowmanCount = sizes.length;
    var moundIndex = 0;
    for (var i = 0; i < sizes.length; i++) {
      var entry = this.getPoolEntity(sizes[i].hits, sizes[i].scale);
      entry.inUse = true;
      entry.moundIndex = layout[i].mound ? moundIndex++ : -1;
      this.activateEntry(entry, layout[i]);
    }
    console.log('[wave-director] stop ' + round.stopNumber + ' group ' + (round.group + 1) +
      ' started: ' + sizes.length + ' snowman(s), hits [' +
      sizes.map((size) => size.hits).join(',') + ']');
    this.emitState();
  },

  resetRoundCounters: function () {
    this.waveStartAt = performance.now();
    this.waveThrows = 0;
    this.waveHits = 0;
    this.waveThrowIds.clear();
    this.waveHitIds.clear();
    this.waveDestroyScore = 0;
  },

  stopLayout: function (sizes, ahead) {
    var THREE = AFRAME.THREE;
    var camera = this.el.camera;
    var origin = new THREE.Vector3(0, 0, 0);
    var forward = new THREE.Vector3(0, 0, -1);
    if (camera) {
      camera.updateMatrixWorld();
      camera.getWorldPosition(origin);
    }
    placementDirection(camera, forward);
    origin.addScaledVector(forward, ahead || 0);
    return pickStopLayout(sizes, origin, forward);
  },

  // Shows the mounds of a layout, in layout order (see startStopRound's
  // moundIndex). A layout with no mound leaves the others as they are,
  // so the last mounds of a first group can finish sinking.
  showMounds: function (layout, rise) {
    var mounds = this.el.components['stop-mounds'];
    if (!mounds) return;
    var positions = layout.filter((point) => point.mound);
    if (positions.length > 0 || !rise) mounds.show(positions, rise);
  },

  // The new stop's mounds appear while the fade is black, so they are
  // already there, like the rest of the landscape, when it fades in.
  // A landscape change starts from the origin again, with no snowballs
  // from before; a fade between two stops of one
  // landscape (advanceMode 'fade') moves the player forward at once.
  onLandscapeBlack: function (evt) {
    if (!this.stopsActive() || evt.detail.waveIndex !== this.pendingStopIndex) return;
    var index = this.pendingStopIndex;
    var walk = this.el.components['stop-walk'];
    var walking = walk && walk.isWalking();
    if (this.pendingStopNewLandscape) {
      if (walking) walk.rebaseToOrigin();
      else if (walk) walk.resetTravel();
      var thrower = this.el.components['snowball-thrower'];
      if (thrower) thrower.clearAll();
    } else if (walk) {
      walk.jump(CONFIG.walkDistance);
    }
    var mounds = this.el.components['stop-mounds'];
    if (mounds) mounds.hideAll();
    if (walking) {
      // Walking through a landscape fade: the snowmen appear now, still
      // in the dark, at the end of the walk.
      this.pendingStopIndex = -1;
      this.startStopRound(index, walk.remainingDistance());
      return;
    }
    var sizes = STOP_ROUNDS[index].sizes.slice(0, profileValue('maxSnowmenPerRound'));
    var layout = this.stopLayout(sizes);
    this.pendingStopLayout = { index: index, layout: layout };
    this.showMounds(layout, false);
  },

  // The Care profile caps how many snowmen a round shows; the first
  // ones of the table row are kept, in order.
  capWave: function (waveCfg) {
    var max = profileValue('maxSnowmenPerRound');
    if (waveCfg.count <= max) return waveCfg;
    return { count: max, types: waveCfg.types.slice(0, max) };
  },

  // Scoring + wave-clear detection happen immediately on the kill
  // (not deferred to when that snowman's explosion fx finish) so the
  // next wave's intermission starts counting right away.
  onSnowmanDestroyed: function (evt) {
    var component = evt.target.components && evt.target.components.copito;
    if (!component) return;
    var poolEntry = evt.target.wavePoolEntry;
    var mounds = this.el.components['stop-mounds'];
    if (poolEntry && poolEntry.moundIndex >= 0 && mounds) mounds.sink(poolEntry.moundIndex);
    var points = CONFIG.waveDestroyBonusPerLife * component.hitsToExplode;
    this.score += points;
    this.waveDestroyScore += points;
    var lang = I18N[LANG];
    var hitLabel = component.hitsToExplode === 1 ? lang.hitLabelSingular : lang.hitLabel;
    if (profileValue('scorePopupsEnabled')) {
      this.showScorePopup(component, component.hitsToExplode + ' ' + hitLabel + ': +' + points);
    }
    this.aliveThisWave--;
    this.emitState();
    if (this.aliveThisWave <= 0) this.scheduleNextWave();
  },

  onSnowballThrown: function (evt) {
    if (!this.gameStarted || this.aliveThisWave <= 0) return;
    var throwId = evt.detail && evt.detail.throwId;
    if (throwId === undefined || this.waveThrowIds.has(throwId)) return;
    this.waveThrowIds.add(throwId);
    this.waveThrows++;
  },

  onSnowballHit: function (evt) {
    var throwId = evt.detail && evt.detail.throwId;
    if (!this.gameStarted || this.aliveThisWave <= 0 ||
        !this.waveThrowIds.has(throwId) || this.waveHitIds.has(throwId)) return;
    this.waveHitIds.add(throwId);
    this.waveHits++;
  },

  // One small event, fired whenever waveIndex or score changes
  // (wave start, a kill, a wave-clear bonus) -- the HUD (wave-hud,
  // see wave-hud.js) listens on this same scene element rather than
  // polling it every frame. Kept to a single event name/shape so any
  // later display (step 7's real HUD) can reuse it without
  // wave-director needing to know who's listening.
  // With stops, waveIndex and totalRounds count stops (a stop's second
  // group keeps its number).
  emitState: function (announcement) {
    var stops = this.stopsActive() && this.waveIndex >= 0;
    this.el.emit('wave-state-changed', {
      waveIndex: stops ? STOP_ROUNDS[this.waveIndex].stopNumber - 1 : this.waveIndex,
      score: this.score,
      totalRounds: stops ? STOP_COUNT : CONFIG.creditsAfterWave,
      announcement: announcement || ''
    });
  },

  // A managed snowman's explosion fx have fully finished and it's back
  // to being hidden/inert (see snowman-explosion.js's
  // updateRespawnTimer) -- free its pool slot so a later wave can reuse
  // it.
  onSnowmanCleared: function (evt) {
    var entry = evt.target.wavePoolEntry;
    if (entry) entry.inUse = false;
  },

  // Wave-clear and time rewards begin at wave 5. Accuracy starts on the
  // first wave and scales with the proportion of throws that hit.
  scheduleNextWave: function () {
    if (this.stopsActive()) {
      this.scheduleNextStopRound();
      return;
    }
    var waveNumber = this.waveIndex + 1;
    var clearBonus = 0;
    var timeBonus = 0;
    var accuracyBonus = 0;
    var announcement = [];

    var bonuses = profileValue('waveBonusesEnabled');

    if (bonuses && waveNumber >= CONFIG.waveBonusStartWave) {
      var wavesPastBonusStart = waveNumber - CONFIG.waveBonusStartWave;
      var secondsTaken = (performance.now() - this.waveStartAt) / 1000;
      var allowedSeconds = CONFIG.waveSoftTimerSecondsPerSnowman * this.waveSnowmanCount;
      var maxTimeBonus = CONFIG.waveSoftTimerBonusPerSnowman * this.waveSnowmanCount;
      var overTime = Math.max(0, secondsTaken - allowedSeconds);
      var timeProgression = 1 + wavesPastBonusStart * CONFIG.waveTimeBonusIncreasePerWave;
      clearBonus = CONFIG.waveClearBonus +
        wavesPastBonusStart * CONFIG.waveClearBonusIncreasePerWave;
      timeBonus = Math.round(Math.max(0,
        maxTimeBonus - overTime * CONFIG.waveSoftTimerDecayPerSecond) * timeProgression);
      announcement.push(I18N[LANG].waveBonus + ': +' + clearBonus);
      if (timeBonus > 0) announcement.push(I18N[LANG].timeBonus + ': +' + timeBonus);

    }

    if (bonuses && waveNumber >= CONFIG.waveEfficiencyStartWave) {
      var accuracy = this.waveThrows > 0
        ? Math.min(1, this.waveHits / this.waveThrows)
        : 0;
      var efficiencyPercent = Math.min(
        CONFIG.waveEfficiencyBonusMax,
        CONFIG.waveEfficiencyBonusBase +
          (waveNumber - CONFIG.waveEfficiencyStartWave) *
          CONFIG.waveEfficiencyBonusIncreasePerWave
      );
      accuracyBonus = Math.round(this.waveDestroyScore * efficiencyPercent * accuracy);
      var accuracyBreakdown = I18N[LANG].accuracyBreakdown
        .replace('{hits}', this.waveHits)
        .replace('{throws}', this.waveThrows)
        .replace('{accuracy}', Math.round(accuracy * 100))
        .replace('{factor}', Math.round(efficiencyPercent * 100));
      announcement.push(I18N[LANG].accuracyBonus + ': ' +
        accuracyBreakdown + ': +' + accuracyBonus);
    }

    this.score += clearBonus + timeBonus + accuracyBonus;
    console.log('[wave-director] wave ' + (this.waveIndex + 1) + ' cleared, score ' + Math.round(this.score));
    this.emitState(announcement.join('\n'));

    // Step 7: once the configured run length is cleared, freeze instead
    // of letting getWaveConfig keep generating waves forever -- hand off
    // to end-screen.js (listens for this same event on this.el) to show
    // the in-VR credits panel. Nothing here assumes end-screen.js is
    // actually present/listening, so this still degrades safely (game
    // just stops spawning) if that component is ever removed.
    // Profiles with endlessRounds (Care, guideline 9) never end: after the
    // last round they go back to round 1 and the first landscape, keeping
    // the score, with no end screen.
    var nextIndex = this.waveIndex + 1;
    if (nextIndex >= CONFIG.creditsAfterWave) {
      if (!profileValue('endlessRounds')) {
        this.el.emit('game-complete', { score: this.score });
        return;
      }
      nextIndex = 0;
    }
    this.el.emit('round-cleared', {
      roundNumber: waveNumber,
      totalRounds: CONFIG.creditsAfterWave
    });
    var rampDuration = Math.max(1, CONFIG.waveIntermissionFullDelayWave - 1);
    var rampProgress = Math.min(1, (waveNumber - 1) / rampDuration);
    var intermissionDelay = CONFIG.waveIntermissionStartDelay +
      (CONFIG.waveIntermissionDelay - CONFIG.waveIntermissionStartDelay) * rampProgress;
    var landscape = this.el.components['landscape-director'];
    if (landscape) landscape.prepareForWave(nextIndex, CONFIG.landscapeFadeDelay);
    this.nextWaveTimer = setTimeout(() => {
      this.nextWaveTimer = null;
      this.startWaveWhenLandscapeReady(nextIndex);
    }, intermissionDelay * 1000);
  },

  // Stage 6: after the last stop, back to the first one (no end screen,
  // guideline 9). No bonuses in Care, so the score only adds kills.
  scheduleNextStopRound: function () {
    var current = STOP_ROUNDS[this.waveIndex];
    var nextIndex = (this.waveIndex + 1) % STOP_ROUNDS.length;
    var next = STOP_ROUNDS[nextIndex];
    console.log('[wave-director] stop ' + current.stopNumber + ' group ' + (current.group + 1) +
      ' cleared, score ' + Math.round(this.score));
    this.emitState();

    if (next.stopNumber === current.stopNumber) {
      // Second group of the same stop: same place, no fade, no message.
      this.nextWaveTimer = setTimeout(() => {
        this.nextWaveTimer = null;
        this.startWave(nextIndex);
      }, CONFIG.stopGroupDelay * 1000);
      return;
    }

    this.el.emit('round-cleared', { roundNumber: current.stopNumber, totalRounds: STOP_COUNT });
    var walk = this.el.components['stop-walk'];
    if (walk && next.landscape === current.landscape && CONFIG.advanceMode === 'glide') {
      // Walk to the next stop. Its snowmen and mounds appear once the
      // walk is underway (walkSpawnAtRatio of its time), placed at the
      // end of the walk, still in the fog, and come out of it as the
      // player gets closer. The automatic throw waits until the walk
      // ends (head-aim). landscapeFadeDelay leaves the round message
      // readable first.
      this.nextWaveTimer = setTimeout(() => {
        walk.walk(CONFIG.walkDistance);
        this.nextWaveTimer = setTimeout(() => {
          this.nextWaveTimer = null;
          this.startStopRound(nextIndex, walk.remainingDistance());
        }, walk.walkDuration * CONFIG.walkSpawnAtRatio * 1000);
      }, CONFIG.landscapeFadeDelay);
      return;
    }
    var landscape = this.el.components['landscape-director'];
    if (!landscape) {
      this.nextWaveTimer = setTimeout(() => {
        this.nextWaveTimer = null;
        this.startWave(nextIndex);
      }, CONFIG.landscapeFadeDelay);
      return;
    }
    this.pendingStopIndex = nextIndex;
    this.pendingStopNewLandscape = next.landscape !== current.landscape;
    if (walk && CONFIG.advanceMode === 'glide') {
      // A new landscape: walk through the fade, so it feels like
      // arriving somewhere else. The fade starts walkFadeStartSeconds
      // into the walk; at its black moment the new landscape is applied,
      // the travel is moved back so the walk ends at the origin, and the
      // next snowmen are placed (onLandscapeBlack). The walk goes on
      // while the new landscape fades in.
      // Safety net: if the stop did not start at the black moment, it
      // starts once the new landscape has faded in.
      this.pendingLandscapeHandler = () => {
        this.pendingLandscapeHandler = null;
        this.pendingStopIndex = -1;
        if (this.waveIndex === nextIndex) return;
        console.warn('[wave-director] stop ' + next.stopNumber + ' did not start at the black moment');
        this.startStopRound(nextIndex, walk.isWalking() ? walk.remainingDistance() : 0);
      };
      this.el.addEventListener('landscape-changed', this.pendingLandscapeHandler, { once: true });
      this.nextWaveTimer = setTimeout(() => {
        this.nextWaveTimer = null;
        walk.walk(CONFIG.walkDistance);
        landscape.prepareForStop(next.landscape, next.stop, nextIndex,
          CONFIG.walkFadeStartSeconds * 1000);
      }, CONFIG.landscapeFadeDelay);
      return;
    }
    this.pendingLandscapeHandler = () => {
      this.pendingLandscapeHandler = null;
      this.pendingStopIndex = -1;
      this.startWave(nextIndex);
    };
    this.el.addEventListener('landscape-changed', this.pendingLandscapeHandler, { once: true });
    // landscapeFadeDelay leaves the round message readable before the fade.
    landscape.prepareForStop(next.landscape, next.stop, nextIndex, CONFIG.landscapeFadeDelay);
  },

  // Snowmen of a round that changes landscape only appear after the new
  // landscape has faded in, never before the swap.
  startWaveWhenLandscapeReady: function (index) {
    var landscape = this.el.components['landscape-director'];
    if (landscape && landscape.prepareForWave(index, 0)) {
      this.pendingLandscapeHandler = () => {
        this.pendingLandscapeHandler = null;
        this.startWave(index);
      };
      this.el.addEventListener('landscape-changed', this.pendingLandscapeHandler, { once: true });
      return;
    }
    this.startWave(index);
  },

  restart: function () {
    this.score = 0;
    this.startWaveWhenLandscapeReady(0);
  },

  // Profile switch: back to "before the first wave" with no reload.
  // Cancels the pending next wave, hides every active snowman and score
  // popup, and forgets the score; welcome-screen shows its panel again
  // and the next 'start-game' begins wave 1 with the new profile.
  resetGame: function () {
    if (this.nextWaveTimer !== null) {
      clearTimeout(this.nextWaveTimer);
      this.nextWaveTimer = null;
    }
    if (this.pendingLandscapeHandler) {
      this.el.removeEventListener('landscape-changed', this.pendingLandscapeHandler);
      this.pendingLandscapeHandler = null;
    }
    var mounds = this.el.components['stop-mounds'];
    if (mounds) mounds.hideAll();
    this.pendingStopIndex = -1;
    this.pendingStopLayout = null;
    Object.keys(this.pools).forEach((key) => {
      this.pools[key].forEach((entry) => {
        var copito = entry.el.components.copito;
        if (copito) copito.deactivateForReset();
        entry.inUse = false;
      });
    });
    this.scorePopups.forEach((popup) => { popup.mesh.visible = false; });
    this.waveIndex = -1;
    this.score = 0;
    this.aliveThisWave = 0;
    this.gameStarted = false;
    this.waveThrowIds.clear();
    this.waveHitIds.clear();
  },

  remove: function () {
    if (this.nextWaveTimer !== null) clearTimeout(this.nextWaveTimer);
  }
});
