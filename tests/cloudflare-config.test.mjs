import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const generatedConfigUrl = new URL("../dist/server/wrangler.json", import.meta.url);

test("generated Worker configuration has unique compatibility flags", async () => {
  const config = JSON.parse(await readFile(generatedConfigUrl, "utf8"));
  const flags = config.compatibility_flags ?? [];

  assert.equal(
    new Set(flags).size,
    flags.length,
    `duplicate compatibility flags: ${flags.join(", ")}`
  );
  assert.equal(flags.filter((flag) => flag === "nodejs_compat").length, 1);
});

test("generated Worker configuration includes required bindings", async () => {
  const config = JSON.parse(await readFile(generatedConfigUrl, "utf8"));

  assert.equal(config.assets?.binding, "ASSETS");
  assert.equal(config.assets?.directory, "../client");
  assert.equal(config.images?.binding, "IMAGES");
});
