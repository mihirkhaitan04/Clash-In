const assert = require('node:assert/strict');
const { describe, it } = require('node:test');

const withClashWatcher = require('../plugins/withClashWatcher');

describe('withClashWatcher Expo config plugin', () => {
  it('registers manifest mods, MainApplication mod, and Kotlin copy mod', () => {
    const result = /** @type {any} */ (
      withClashWatcher(
        /** @type {any} */ ({
          name: 'Clash-In',
          slug: 'clash-in',
        }),
      )
    );

    assert.ok(result.mods && result.mods.android);
    assert.equal(typeof result.mods.android.manifest, 'function');
    assert.equal(typeof result.mods.android.mainApplication, 'function');
    assert.equal(typeof result.mods.android.dangerous, 'function');
  });
});
