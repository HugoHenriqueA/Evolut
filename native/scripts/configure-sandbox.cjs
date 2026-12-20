const fs = require("node:fs");
const path = require("node:path");

const file = path.join(__dirname, "..", "app.json");
const config = JSON.parse(fs.readFileSync(file, "utf8"));
config.expo.name = "Evolut Fit Teste";
config.expo.android.package = "fit.evolutvida.sandbox";
fs.writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
