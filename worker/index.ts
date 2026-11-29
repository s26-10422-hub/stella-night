// /api 는 여기서, 나머지 화면은 정적 파일(ASSETS)이 처리한다.
import { Hono } from "hono";
import { type Bindings, describeError } from "./lib";
import { socialSnapshot } from "./social";
import { liveSnapshot } from "./live";
import { musicSnapshot } from "./music";

const app = new Hono<{ Bindings: Bindings }>().basePath("/api");

app.use("*", async (c, next) => {
  await next();
  c.header("cache-control", "no-store");
  c.header("x-robots-tag", "noindex");
});

app.get("/health", c => c.json({ ok: true }));
app.get("/social-stats", async c => c.json(await socialSnapshot(c.env)));
app.get("/live-status", async c => c.json(await liveSnapshot(c.env)));
app.get("/music", async c => c.json(await musicSnapshot(c.env)));
// External heartbeat: one bounded step, using the same shared lock and cooldown
// as visitors. No force option, provider keys, full catalog or detached work.
// Call once a minute so unfinished cycles continue without any open browser.
app.get("/music-refresh", async c => {
  const snapshot = await musicSnapshot(c.env);
  const ok = snapshot.connected && !snapshot.error;
  return c.json({
    ok,
    status: !snapshot.connected ? "not_connected" : snapshot.error ? "delayed" : snapshot.working ? "working" : "waiting",
    checkedAt: snapshot.checkedAt,
    retryAfterSeconds: Math.ceil(snapshot.refreshAfter / 1000),
  }, ok ? 200 : 503);
});

app.notFound(c => c.json({ error: "not found" }, 404));
app.onError((err, c) => {
  console.error(`[api] ${c.req.method} ${c.req.path} 500\n${describeError(err)}`);
  return c.json({ error: "잠시 뒤 다시 시도해 주세요" }, 500);
});

export default app;
