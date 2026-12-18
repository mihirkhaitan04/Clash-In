const fs = require('node:fs');
const path = require('node:path');
const {
  withAndroidManifest,
  withDangerousMod,
  withGradleProperties,
  withMainApplication,
} = require('expo/config-plugins');

const WATCHER_PACKAGE = 'com.clashlinkedin.watcher';
const SOURCE_KOTLIN_DIR = path.join(
  __dirname,
  '..',
  'modules',
  'clash-watcher',
  'android',
  'src',
  'main',
  'java',
  'com',
  'clashlinkedin',
  'watcher',
);

/**
 * Ensures a `<uses-permission>` entry exists once inside `manifest['uses-permission']`.
 * @param {any} manifest
 * @param {string} name
 * @param {Record<string, string>} [extraAttrs]
 */
function ensurePermission(manifest, name, extraAttrs = {}) {
  if (!Array.isArray(manifest['uses-permission'])) {
    manifest['uses-permission'] = [];
  }
  const exists = manifest['uses-permission'].some(
    (entry) => entry && entry.$ && entry.$['android:name'] === name,
  );
  if (!exists) {
    manifest['uses-permission'].push({
      $: {
        'android:name': name,
        ...extraAttrs,
      },
    });
  }
}

/**
 * Upserts a named component (`service`, `activity`, `receiver`) inside `<application>`.
 * @param {any} application
 * @param {'service' | 'activity' | 'receiver'} key
 * @param {any} item
 */
function upsertComponent(application, key, item) {
  if (!Array.isArray(application[key])) {
    application[key] = [];
  }
  const targetName = item.$['android:name'];
  const idx = application[key].findIndex(
    (existing) => existing && existing.$ && existing.$['android:name'] === targetName,
  );
  if (idx >= 0) {
    application[key][idx] = item;
  } else {
    application[key].push(item);
  }
}

/**
 * Upserts a property key/value inside Expo's `gradle.properties` mod array.
 * @param {Array<{ type: string, key?: string, value?: string }>} props
 * @param {string} key
 * @param {string} value
 */
function setGradleProperty(props, key, value) {
  const existing = props.find((item) => item.type === 'property' && item.key === key);
  if (existing) {
    existing.value = value;
  } else {
    props.push({ type: 'property', key, value });
  }
}

/**
 * Expo Config Plugin that wires the Clash-In Kotlin background watcher into Android builds.
 * @param {import('expo/config').ExpoConfig} config
 */
function withClashWatcher(config) {
  config = withGradleProperties(config, (mod) => {
    // Target modern 64-bit phones (arm64-v8a) and enable R8 + resource shrinking to cut APK size.
    setGradleProperty(mod.modResults, 'reactNativeArchitectures', 'arm64-v8a');
    setGradleProperty(mod.modResults, 'android.enableMinifyInReleaseBuilds', 'true');
    setGradleProperty(mod.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'true');
    return mod;
  });
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest.$) {
      manifest.$ = /** @type {any} */ ({ 'xmlns:android': 'http://schemas.android.com/apk/res/android' });
    }
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    ensurePermission(manifest, 'android.permission.INTERNET');
    ensurePermission(manifest, 'android.permission.PACKAGE_USAGE_STATS', {
      'tools:ignore': 'ProtectedPermissions',
    });
    ensurePermission(manifest, 'android.permission.POST_NOTIFICATIONS');
    ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE');
    ensurePermission(manifest, 'android.permission.FOREGROUND_SERVICE_DATA_SYNC');
    ensurePermission(manifest, 'android.permission.RECEIVE_BOOT_COMPLETED');

    const application = manifest.application && manifest.application[0];
    if (application) {
      upsertComponent(application, 'service', {
        $: {
          'android:name': `${WATCHER_PACKAGE}.ClashWatcherService`,
          'android:exported': 'false',
          'android:foregroundServiceType': 'dataSync',
        },
      });

      upsertComponent(application, 'activity', {
        $: {
          'android:name': `${WATCHER_PACKAGE}.SyncTrampolineActivity`,
          'android:exported': 'false',
          'android:excludeFromRecents': 'true',
          'android:noHistory': 'true',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
        },
      });

      upsertComponent(application, 'receiver', {
        $: {
          'android:name': `${WATCHER_PACKAGE}.BootCompletedReceiver`,
          'android:enabled': 'true',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } }],
          },
        ],
      });
    }

    return mod;
  });

  config = withMainApplication(config, (mod) => {
    let contents = mod.modResults.contents;
    const importLine = `import ${WATCHER_PACKAGE}.ClashWatcherPackage`;

    if (!contents.includes(importLine)) {
      if (mod.modResults.language === 'kt') {
        contents = contents.replace(
          /^(package\s+[^\r\n]+)/m,
          `$1\n\n${importLine}`,
        );
      } else {
        contents = contents.replace(
          /^(package\s+[^;\r\n]+;)/m,
          `$1\n\n${importLine};`,
        );
      }
    }

    if (!contents.includes('ClashWatcherPackage()')) {
      if (mod.modResults.language === 'kt') {
        const applyPattern = /(PackageList\(this\)\.packages\.apply\s*\{)/;
        const valPattern = /(val\s+packages\s*=\s*PackageList\(this\)\.packages)/;
        if (applyPattern.test(contents)) {
          contents = contents.replace(applyPattern, `$1\n              add(ClashWatcherPackage())`);
        } else if (valPattern.test(contents)) {
          contents = contents.replace(valPattern, `$1\n            packages.add(ClashWatcherPackage())`);
        } else {
          throw new Error(
            'withClashWatcher: could not locate PackageList(this).packages in MainApplication.kt',
          );
        }
      } else {
        contents = contents.replace(
          /(List<ReactPackage>\s+packages\s*=\s*new\s+PackageList\(this\)\.getPackages\(\);)/,
          `$1\n      packages.add(new ClashWatcherPackage());`,
        );
      }
    }

    mod.modResults.contents = contents;
    return mod;
  });

  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const targetDir = path.join(
        mod.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'clashlinkedin',
        'watcher',
      );
      fs.mkdirSync(targetDir, { recursive: true });

      const ktFiles = fs.readdirSync(SOURCE_KOTLIN_DIR).filter((f) => f.endsWith('.kt'));
      for (const file of ktFiles) {
        fs.copyFileSync(path.join(SOURCE_KOTLIN_DIR, file), path.join(targetDir, file));
      }

      // Keep ClashWatcher Kotlin classes intact when R8/ProGuard minifies release builds.
      const proguardPath = path.join(mod.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const keepRule = '-keep class com.clashlinkedin.watcher.** { *; }';
      const currentProguard = fs.existsSync(proguardPath)
        ? fs.readFileSync(proguardPath, 'utf8')
        : '';
      if (!currentProguard.includes(keepRule)) {
        const prefix = currentProguard && !currentProguard.endsWith('\n') ? '\n' : '';
        fs.writeFileSync(proguardPath, `${currentProguard}${prefix}${keepRule}\n`, 'utf8');
      }
      return mod;
    },
  ]);

  return config;
}

module.exports = withClashWatcher;
