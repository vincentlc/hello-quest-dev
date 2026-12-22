// ---------------------------------------------------------------------
// CONFIG: every tunable number in one place. Change these, reload, done.
// Units: meters, seconds, m/s, and degrees/second where named.
// ---------------------------------------------------------------------
export var CONFIG = {
  // Profiles (see js/profiles.js): these are the Play values; the Care
  // profile overrides some of them there.
  maxSnowmenPerRound: Infinity, // Care caps each round's snowmen
  hitFlashEnabled: true,        // snowman turns white for a moment when hit
  scorePopupsEnabled: true,     // floating "+points" above a destroyed snowman
  waveBonusesEnabled: true,     // round, time and accuracy bonuses
  bestScoreEnabled: true,       // best score / new record on the end screen
  profileSwitchHoldSeconds: 3,  // hold both grips + Y this long to switch
  autoThrowEnabled: false,      // head aim + automatic throw (Care only)
  startFlakeEnabled: false,     // start with the big flake instead of the panel (Care only)
  endlessRounds: false,         // after the last round, back to round 1 with no end screen
  postureRecenterEnabled: false, // posture recenter, front fixed by the rig (Care only)

  // Posture recenter (stage 5, js/components/posture-rig.js). Active only
  // in profiles with postureRecenterEnabled.
  postureEyeHeight: 1.3,        // meters; eyes placed here after a recenter
  postureStillSeconds: 2,       // the head must stay still this long
  postureStillToleranceDeg: 5,  // a larger head move restarts the wait
  postureSeatedMaxPitchDeg: 15, // gaze this close to horizontal = seated: turn left/right only
  postureDriftAngleDeg: 35,     // before the game, a gaze farther than this from the front...
  postureDriftHoldSeconds: 1,   // ...for this long recenters again
  postureMessageDistance: 1.2,  // meters, "look straight ahead" text in front of the eyes
  postureMessageFadeSeconds: 0.3,

  // Stops (stage 6, js/data/stop-table.js, js/core/stop-placement.js).
  // Active only in profiles with stopsEnabled (Care).
  stopsEnabled: false,
  stopFieldHalfDeg: 25,         // every snowman center within this of the front
  stopEdgeMarginDeg: 2.5,       // when bodies cannot fit, centers stay this far inside it
  snowmanBodyHalfWidth: 0.48,   // meters at size 1, measured on the model (arms reach 0.85)
  stopMinSeparationDeg: 9,      // between two snowman centers
  stopMaxSeparationDeg: 16,     // small groups stay close to the front
  stopMidDistance: 4.2,         // groups of 1 to 3, meters from the eyes...
  stopMidDistanceSpread: 0.35,  // ...alternating this much nearer and farther
  stopNearDistance: 3.6,        // groups of 4 or more: near row (smaller snowmen)...
  stopFarDistance: 6,           // ...far row (larger snowmen), on mounds
  stopBigDistance: 6.3,         // big snowmen, never nearer than 6 m
  stopMoundMinGroup: 4,         // groups this big put their far row on mounds
  moundRadius: 0.85,            // meters
  moundHeight: 0.4,             // meters; the snowman stands on top
  moundGrowSeconds: 0.6,        // rises with its snowman
  moundSinkSeconds: 1.2,        // flattens after its snowman explodes
  stopGroupDelay: 1.2,          // seconds before a stop's second group appears
  // Fade between two stops of the same landscape (ms); a landscape change
  // keeps landscape-director's longer fade.
  stopFadeOutMs: 300,
  stopFadeHoldMs: 150,
  stopFadeInMs: 600,
  // The far photo turns this much (degrees, added to the landscape's own
  // rotation) at each stop of a landscape, so each stop looks new.
  // Only in 'fade' mode: a glide never turns the photo.
  stopSkyYawOffsetsDeg: [0, 20, -20],

  // Walk between the stops of a landscape (stage 7, js/components/stop-walk.js).
  // 'glide': the player moves forward, with a soft start and stop and a
  // dark vignette at the edges of view. 'fade': short fade instead, if
  // the glide causes motion sickness (more than 2 out of 10). A
  // landscape change fades; in 'glide' the player keeps walking through
  // the fade, so it feels like arriving somewhere else.
  advanceMode: 'glide',
  walkDistance: 3,              // meters, always toward the front
  walkSpeed: 0.6,               // m/s at full speed (a slow walk)
  walkRampSeconds: 1,           // soft start and soft stop
  walkSpawnAtRatio: 0.3,        // the next snowmen appear this far into the walk (time)
  walkFadeStartSeconds: 2,      // landscape change: the fade starts this far into the walk
  walkVignetteOpacity: 0.6,     // edges of view while walking (0 = off)
  walkVignetteClearRatio: 0.36, // clear up to about 30 degrees from the center
  walkVignetteFadeSeconds: 0.5,

  // Walk guide (stage 7, js/components/walk-guide.js): a penguin that
  // walks ahead of the player between stops and waits to the side at
  // each stop, out of the snowmen's field. Care only.
  guideModel: 'assets/models/penguin/scene.gltf',
  guideHeight: 0.7,             // meters, like a real penguin of this kind
  guideWalkOffset: { right: 0, ahead: 2.4 },  // meters from the eyes, while walking
  guideStopOffset: { right: 1.0, ahead: 1.6 }, // at a stop: 1.9 m away, 32 degrees to the right
  guideMoveSeconds: 0.9,        // smoothing when it changes place or facing
  guideModelYawDeg: 0,          // turn that makes the model face +Z (its own front)
  guideCrossFadeSeconds: 0.4,   // between its Walk and Idle animations
  guideWalkTimeScale: 1,
  guideLookRadius: 0.3,         // meters: the outline counts as "on the penguin" inside this
  guideReactLookSeconds: 1.0,   // looking at it this long starts a gesture
  guideReactCooldownSeconds: 6, // at most one gesture this often
  guideGestures: ['shake', 'preen', 'bray'], // clip names in the model, played in turn

  // Falling snow (stage 7, js/components/snowfall.js), around the player.
  snowfallCount: 450,
  snowfallSpeed: 0.35,          // m/s, slow, no gusts
  snowfallSize: 0.045,          // meters
  snowfallHalfWidth: 8,         // meters around the player
  snowfallHeight: 7,

  // Head aim and automatic throw (stage 3, js/components/head-aim.js).
  // Active only in profiles with autoThrowEnabled.
  autoThrowInterval: 0.75,      // seconds between two automatic throws
  autoThrowPauseAngleDeg: 45,   // pause when the gaze is farther than this from the front
  autoAimMaxDistance: 8,        // meters; looking at the sky aims this far
  // Where the ball leaves, in meters from the eyes in the head's own
  // frame: low and to the right, never in front of the face.
  headThrowOffset: { right: 0.22, down: 0.32, forward: 0.15 },
  reticleSizeDeg: 5,            // snowflake outline width, in degrees of view
  reticleOpacity: 0.85,
  reticleOnTargetScale: 1.06,   // a little bigger (and deeper blue) while on a target
  reticleFadeSeconds: 0.2,      // fade in and out when the throw resumes or pauses

  // Start flake (stage 4, js/components/start-flake.js): profiles with
  // startFlakeEnabled start with a big snowflake in front instead of the
  // welcome panel; startFlakeHits hits on it start the game.
  startFlakeHits: 3,
  startFlakeDistance: 3,        // meters in front of the player
  startFlakeSize: 1.2,          // meters wide (about 23 degrees at 3 m)
  // Where the flake sits before each hit: [degrees to the right of the
  // front (negative = left), meters from eye height]. Never in the
  // center of view at first, where the reticle already is (it would be
  // hit at once with no head movement); after each hit it glides to the
  // next spot, so three hits practice three directions. All within 25
  // degrees of the front.
  startFlakeSpots: [[18, -0.15], [-18, -0.15], [0, 0.25]],
  startFlakeMoveSeconds: 0.8,   // glide time between two spots
  startFlakeHitRadiusRatio: 0.85, // hit sphere, as a share of half its width
  startFlakeBobAmplitude: 0.03, // meters, gentle float
  startFlakeBobPeriod: 3.4,     // seconds
  startFlakeHitPopScale: 0.1,   // extra scale at the top of a hit pop
  startFlakeHitPopSeconds: 0.45,
  startFlakeHitTurnDeg: 30,     // the flake turns this much on each hit
  startFlakeLeaveScale: 1.5,    // grows to this while fading out
  startFlakeLeaveSeconds: 0.8,

  // Desktop keyboard turning
  desktopTurnSpeedDegPerSec: 90,

  // Snowman placement and size
  snowmanDistance: -5,      // meters in front of the player
  snowmanHeight: 1.6,       // approx total height, for reference when tuning parts
  // The downloaded model's own export has an odd internal transform
  // (off-center pivot, arbitrary scale) baked in by its Sketchfab/FBX
  // export. These two numbers were measured once (its raw bounding box,
  // read via THREE.Box3 in the browser) and solved so the model ends up
  // centered and standing on the ground at CONFIG.snowmanHeight tall.
  copitoScale: 0.6324,
  copitoOffset: '-4.206 0.0574 3.6008',
  bigSnowmanScaleMultiplier: 2,

  // Idle animation (step 2): bob + sway are added on top of
  // copitoOffset as deltas on the model wrapper, not the declarative
  // `animation` component, so later steps (hit-wobble, respawn pop) can
  // drive the same transform without fighting over it. Periods are
  // deliberately different (not a shared multiple) so the motion reads
  // as organic drift rather than a mechanical loop.
  idleBobAmplitude: 0.02,   // meters, vertical
  idleBobPeriod: 2.5,       // seconds per full cycle
  idleSwayAmplitude: 0.035, // radians (~2deg), side-to-side tilt
  idleSwayPeriod: 3.2,      // seconds per full cycle

  // Throwing (step 3)
  throwSpeed: 9,
  throwUpBias: 0.15,
  gravity: 9.8,
  throwCooldown: 0.25,
  // 16 total, 12 of which can be sitting landed on the ground (see
  // maxLandedSnowballs below) -- the 4 extra over that give balls
  // actually in flight somewhere to live even when the ground is full,
  // instead of every single throw once-full fighting the pile for a slot.
  maxSnowballs: 16,
  snowballLifetime: 3,
  snowballRadius: 0.08,
  // "Hit" is a capsule check against Copito's position: within
  // snowballHitRadius horizontally, and between the ground and his full
  // height vertically -- not real collision geometry (step 3's event
  // contract note: the model is one fused mesh, so there are no
  // separate part hitboxes), but covers him head-to-foot (including the
  // hat) rather than only a sphere down at his feet. Generous on
  // purpose so aiming slightly off still reads as a hit.
  snowballHitRadius: 0.5,
  hitHeightMargin: 0.15, // extra headroom above snowmanHeight, for the hat tip
  showTrajectory: true,
  trajectoryDots: 12,
  trajectoryDotInterval: 0.08, // seconds of flight time between dots

  // Landed snowballs (step 4): a miss that reaches the ground packs
  // flat and stays there instead of vanishing, up to this many at once.
  // The pool's existing round-robin reuse (see snowball-thrower.spawn)
  // naturally evicts the oldest landed one once the cap is hit -- no
  // separate timer needed, it just gets thrown again like a fresh ball.
  // Landings close to an existing pile (landedStackRadius) stack
  // vertically on top of it instead of overlapping at ground level.
  maxLandedSnowballs: 12,
  landedStackRadius: 0.12, // how close counts as "the same spot"
  // Piles: a landing on an existing pile stacks on top of it. Off in
  // Care: the automatic head throw lands again and again on the same
  // spot, which built towers that collapsed when the oldest ball was
  // freed. Without stacking, each ball packs flat on the ground.
  landedStackingEnabled: true,
  landedSquashY: 0.45,  // scale.y multiplier once packed into the ground
  landedSquashXZ: 1.3,  // scale.x/z multiplier (spreads out as it flattens)
  landedSquashTime: 0.12, // seconds to ease into the squashed shape

  // Hits and explosion (steps 4-5). hitsToExplode is the snowman's
  // "type"/lives, and is only ever 1, 3, 5, or 7 (see CRACK_MASTER_ORDER
  // and getCrackSlotsForLives below for why those specific values and
  // not any integer). One crack appears per hit up to the last one
  // (which explodes instead): type 1 explodes on the first hit with no
  // crack at all, type 3 shows 2 cracks, type 5 shows 4, type 7 shows
  // all 6. Default 3; type 7 also selects the larger snowman model
  // scale and the toughest accessory texture.
  hitsToExplode: 3,
  chunkCount: 50,
  chunkSpeedMin: 2,
  chunkSpeedMax: 5,
  respawnDelay: 1,
  idleSparkleCount: 120,
  explosionSparkleCount: 250,

  // Explosion chunks (step 5): two THREE.InstancedMesh pools (mint snow
  // lumps, cyan ice shards), split evenly across chunkCount, built once
  // and reused every explosion rather than created/destroyed per
  // snowman death. Each chunk bounces once at y=0 (damped), then
  // shrinks to nothing over chunkFadeDuration -- "fade" is done by
  // scaling to 0 rather than true per-instance alpha, since
  // InstancedMesh shares one material across all instances and a real
  // opacity fade would need a custom shader; shrinking reads the same
  // at this chunk size and skips that complexity.
  chunkFadeDuration: 1.5,
  chunkRadiusMin: 0.05,
  chunkRadiusMax: 0.1,
  chunkSpinSpeedMax: 6,       // radians/sec, random per axis per chunk
  chunkBounceDamping: 0.35,   // vertical velocity multiplier on the one ground bounce
  chunkUpKickMin: 1.5,
  chunkUpKickMax: 3.5,
  // Comfort rule (VR requirement, not a style choice): every chunk's
  // outward direction is mirrored away from the camera if it would
  // otherwise point toward it (see copito.biasAwayFromCamera), so no
  // chunk is ever launched toward the player. Recomputed fresh from the
  // live camera position at explosion time, not a fixed +Z assumption,
  // so it still holds if the player has walked to a different spot.
  explosionFlashIntensity: 2.5,
  explosionFlashDuration: 0.15,
  respawnPopDuration: 0.6,

  // Hit reactions (step 4). Squash/wobble amplitude ramps linearly
  // across the hits leading up to the explosion (hit 1 at the low end,
  // the second-to-last hit at the high end) instead of a fixed
  // per-hit-index table, so it scales automatically with hitsToExplode.
  // Applied as decaying impulses on top of the idle bob/sway, same
  // pattern as those.
  hitSquashAmplitudeRange: [0.16, 0.34],
  hitWobbleAmplitudeRange: [0.0, 0.26], // wobble ramps in from none to a real shake
  hitImpulseDuration: 0.5,     // seconds for the squash/wobble to decay out
  hitImpulseFrequency: 4,     // Hz, how fast the squash/wobble oscillates while decaying
  hitFlashColor: '#FFFFFF',
  hitFlashDuration: 0.12,      // seconds the material stays flashed
  snowPuffCount: 24,
  snowPuffSpeed: 1.3,
  snowPuffLifetime: 0.45,

  // Crack decals (step 4): per the user's reference sketch, each active
  // crack is a curved band wrapping the body's roundness -- built as a
  // ribbon mesh of several short segments following an idealized
  // sphere approximating the torso (CRACK_MASTER_ORDER/CRACK_SLOTS has
  // the fixed per-slot crossing angle/sweep, getCrackSlotsForLives has
  // which slots a given hitsToExplode shows). A real mesh-hugging
  // version (raycasting the actual glTF surface) was tried first but
  // the scarf's surface detail made the fitted curve noisy/broken; an
  // idealized sphere is mathematically clean and the torso is close
  // enough to spherical that it still reads as hugging the body.
  // Centers/radii are in Copito's own el-local meters (same frame as
  // copitoOffset); each ribbon's vertices are converted to the model's
  // raw/pre-scale space at build time (see copito.worldToModelLocal)
  // so it can be parented inside the model wrapper and inherit every
  // animation (bob/sway/squash/wobble) for free, instead of drifting
  // separately like the very first (flat, non-curved) version did.
  crackTorsoCenter: { x: 0, y: 0.7, z: 0.03 },  // slots 1-4 cross here
  crackTorsoRadius: 0.41,
  // slots 6/7: a separate crossing point, lower than the face/eyes --
  // spans roughly chin-height down to the top of the scarf.
  crackUpperCenter: { x: 0, y: 0.88, z: -0.02 },
  crackUpperRadius: 0.27,
  crackSamples: 20,      // points per curve -- smooths the ribbon
  crackWidth: 0.09,      // meters -- broad, per the user's request

  // Hit squash/wobble (step 4) rotate/scale around this point instead
  // of the model wrapper's own raw origin. The wrapper's local origin
  // sits wherever the glTF's messy export transform happens to put it
  // (far from the visible mesh -- see copitoOffset's own comment), so
  // rotating/scaling it directly swings the whole body sideways by a
  // large distance instead of wobbling in place. This pivot is a plain
  // point in el-local meters, roughly mid-body height, with no such
  // baggage -- see the hitPivot setup in copito.init.
  hitPivotHeight: 0.8,

  // Wave director (step 5 bis, new -- not in the original spec): spawn
  // points are sampled inside the ground disc (<a-circle>'s radius:
  // 9.5, above), in an arc around wherever the camera is
  // currently facing (not a fixed world angle, so this still works if
  // the player ever gains locomotion -- see wave-director's class
  // comment). The arc widens with snowman count: small waves stay
  // frontal (so an early/easy wave doesn't surprise a new player from
  // behind), but once a wave is big enough (waveArcFullThreshold) it
  // opens to a full circle -- copito.updateFacing() means every
  // snowman still turns to face the player regardless of where it
  // spawned, so there's no risk of one spawning with its back turned;
  // the only effect of a wider arc is that the player has to actually
  // turn and check their surroundings on a tough wave, which is the
  // point.
  waveMinSpawnRadius: 3,
  waveMaxSpawnRadius: 7,
  // Some type-5/7 snowmen have a chance to spawn in the outer fog
  // transition (fog starts at 4.5m and reaches full opacity at 7.9m),
  // so they emerge as silhouettes without spawning past visibility.
  fogSpawnMinType: 5,
  fogSpawnChance: 0.6,
  fogSpawnMinRadius: 6.1,
  waveMinSeparation: 1.4,        // meters between simultaneous spawn points in one wave
  waveArcNarrowDeg: 70,          // frontal arc for a single-snowman wave
  waveArcWideDeg: 150,           // frontal arc for a small multi-snowman wave
  waveArcFullDeg: 360,           // full circle -- can spawn behind the player
  waveArcFullThreshold: 5,       // snowman count at/above which the full-circle arc kicks in
  waveMaxConcurrentSnowmen: 8,   // cap once past the authored WAVE_TABLE (see getWaveConfig)
  waveIntermissionDelay: 2.5,    // full intermission duration, reached by wave 5
  waveIntermissionStartDelay: 1, // shorter pause after the opening wave
  waveIntermissionFullDelayWave: 5, // keep the full delay from this wave onward
  waveDestroyBonusPerLife: 10,   // score per "life" (hitsToExplode) on a kill -- a type-7 kill is worth more than a type-1
  // Landscape changes are distributed across the configured run. The
  // first change stays at 50%; the second moves from 90% at 10 waves to
  // 70% at 20 waves. Threshold ratios identify the wave number to start
  // (not the zero-based index), so 10 waves changes on levels 5 and 9.
  // After a round is cleared, wait this long (ms) so the round banner can
  // be read, then fade to the next landscape. The next round's snowmen
  // only appear once the new landscape has faded in.
  landscapeFadeDelay: 1600,
  landscapeTransitionRatios: {
    first: 0.5,
    secondAt10Waves: 0.9,
    secondAt20Waves: 0.7
  },
  // Add entries for new photos here after adding their <img> assets in
  // index.html. Each entry supplies sky/ground asset selectors, fog, and
  // rotation; the first entry mirrors the scene's existing look.
  landscapes: [
    {
      skyAsset: '#sky',
      groundAsset: '#groundTex',
      rotation: '0 120 0',
      fog: { type: 'linear', color: '#aab0b8', near: 4.5, far: 7.9 }
    },
    {
      skyAsset: '#sky2',
      groundAsset: '#ground2',
      rotation: '0 120 0',
      fog: { type: 'linear', color: '#9CACC6', near: 4.5, far: 7.9 }
    },
    {
      skyAsset: '#sky3',
      groundAsset: '#ground3',
      rotation: '0 120 0',
      fog: { type: 'linear', color: '#6B727D', near: 4.5, far: 7.9 }
    }
  ],
  // Wave-clear/time bonuses start at wave 5. Accuracy starts immediately
  // and scales with both the hit rate and the wave's base snowman score.
  waveBonusStartWave: 5,
  waveClearBonus: 50,
  waveClearBonusIncreasePerWave: 10,
  waveSoftTimerSecondsPerSnowman: 5,
  waveSoftTimerBonusPerSnowman: 10,
  waveSoftTimerDecayPerSecond: 1,
  waveTimeBonusIncreasePerWave: 0.1,
  waveEfficiencyStartWave: 1,
  waveEfficiencyBonusBase: 0.25,
  waveEfficiencyBonusIncreasePerWave: 0.05,
  waveEfficiencyBonusMax: 0.75,

  // End-of-run credits screen (step 7). Modular on purpose: once
  // (waveIndex + 1) reaches this number, wave-director stops scheduling
  // further waves and emits 'game-complete' instead -- end-screen.js
  // freezes the game and shows a one-shot in-VR panel (score + credits)
  // until a 'snowball-thrown' event (any throw, see snowball-thrower's
  // spawn()) tells it to restart from wave 1. Raise this later for a
  // longer run without touching any other code.
  creditsAfterWave: 10,
  // World-space placement/size for that panel -- spawned once in front
  // of wherever the player is looking at the moment the game completes
  // (not head-locked, see end-screen.js), so it reads like a sign
  // placed in the world rather than UI glued to your eyes. Height isn't
  // configured here -- vr-panel.js's buildPanel derives it from the
  // actual title/body font sizes and line budgets, so it can never end
  // up out of proportion with the text it has to hold (see that file's
  // class comment for why that matters).
  creditsPanelDistance: 2.0,
  creditsPanelWidth: 2.0,
  creditsParticleCount: 90,

  // Welcome/intro panel (step 7): stays up until the player has thrown
  // enough snowballs to start a run; the credits panel uses a separate
  // higher count to prevent accidental restarts.
  welcomePanelDistance: 1.7,
  welcomePanelWidth: 1.6,
  welcomeShotsToStart: 3,
  restartShotsToStart: 5,
  scorePopupDuration: 1.4,
  scorePopupHeight: 0.55,

  // Sound settings (step 6)
  sound: {
    // Original, unmodified xeno-canto recordings (CC BY-NC-ND 4.0, see
    // ASSETS.md). sound-manager plays short excerpts of them only.
    birdRecordings: {
      rayadito: 'assets/audio/rayadito-xc1075472.mp3',
      chucao: 'assets/audio/chucao-xc1075454.mp3'
    },
    // CC0 snow-step recordings, one is picked at random per step.
    footstepSamples: [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
      'assets/audio/steps/snow-step-0' + n + '.ogg'),
    // A step needs this much horizontal movement (m) and at least this
    // long (ms) since the previous one: a steady walking cadence, even
    // when desktop keyboard movement keeps accelerating.
    footstepDistance: 0.6,
    footstepMinInterval: 560,
    // Impacts closer than this (m) are not louder than at this distance.
    impactRefDistance: 5,
    birdCallStartWave: 6,
    birdRoundDelayMin: 5000,
    birdRoundDelayMax: 20000,
    // After a call, another one follows within the same round.
    birdRepeatDelayMin: 8000,
    birdRepeatDelayMax: 16000,
    // Chance a call is a chucao (rest rayadito). The same bird never
    // sings three times in a row, so the real share ends up near 60%.
    chucaoShare: 0.75
  },
  // Sound volumes 0 to 1. Keep environmental and snow sounds subtle.
  volume: {
    master: 0.7,
    throw: 0.16,
    hit: 0.26,
    explosion: 0.26,
    footstep: 0.13,
    forestBird: 0.5,
    wind: 0.025,
    windWalk: 0.07              // the wind rises a little while walking (Care)
  },

  // Haptic pulses: [intensity 0 to 1, duration ms] (step 6)
  haptics: {
    throw: [0.3, 40],
    hit: [0.6, 80],
    explosion: [1.0, 150]
  },

  // Copito's palette, so the whole look can be re-tinted from one place
  colors: {
    snowBase: '#CFF5EA',
    snowLight: '#E2FBF4',
    tealDark: '#0B3D3A',
    tealMid: '#17A2A0',
    teal: '#14B8A6',
    tealStripe: '#0F766E',
    iceNose: '#2EC4B6',
    crownCyan: '#7DF9FF',
    sparkle: '#B8FFF4',
    snowball: '#F4FFFD',
    // Crack ribbons (step 4): one icy glow color, same across every
    // slot (the user's call -- the earlier per-slot rainbow palette
    // didn't match their reference). The gradient texture itself (see
    // getCrackGlowTexture) fades this color out at the edges and up to
    // white-hot at the center, so no separate dark "core" color is
    // needed anymore.
    crackGlow: '#7DF9FF',
    // Head-aim reticle (stage 3): ice blue body, white core, thin dark
    // edge; a deeper ice blue while the gaze is on a target.
    reticleEdge: 'rgba(8, 39, 35, 0.8)',
    reticleIce: '#BFE0F2',
    reticleIceOnTarget: '#8FE3F0',
    reticleCore: '#FFFFFF',
    startFlakeTint: '#9FE3F5' // the start flake turns toward this with each hit
  }
};
