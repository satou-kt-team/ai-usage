// AI 使用率ウィジェット（Scriptable・Medium 用）
// 数字は https://github.com/satou-kt-team/ai-usage の usage.json（サーバーが20分ごとに更新）。
// ログイン・トークンは使わない。取得に失敗したら前回の値を「古い」と出す。
const URL = "https://raw.githubusercontent.com/satou-kt-team/ai-usage/data/usage.json"
const fm = FileManager.local()
const cachePath = fm.joinPath(fm.documentsDirectory(), "ai-usage-cache.json")

async function load() {
  try {
    const r = new Request(URL + "?t=" + Date.now())
    r.timeoutInterval = 15
    const d = await r.loadJSON()
    fm.writeString(cachePath, JSON.stringify(d))
    return { d, stale: false }
  } catch (e) {
    if (fm.fileExists(cachePath)) return { d: JSON.parse(fm.readString(cachePath)), stale: true }
    return { d: null, stale: true }
  }
}

const pad = n => String(n).padStart(2, "0")
const WD = ["日", "月", "火", "水", "木", "金", "土"]
function jst(sec) {
  const t = new Date((sec + 9 * 3600) * 1000)
  return { m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: WD[t.getUTCDay()], H: pad(t.getUTCHours()), M: pad(t.getUTCMinutes()) }
}
function resetText(sec) {
  if (!sec) return ""
  const t = jst(sec)
  const days = Math.max(0, Math.ceil((sec * 1000 - Date.now()) / 86400000))
  return `${t.m}/${t.d}(${t.w}) ${t.H}:${t.M}（あと${days}日）`
}
function colorFor(left) {
  if (left == null) return Color.gray()
  if (left <= 10) return new Color("#ff5a5f")
  if (left <= 25) return new Color("#f5c542")
  return new Color("#5ad19a")
}
function bar(left, w, h) {
  const c = new DrawContext()
  c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2)
  c.addPath(bg); c.setFillColor(new Color("#ffffff", 0.15)); c.fillPath()
  const fw = Math.max(0, Math.min(1, (left ?? 0) / 100)) * w
  if (fw > 0) {
    const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, fw, h), h / 2, h / 2)
    c.addPath(fg); c.setFillColor(colorFor(left)); c.fillPath()
  }
  return c.getImage()
}

const { d, stale } = await load()
const w = new ListWidget()
w.backgroundColor = new Color("#1c1c1e")
w.setPadding(12, 14, 12, 14)
w.url = "https://github.com/satou-kt-team/ai-usage"

const head = w.addStack()
const title = head.addText("AI 使用量")
title.font = Font.boldSystemFont(13); title.textColor = Color.white()
head.addSpacer()
if (d) {
  const u = jst(d.updated)
  const s = head.addText(`${u.H}:${u.M} 時点${stale ? "（古い）" : ""}`)
  s.font = Font.systemFont(10); s.textColor = stale ? new Color("#f5c542") : Color.gray()
}
w.addSpacer(6)

if (!d) {
  const t = w.addText("取得できません（通信を確認）")
  t.font = Font.systemFont(12); t.textColor = new Color("#ff5a5f")
} else {
  for (const sv of d.services) {
    const row = w.addStack(); row.centerAlignContent()
    const left = row.addStack(); left.layoutVertically(); left.size = new Size(120, 0)
    const nm = left.addStack(); nm.centerAlignContent()
    const n = nm.addText(sv.name); n.font = Font.semiboldSystemFont(13); n.textColor = Color.white()
    if (sv.h5_left != null) {
      nm.addSpacer(4)
      const h = nm.addText(`5h 残${sv.h5_left}%`); h.font = Font.systemFont(9); h.textColor = colorFor(sv.h5_left)
    }
    left.addSpacer(3)
    left.addImage(bar(sv.week_left, 110, 4)).imageSize = new Size(110, 4)
    row.addSpacer(6)
    const right = row.addStack(); right.layoutVertically()
    const top = right.addStack(); top.bottomAlignContent()
    if (sv.error) {
      const e = top.addText(sv.error); e.font = Font.systemFont(12); e.textColor = Color.gray()
    } else if (sv.name === "API") {
      const v = top.addText(`$${sv.spent}`); v.font = Font.boldSystemFont(17); v.textColor = colorFor(sv.week_left)
      const c = top.addText(` / $${sv.cap}${sv.enabled === false ? " 停止中" : ""}`); c.font = Font.systemFont(10); c.textColor = Color.gray()
    } else {
      const l = top.addText("残り "); l.font = Font.systemFont(10); l.textColor = Color.gray()
      const v = top.addText(`${sv.week_left ?? "?"}%`); v.font = Font.boldSystemFont(17); v.textColor = colorFor(sv.week_left)
    }
    const r = right.addText(resetText(sv.week_reset)); r.font = Font.systemFont(9); r.textColor = Color.gray()
    w.addSpacer(5)
  }
}

if (config.runsInWidget) Script.setWidget(w)
else await w.presentMedium()
Script.complete()
