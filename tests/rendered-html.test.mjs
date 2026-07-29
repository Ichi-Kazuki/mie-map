import assert from "node:assert/strict";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set(
    "test",
    `${process.pid}-${Date.now()}-${pathname}`
  );
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: "text/html" }
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 })
      }
    },
    {
      waitUntil() {},
      passThroughOnException() {}
    }
  );
}

test("server-renders the みえマプ MVP", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>みえマプ \| ベビーカーで迷わない施設ナビ<\/title>/i);
  assert.match(html, /現在地を使いますか？/);
  assert.match(html, /検証用プロトタイプ/);
  assert.match(html, /東京国際フォーラム/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("server-renders a direct checkpoint URL", async () => {
  const response = await render("/c/demo-entrance-a-1f");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /チェックポイントを確認しました/);
  assert.match(html, /バリアフリー入口 A/);
  assert.match(html, /リアルタイム現在地ではなく/);
});

test("starter preview was removed", async () => {
  const { access } = await import("node:fs/promises");
  await assert.rejects(
    access(new URL("../app/_sites-preview/SkeletonPreview.tsx", templateRoot))
  );
});
