import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readJson(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  return JSON.parse(source);
}

test("prototype manifest remains visibly non-production", async () => {
  const manifest = await readJson("../public/data/manifest.json");
  assert.equal(manifest.facilityId, "tif-glass");
  assert.equal(manifest.status, "draft");
  assert.match(manifest.datasetVersion, /-demo$/);
});

test("all route edges reference existing nodes", async () => {
  const graph = await readJson("../public/data/route-graph.json");
  const nodeIds = new Set(graph.nodes.map((node) => node.id));

  for (const edge of graph.edges) {
    assert.ok(nodeIds.has(edge.from), `missing from node: ${edge.from}`);
    assert.ok(nodeIds.has(edge.to), `missing to node: ${edge.to}`);
    assert.equal(edge.accessible, true);
    assert.notEqual(edge.type, "stairs");
    assert.notEqual(edge.type, "escalator");
  }
});

test("every POI references a route node", async () => {
  const [graph, poi] = await Promise.all([
    readJson("../public/data/route-graph.json"),
    readJson("../public/data/poi.json")
  ]);
  const nodeIds = new Set(graph.nodes.map((node) => node.id));

  for (const item of poi) {
    assert.ok(nodeIds.has(item.nodeId), `POI ${item.id} has no route node`);
  }
});
