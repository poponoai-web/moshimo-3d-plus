#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""movie.json（場面・カメラ・光・テロップ・声・音）＋ scene.js（3Dの物と動き）→ 動画（MP4）

  python3 build.py 作品フォルダ conte     … 場面ごとのコマ（始まり・真ん中・終わり）を1枚に並べる
  python3 build.py 作品フォルダ scene 3   … 3番だけを、大きい画像3枚で見る（scene all で全部の場面）
  python3 build.py 作品フォルダ movie     … 動画を作る

できる物は、作品フォルダの「完成」に入る。いる物：Python 3 ／ playwright ／ ffmpeg（無ければ imageio-ffmpeg）
"""
import json, math, os, re, shutil, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import movie_core as M


def chunks(text, n=17):
    out = []
    for p in [x.strip() for x in re.split(r"(?<=[、。！？!?])", text) if x.strip()]:
        if out and len(out[-1]) + len(p) <= n and not re.search(r"[。！？!?]$", out[-1]): out[-1] += p; continue
        while len(p) > n + 3:
            mid = len(p) / 2 if len(p) <= n * 2 else n - 2          # 短い残りが出ないように、真ん中に近い切れ目で分ける
            ks = [k for k in range(5, min(n + 4, len(p) - 4)) if p[k - 1] in "はがをにでともてば" and p[k] not in "、。はがをにでとものもよねば"]
            cut = min(ks, key=lambda k: abs(k - mid)) if ks else min(n, max(5, len(p) // 2))
            out.append(p[:cut]); p = p[cut:]
        out.append(p)
    return [re.sub(r"[、。]$", "", x) for x in out]


def prepare(base):
    for f in ("movie.json", "scene.js"):
        if not os.path.exists(os.path.join(base, f)): sys.exit(f"{f} がありません：{base}")
    d = json.load(open(os.path.join(base, "movie.json"), encoding="utf-8"))
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", d.get("accent", "#FFD34D")): sys.exit("accent は #RRGGBB（例 #5CE1FF）で書く")
    if not d.get("name") or not d.get("scenes"): sys.exit("movie.json に name と scenes がいります")
    work = os.path.join(HERE, "work"); shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
    js = open(os.path.join(base, "scene.js"), encoding="utf-8").read()
    for w in ("Math.random", "Date.now", "performance.now", "requestAnimationFrame"):
        if w in js: sys.exit(f"scene.js に {w} は使えない（書き出すたびに絵が変わる）。rnd(数字) と、渡される t を使う")
    open(os.path.join(work, "scene.js"), "w", encoding="utf-8").write(js.replace("'cinema'", "'../kit.js'").replace('"cinema"', "'../kit.js'").replace("'moshimo'", "'../moshimo.js'").replace('"moshimo"', "'../moshimo.js'"))
    if os.path.isdir(os.path.join(base, "素材")): shutil.copytree(os.path.join(base, "素材"), os.path.join(work, "素材"))
    mine = os.path.join(base, "声"); mode = d.get("voice", True); t, voices, sounds = 0.0, [], []
    for i, s in enumerate(d["scenes"]):
        s["no"] = i + 1; say = s.get("say", ""); out = os.path.join(work, f"{i + 1:02d}.wav"); ok = False
        src = next((p for e in ("wav", "mp3", "m4a") for p in [os.path.join(mine, f"{i + 1:02d}.{e}")] if os.path.exists(p)), None)
        if src: M.clean_voice(src, out); ok = True
        elif mode and say:
            ok = M.speak(s.get("yomi") or say, out, d.get("voice_name"), s.get("rate") or d.get("rate") or 1)
            if not ok: print("日本語の読み上げが使えないので、声なしで作ります。"); mode = False
        vl = len(M.read_wav(out)) / M.SR if ok else 0; at = s.get("say_at", .1)
        sec = max(s.get("sec") or 0, vl + at + .14 if ok else 0, 0 if ok or s.get("sec") else max(2.0, len(say) / 8))
        s["start"], s["end"] = round(t, 3), round(t + sec, 3)
        if ok: voices.append((t + at, out))
        if say and d.get("caption", True):
            cs = chunks(say); tot = sum(map(len, cs)); a = t + at; span = vl or sec - at - .1; s["caps"] = []
            for c in cs: b = a + span * len(c) / tot; s["caps"].append(dict(text=c, start=round(a, 3), end=round(b, 3))); a = b
            s["caps"][-1]["end"] = s["end"]
        for x in s.get("sfx", []):
            p, k = (sec + float(x[0]) if float(x[0]) < 0 else float(x[0])), x[1]; sounds.append((t + p, k, x[2] if len(x) > 2 else 1))
        if i and not s.get("sfx"): print(f"見る所：{i + 1}番に、音が1つも無い")
        t += sec
    if d.get("drone", True):
        for k in range(int(t / 3) + 1): sounds.append((k * 3.0 - .5, "drone", .55))
    d["duration"] = round(t, 3); json.dump(d, open(os.path.join(work, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return d, voices, sounds


def main():
    if len(sys.argv) < 3 or sys.argv[2] not in ("conte", "scene", "movie"): sys.exit(__doc__)
    base, step = os.path.abspath(sys.argv[1]), sys.argv[2]; t0 = time.time(); d, voices, sounds = prepare(base); work = os.path.join(HERE, "work"); out = os.path.join(base, "完成"); os.makedirs(out, exist_ok=True)
    pg = M.Page(HERE, "stage.html", gpu=True)
    for w in pg.info.get("warns", []): print("見る所：", w)
    ss = d["scenes"]; at = lambda s, u: s["start"] + (s["end"] - s["start"]) * u
    if step == "conte":
        k = 0
        for s in ss:
            for u in (.12, .5, .9): pg.shot(at(s, u), os.path.join(work, f"c{k:03d}.png")); k += 1
        cols = 6 if len(ss) > 3 else 3; png = os.path.join(out, d["name"] + "_絵コンテ.png")
        M.run([M.ffmpeg(), "-y", "-loglevel", "error", "-i", os.path.join(work, "c%03d.png"), "-vf", f"scale=324:576,tile={cols}x{math.ceil(k / cols)}:padding=8:margin=8:color=0x2b2d36", "-frames:v", "1", "-update", "1", png])
        print(f"絵コンテ：{png}（1つの場面が3コマ。左上から右へ）\n長さ {d['duration']:.1f}秒 ／ 場面 {len(ss)}個")
        for s in ss: print(f"  {s['no']}番 {s['end'] - s['start']:.1f}秒  カメラ {(s.get('camera') or {}).get('move', 'push')}  光 {s.get('light', 'studio')}  {s.get('say', '')}" + ("\n        字幕の始まり：" + "／".join(f"{c['text']}{c['start'] - s['start']:.2f}" for c in s["caps"]) if s.get("caps") else ""))
    elif step == "scene":
        which = sys.argv[3] if len(sys.argv) > 3 else "all"
        for s in (ss if which == "all" else [ss[int(which) - 1]]):
            for k, u in enumerate((.12, .5, .9), 1): p = os.path.join(out, f"{s['no']}番_{k}.png"); pg.shot(at(s, u), p); print(p)
    else:
        a = os.path.join(work, "audio.wav"); bgm = d.get("bgm"); bgm = bgm and (bgm if os.path.isabs(bgm) else os.path.join(base, bgm)); M.mix_audio(d["duration"], voices, sounds, a, bgm, d.get("bgm_volume", .18))
        mp4 = os.path.join(out, d["name"] + ".mp4"); M.render(pg, d["duration"], a, mp4); M.sheet(mp4, mp4[:-4] + "_コマ一覧.png", d["duration"]); print(f"できました：{mp4}（{d['duration']:.1f}秒・{time.time() - t0:.0f}秒で書き出し）\n確認用：{mp4[:-4]}_コマ一覧.png")
    pg.close()


if __name__ == "__main__": main()
