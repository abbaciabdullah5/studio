// Daily video robot: niche -> script -> photos/voice -> video -> upload -> schedule on all accounts
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const E = process.env, DRY = E.DRY === '1';
const NICHE = E.NICHE || 'motivational daily tips';
const LANG = E.LANG_OUT || 'Urdu';
const STYLE = { real: ', ultra realistic photograph, natural light, sharp focus', ugc: ', amateur UGC style, shot on iPhone, handheld, real person, casual home setting', d3: ', 3D render, octane, glossy, studio lighting, high detail' }[E.STYLE || 'real'] || '';
const NETS = (E.NETWORKS || 'instagram,facebook,tiktok,youtube').split(',').map(s => s.trim()).filter(Boolean);
const TZ = E.TZ_NAME || 'Asia/Karachi', DELAY = +(E.POST_DELAY_MIN || 20), AIVID = E.AI_VIDEO === '1';
const W = 720, H = 1280, FPS = 30, OUT = 'work';
const log = (...a) => console.log(...a);
const run = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'inherit', 'inherit'] });
const probe = f => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
let hist = []; try { hist = JSON.parse(fs.readFileSync('history.json', 'utf8')); } catch {}

async function plan() {
  if (DRY) return { caption: 'Test caption #test', scenes: [1, 2, 3].map(i => ({ prompt: 'scene ' + i, line: '', text: LANG === 'Urdu' ? 'یہ ایک ٹیسٹ جملہ ہے نمبر ' + i : 'Test scene number ' + i })) };
  const prompt = `Make a 4-scene vertical social video ad/post for the niche: "${NICHE}". Language of spoken lines and on-screen text: ${LANG} (Urdu script if Urdu). Pick a fresh topic. Do NOT repeat these earlier topics: ${hist.slice(-30).join(' | ') || 'none'}. Return ONLY JSON: {"topic":"short topic","caption":"post caption with hashtags","scenes":[{"prompt":"English visual prompt for an AI image","line":"one spoken voiceover sentence","text":"short on-screen text, max 8 words"}]}`;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + E.GEMINI_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } }) });
  const j = await r.json(); if (!r.ok) throw new Error('Gemini: ' + JSON.stringify(j).slice(0, 300));
  return JSON.parse(j.candidates[0].content.parts.map(p => p.text || '').join('').replace(/```json|```/g, '').trim());
}
const pu = (k, p, q) => `https://gen.pollinations.ai/${k}/${encodeURIComponent(p)}?${q}` + (E.POLLINATIONS_KEY ? '&key=' + encodeURIComponent(E.POLLINATIONS_KEY) : '');
async function dl(url, file) { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 150)); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
const ts = s => { const ms = Math.round(s * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const wrap = t => { const L = []; let c = ''; for (const w of t.split(/\s+/)) { if ((c + ' ' + w).trim().length > 22 && c) { L.push(c); c = w; } else c = (c + ' ' + w).trim(); } if (c) L.push(c); return L.join('\n'); };

async function asset(i, sc) {
  const img = `${OUT}/s${i}.jpg`, aud = `${OUT}/s${i}.mp3`, clip = `${OUT}/s${i}.mp4c`;
  let hasA = false, hasC = false;
  if (DRY) { run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `testsrc2=s=${W}x${H}:d=1`, '-frames:v', '1', img]); return { img, hasA, hasC, aud, clip }; }
  await dl(pu('image', sc.prompt + STYLE, `width=${W}&height=${H}&nologo=true&seed=${Date.now() + i}`), img);
  try { await dl(pu('audio', sc.line, 'voice=nova'), aud); hasA = true; } catch (e) { log('audio fail', i, e.message); }
  if (AIVID) { try { await dl(pu('video', sc.prompt + STYLE, 'model=seedance&duration=5&aspectRatio=9:16'), clip); hasC = true; } catch (e) { log('clip fail', i, e.message); } }
  return { img, hasA, hasC, aud, clip };
}
function segment(i, sc, a) {
  const dur = Math.max(3.5, (a.hasA ? probe(a.aud) : 0) + 0.5), srt = `${OUT}/s${i}.srt`, out = `${OUT}/seg${i}.mp4`;
  fs.writeFileSync(srt, `1\n00:00:00,000 --> ${ts(dur)}\n${wrap(sc.text || '')}\n`);
  const sub = `subtitles=${srt}:force_style='FontName=Noto Naskh Arabic,FontSize=16,Alignment=2,MarginV=45,BorderStyle=3,Outline=2,Shadow=0,PrimaryColour=&H00FFFFFF&,OutlineColour=&H99000000&'`;
  const zoom = `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},zoompan=z='min(zoom+0.0007,1.2)':d=${Math.ceil(dur * FPS)}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${W}x${H}:fps=${FPS}`;
  const vin = a.hasC ? ['-stream_loop', '-1', '-f', 'mp4', '-i', a.clip] : ['-i', a.img];
  const vf = (a.hasC ? `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${FPS}` : zoom) + ',' + sub + ',format=yuv420p';
  const ain = a.hasA ? ['-i', a.aud] : ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo'];
  run('ffmpeg', ['-y', '-v', 'error', ...vin, ...ain, '-vf', vf, '-af', 'apad,aresample=44100', '-t', String(dur), '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-ar', '44100', '-ac', '2', out]);
  return out;
}
async function cloud(file) {
  const fd = new FormData(); fd.append('file', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), 'daily.mp4'); fd.append('upload_preset', E.CLOUDINARY_PRESET);
  const j = await (await fetch(`https://api.cloudinary.com/v1_1/${E.CLOUDINARY_CLOUD}/video/upload`, { method: 'POST', body: fd })).json();
  if (!j.secure_url) throw new Error('Cloudinary: ' + JSON.stringify(j).slice(0, 300)); return j.secure_url;
}
function when() { const d = new Date(Date.now() + DELAY * 60000); return new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short', timeStyle: 'medium' }).format(d).replace(' ', 'T'); }
async function metricool(url, caption) {
  const r = await fetch(`https://app.metricool.com/api/v2/scheduler/posts?blogId=${E.METRICOOL_BLOG_ID}&userId=${E.METRICOOL_USER_ID}`, { method: 'POST', headers: { 'X-Mc-Auth': E.METRICOOL_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ publicationDate: { dateTime: when(), timezone: TZ }, text: caption, providers: NETS.map(n => ({ network: n })), autoPublish: true, draft: false, media: [url], saveExternalMediaFiles: true }) });
  const t = await r.text(); if (!r.ok) throw new Error('Metricool ' + r.status + ' ' + t.slice(0, 300)); log('Metricool OK', t.slice(0, 200));
}
async function telegram(file, caption) {
  const fd = new FormData(); fd.append('chat_id', E.TELEGRAM_CHAT_ID); fd.append('caption', caption.slice(0, 1000)); fd.append('video', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), 'daily.mp4');
  const j = await (await fetch(`https://api.telegram.org/bot${E.TELEGRAM_BOT_TOKEN}/sendVideo`, { method: 'POST', body: fd })).json(); log('Telegram', j.ok ? 'OK' : j.description);
}
const p = await plan(); log('Topic:', p.topic || '(test)');
const segs = [];
for (let i = 0; i < p.scenes.length; i++) { const a = await asset(i, p.scenes[i]); segs.push(segment(i, p.scenes[i], a)); }
fs.writeFileSync(`${OUT}/list.txt`, segs.map(s => `file '${s.replace(OUT + '/', '')}'`).join('\n'));
const final = `${OUT}/final.mp4`;
run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${OUT}/list.txt`, '-c', 'copy', '-movflags', '+faststart', final]);
log('Video ready:', final, probe(final).toFixed(1) + 's');
if (DRY) process.exit(0);
const url = await cloud(final); log('Uploaded:', url);
if (E.METRICOOL_TOKEN) await metricool(url, p.caption);
if (E.TELEGRAM_BOT_TOKEN && E.TELEGRAM_CHAT_ID) await telegram(final, p.caption);
hist.push(p.topic || p.caption.slice(0, 80)); fs.writeFileSync('history.json', JSON.stringify(hist.slice(-60), null, 1));
log('Done.');
