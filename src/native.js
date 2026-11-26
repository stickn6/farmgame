// Phone-app glue for the Android / iOS builds (Capacitor). In a normal browser every function here is a no-op,
// so the web version behaves exactly as before.
import { Capacitor, SystemBars, SystemBarType } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';

export const isNative = Capacitor.isNativePlatform();

// The save lives in localStorage (what Game reads synchronously), mirrored to native storage (Preferences:
// SharedPreferences on Android, UserDefaults on iOS). iOS may clear a web view's localStorage when the phone runs
// low on space; the native copy survives that and is put back on the next start.
const SAVE_KEYS = ['sunny-acres-save-v1', 'sunny-acres-save-v1-backup'];
const CLEARED = 'sunny-acres-cleared'; // set by a farm reset, so the native copy isn't put back afterwards

const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* full or unavailable */ } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* unavailable */ } };
const stamp = (raw) => { try { return JSON.parse(raw).lastSeen || 0; } catch (e) { return -1; } };

const pending = new Map(); // key → value waiting to be copied to native storage (null = remove)
let flushTimer = null;

function flush() {
  clearTimeout(flushTimer);
  flushTimer = null;
  for (const [key, value] of pending) {
    if (value == null) Preferences.remove({ key }).catch(() => {});
    else Preferences.set({ key, value }).catch(() => {});
  }
  pending.clear();
}

function queue(key, value) {
  pending.set(key, value);
  // while the app is going to the background, copy at once; otherwise at most once a second
  if (typeof document !== 'undefined' && document.hidden) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, 1000);
}

// Returns the storage object to hand to `new Game({ storage })`, or undefined in a browser (Game then uses
// localStorage as before). Must be awaited before the Game is created.
export async function prepareStorage() {
  if (!isNative) return undefined;
  try {
    if (lsGet(CLEARED)) {
      // the player started a new farm: drop the old native copy for good
      await Promise.all(SAVE_KEYS.map((key) => Preferences.remove({ key }).catch(() => {})));
      lsDel(CLEARED);
    } else {
      for (const key of SAVE_KEYS) {
        const { value } = await Preferences.get({ key });
        const local = lsGet(key);
        if (value && (!local || stamp(value) > stamp(local))) lsSet(key, value);
        else if (local && local !== value) queue(key, local); // first launch after an update: start the mirror
      }
    }
  } catch (e) { /* native storage unavailable: localStorage alone still works */ }
  return {
    getItem: (key) => lsGet(key),
    setItem: (key, value) => {
      localStorage.setItem(key, value); // let a full-storage error reach Game, like plain localStorage
      lsDel(CLEARED);
      if (SAVE_KEYS.includes(key)) queue(key, value);
    },
    removeItem: (key) => {
      lsDel(key);
      if (SAVE_KEYS.includes(key)) { lsSet(CLEARED, '1'); queue(key, null); flush(); }
    },
  };
}

// Wires the app lifecycle to the running game. `ctrl` is the Controller from main.js.
export function attachNative(ctrl) {
  if (!isNative) return;
  // Android back button / gesture: close whatever is open, else send the app to the background (like Home)
  App.addListener('backButton', () => { if (!ctrl.back()) App.minimizeApp(); });
  App.addListener('pause', () => {
    ctrl.game.save();
    flush();
    ctrl.audio.pause?.();
  });
  App.addListener('resume', () => ctrl.audio.resume?.());
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  // full screen for the farm: hide the clock / battery bar (it slides back with a swipe)
  SystemBars.hide({ bar: SystemBarType.StatusBar }).catch(() => {});
  // the game has drawn its first frame: lift the splash screen
  requestAnimationFrame(() => SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {}));
}
