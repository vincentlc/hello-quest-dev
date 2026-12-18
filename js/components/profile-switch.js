import { CONFIG } from '../config.js';
import { getProfileId, setProfile, otherProfileId } from '../profiles.js';

// ---------------------------------------------------------------------
// profile-switch: lives on <a-scene>. Switches between the Care and Play
// profiles (js/profiles.js). The active profile's name is shown by
// wave-hud.js, in the always-visible strip at the top of the view.
//
// Ways to switch (docs/GUIDELINES.md, section 4):
// - headset: hold both grip buttons + Y (left controller) for
//   profileSwitchHoldSeconds. Y is free: A is sound, B is the adult
//   recenter, the triggers throw;
// - desktop: Shift+J;
// - URL: ?perfil=juego starts in Play (read once, at load).
// Every reload starts in Care otherwise.
//
// Switching never reloads the page (a reload would drop the player out
// of VR). It emits 'profile-changed' on the scene instead; each game
// component resets itself on that event and cancels its own timers, so
// the new profile starts clean from the welcome panel.
// ---------------------------------------------------------------------
AFRAME.registerComponent('profile-switch', {
  init: function () {
    this.leftGrip = false;
    this.rightGrip = false;
    this.yHeld = false;
    this.holdStartedAt = null;
    this.chordUsed = false; // one switch per hold: release to switch again

    var params = new URLSearchParams(window.location.search);
    if (params.get('perfil') === 'juego') setProfile('play');

    this.onKeyDown = (evt) => {
      if (evt.code !== 'KeyJ' || !evt.shiftKey || evt.repeat) return;
      evt.preventDefault();
      this.switchProfile();
    };
    window.addEventListener('keydown', this.onKeyDown);

    this.leftHand = this.el.querySelector('#leftHand');
    this.rightHand = this.el.querySelector('#rightHand');
    if (!this.leftHand || !this.rightHand) {
      throw new Error('[profile-switch] Expected #leftHand and #rightHand controllers.');
    }
    this.handlers = [
      [this.leftHand, 'gripdown', () => { this.leftGrip = true; }],
      [this.leftHand, 'gripup', () => { this.leftGrip = false; }],
      [this.rightHand, 'gripdown', () => { this.rightGrip = true; }],
      [this.rightHand, 'gripup', () => { this.rightGrip = false; }],
      [this.leftHand, 'ybuttondown', () => { this.yHeld = true; }],
      [this.leftHand, 'ybuttonup', () => { this.yHeld = false; }]
    ];
    this.handlers.forEach((h) => h[0].addEventListener(h[1], h[2]));
  },

  switchProfile: function () {
    setProfile(otherProfileId());
    console.log('[profile-switch] profile: ' + getProfileId());
    this.el.emit('profile-changed', { profile: getProfileId() });
  },

  tick: function (time) {
    if (!(this.leftGrip && this.rightGrip && this.yHeld)) {
      this.holdStartedAt = null;
      this.chordUsed = false;
      return;
    }
    if (this.chordUsed) return;
    if (this.holdStartedAt === null) this.holdStartedAt = time;
    if (time - this.holdStartedAt >= CONFIG.profileSwitchHoldSeconds * 1000) {
      this.chordUsed = true;
      this.switchProfile();
    }
  },

  remove: function () {
    window.removeEventListener('keydown', this.onKeyDown);
    this.handlers.forEach((h) => h[0].removeEventListener(h[1], h[2]));
  }
});
