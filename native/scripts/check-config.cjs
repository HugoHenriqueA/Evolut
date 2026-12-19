const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const output = execFileSync(process.execPath, [require.resolve("expo/bin/cli"), "config", "--type", "introspect", "--json"], {
  cwd: require("node:path").join(__dirname, ".."), encoding: "utf8", maxBuffer: 20 * 1024 * 1024,
});
const mods = JSON.parse(output)._internal.modResults;
assert.ok(mods.ios.infoPlist.UIBackgroundModes.includes("location"));
assert.ok(mods.ios.infoPlist.NSLocationAlwaysAndWhenInUseUsageDescription);
const permissions = mods.android.manifest.manifest["uses-permission"].map(p => p.$["android:name"]);
for (const permission of ["ACCESS_FINE_LOCATION", "ACCESS_BACKGROUND_LOCATION", "FOREGROUND_SERVICE_LOCATION", "ACTIVITY_RECOGNITION", "health.READ_STEPS"]) {
  assert.ok(permissions.includes("android.permission." + permission), "Missing " + permission);
}
console.log("PASS: iOS background location and Android permissions");
