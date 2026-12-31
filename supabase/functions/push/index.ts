// Müzik Sokağı · telefon bildirimleri (Web Push).
// Türler: subscribe (abone kaydı), arrive (arkadaş geldi), event_new (yeni etkinlik), guestbook (evine not), tick (dakikalık: başlayan etkinlikler)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const secret = async (n: string) => (await db.rpc("push_secret", { n })).data as string;
const clip = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").slice(0, n);
let ready = false;

async function sendAll(payload: Record<string, unknown>, opt: { except?: string; only?: string } = {}) {
  if (!ready) { webpush.setVapidDetails("mailto:muzik-sokagi@example.com", await secret("vapid_public"), await secret("vapid_private")); ready = true; }
  let q = db.from("push_subs").select("endpoint, sub, net_id");
  if (opt.only) q = q.eq("net_id", opt.only);
  const { data } = await q; let sent = 0;
  await Promise.all((data || []).filter((s) => s.net_id !== opt.except).map(async (s) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 3600 }); sent++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }));
  return sent;
}
// aynı kişiden aynı türde çok sık bildirim gitmesin
async function limited(id: string, type: string, minutes: number) {
  const since = new Date(Date.now() - minutes * 60e3).toISOString();
  const { data } = await db.from("push_log").select("at").eq("net_id", id).eq("type", type).gt("at", since).limit(1);
  if (data?.length) return true; await db.from("push_log").insert({ net_id: id, type }); return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let b: any; try { b = await req.json(); } catch (_) { return J({ error: "bad json" }, 400); }
  const id = clip(b.id, 40), name = clip(b.name, 20) || "Biri";
  try {
    if (b.type === "key") return J({ key: await secret("vapid_public") });
    if (b.type === "subscribe") {
      const s = b.sub; if (!s?.endpoint || !String(s.endpoint).startsWith("https://")) return J({ error: "sub" }, 400);
      await db.from("push_subs").upsert({ endpoint: s.endpoint, sub: s, net_id: id, name }); return J({ ok: true });
    }
    if (b.type === "unsubscribe") { await db.from("push_subs").delete().eq("endpoint", clip(b.endpoint, 1000)); return J({ ok: true }); }
    if (b.type === "arrive") { if (await limited(id, "arrive", 30)) return J({ skipped: true }); return J({ sent: await sendAll({ title: `🎵 ${name} sokağa geldi`, body: "Gel, birlikte dinleyin.", tag: "arrive-" + id }, { except: id }) }); }
    if (b.type === "event_new") { if (await limited(id, "event_new", 2)) return J({ skipped: true }); return J({ sent: await sendAll({ title: `📅 Yeni etkinlik: ${clip(b.title, 60)}`, body: `${name} · ${clip(b.when, 40)} · ${clip(b.area, 40)}`, tag: "ev" }, { except: id }) }); }
    if (b.type === "guestbook") { if (await limited(id, "gb-" + clip(b.owner, 40), 5)) return J({ skipped: true }); return J({ sent: await sendAll({ title: `📖 ${name} evine not bıraktı`, body: clip(b.text, 100), tag: "gb" }, { only: clip(b.owner, 40) }) }); }
    if (b.type === "tick") {
      if (b.key !== (await secret("cron_key"))) return J({ error: "key" }, 403);
      const { data } = await db.from("events").select("*").eq("notified", false).lte("starts_at", new Date().toISOString()).gt("starts_at", new Date(Date.now() - 30 * 60e3).toISOString());
      let sent = 0; for (const e of data || []) { await db.from("events").update({ notified: true }).eq("id", e.id); sent += await sendAll({ title: `🎉 Başladı: ${e.title}`, body: `${e.area_name || "Müzik Sokağı"} · Hemen gel!`, tag: "ev-" + e.id }); }
      return J({ events: data?.length || 0, sent });
    }
    return J({ error: "type" }, 400);
  } catch (e) { return J({ error: String(e).slice(0, 200) }, 500); }
});
