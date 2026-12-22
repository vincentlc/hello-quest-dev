import { CONFIG } from './config.js';

// ---------------------------------------------------------------------
// profiles: the two game profiles, as small sets of overrides on top of
// CONFIG (see docs/GUIDELINES.md, section 4).
//
// - care ("Curación", the default): the profile meant for a dressing
//   change. Snowmen only in front (25 degrees to each side), at most 6
//   per round, no flashes, no floating points, no bonuses or record.
//   Head aim with automatic throw, no aim arcs (js/components/head-aim.js).
//   Starts with a big snowflake instead of a text panel, and the rounds
//   loop with no end screen (js/components/start-flake.js, wave-director).
//   Posture recenter for seated, reclined or lying down players
//   (js/components/posture-rig.js): everything is placed toward the
//   rig's front, not toward the gaze. Rounds are the stops of
//   js/data/stop-table.js (2 to 6 snowmen of three sizes, some on
//   mounds), with a short fade between stops.
// - play ("Juego"): the game as it was before profiles existed. It has
//   no overrides on purpose, so every value comes straight from CONFIG.
//
// Components never test the profile id; they ask profileValue(key) for
// the value they need. Every reload starts in care: the active profile
// lives only in this module, never in storage.
// ---------------------------------------------------------------------
export var PROFILE_IDS = ['care', 'play'];

export var PROFILES = {
  care: {
    // Same arc for every round size: 25 degrees to each side of the
    // front, never behind or far to the side of a player lying down.
    waveArcNarrowDeg: 50,
    waveArcWideDeg: 50,
    waveArcFullDeg: 50,
    maxSnowmenPerRound: 6,
    explosionFlashIntensity: 0,
    hitFlashEnabled: false,
    scorePopupsEnabled: false,
    waveBonusesEnabled: false,
    bestScoreEnabled: false,
    autoThrowEnabled: true,
    showTrajectory: false,
    startFlakeEnabled: true,
    endlessRounds: true,
    landedStackingEnabled: false,
    postureRecenterEnabled: true,
    stopsEnabled: true
  },
  play: {}
};

var activeId = 'care';

export function getProfileId() {
  return activeId;
}

// Returns true if the profile actually changed.
export function setProfile(id) {
  if (!PROFILES[id]) throw new Error('[profiles] Unknown profile: ' + id);
  if (id === activeId) return false;
  activeId = id;
  return true;
}

// The active profile's visible name, from the given I18N block.
export function profileName(lang) {
  return activeId === 'care' ? lang.profileCare : lang.profilePlay;
}

export function otherProfileId() {
  return activeId === 'care' ? 'play' : 'care';
}

// The active profile's value for `key`, or CONFIG's when the profile does
// not override it.
export function profileValue(key) {
  var overrides = PROFILES[activeId];
  if (Object.prototype.hasOwnProperty.call(overrides, key)) return overrides[key];
  if (!Object.prototype.hasOwnProperty.call(CONFIG, key)) {
    throw new Error('[profiles] Unknown setting: ' + key);
  }
  return CONFIG[key];
}
