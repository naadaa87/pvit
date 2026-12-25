import { json } from "../_lib.js";
import { photoStore } from "../_photo.js";
import { mailOn, alertOn } from "../_mail.js";
/* GET /api/health — 오픈 점검용: 무엇이 연결돼 있는지 (값은 보여주지 않는다) */
export const onRequestGet = ({ env }) => json({ ok: true, db: !!env.DB, admin: !!env.ADMIN_PASSWORD, photos: photoStore(env), mail: mailOn(env), alert: alertOn(env), kv: !!env.PVIT_KV, webhook: !!env.NOTIFY_WEBHOOK, time: new Date().toISOString() });
