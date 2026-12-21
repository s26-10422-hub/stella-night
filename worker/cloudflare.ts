// Only the owner's Cloudflare deployment enables a native scheduled event.
// BAZE keeps worker/index.ts and its existing request-driven behavior.
import app from './index';
import { musicSnapshot } from './music';
import type { Bindings } from './lib';

export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Bindings) {
    // Await one bounded step, sharing the visitor/heartbeat lock and cooldown.
    const snapshot = await musicSnapshot(env);
    const status = !snapshot.connected ? 'not_connected' : snapshot.error ? 'delayed' : snapshot.working ? 'working' : 'waiting';
    console.info(JSON.stringify({
      event: 'music_scheduled_refresh', scheduledAt: controller.scheduledTime,
      status, phase: snapshot.phase, checkedAt: snapshot.checkedAt,
    }));
    if (!snapshot.connected || snapshot.error) throw new Error('music_scheduled_refresh_delayed');
  },
} satisfies ExportedHandler<Bindings>;
