# -*- coding: utf-8 -*-
"""書き出しの共通部分：声 → 効果音 → コマ → 動画（MP4）。build.py から使う。"""
import array, functools, http.server, math, os, platform, random, shutil, subprocess, sys, threading, wave

FPS, SR, W, H = 30, 44100, 1080, 1920


def ffmpeg():
    p = shutil.which("ffmpeg")
    if p: return p
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("ffmpeg がありません。「python3 -m pip install imageio-ffmpeg」を入れてよいか、持ち主に聞いてください。")


def run(cmd):
    r = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace")
    if r.returncode: sys.exit("動かせませんでした：" + " ".join(map(str, cmd))[:300] + "\n" + r.stderr[-800:])


# ---------- 声 ----------
def read_wav(path):
    with wave.open(path) as w:
        a = array.array("h"); a.frombytes(w.readframes(w.getnframes()))
    return a


def speak(text, out, voice=None, rate=1):
    """パソコンの読み上げで、声のファイルを作る。できたら True"""
    raw = out + ".aiff" if platform.system() == "Darwin" else out + ".raw.wav"
    if platform.system() == "Darwin":
        lst = subprocess.run(["say", "-v", "?"], capture_output=True, text=True, stdin=subprocess.DEVNULL).stdout
        ja = [l.split("ja_JP")[0].strip() for l in lst.splitlines() if "ja_JP" in l]
        if not ja: return False
        v = voice if voice in ja else next((x for x in ja if x.startswith("Kyoko")), ja[0])
        run(["say", "-v", v, "-r", str(int(210 * rate)), "-o", raw, text])
    elif platform.system() == "Windows":
        ps = ("Add-Type -AssemblyName System.Speech; [Console]::InputEncoding=[Text.Encoding]::UTF8; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; "
              "$v=$s.GetInstalledVoices()|?{$_.VoiceInfo.Culture.Name -eq 'ja-JP'}|select -First 1; if(!$v){exit 3}; $s.SelectVoice($v.VoiceInfo.Name); $s.Rate=" + str(max(-6, min(8, round(2 + (rate - 1) * 12)))) + "; "
              f"$s.SetOutputToWaveFile('{raw}'); $s.Speak([Console]::In.ReadToEnd()); $s.Dispose()")
        if subprocess.run(["powershell", "-NoProfile", "-Command", ps], input=text.encode("utf-8"), capture_output=True).returncode: return False
    else:
        return False
    clean_voice(raw, out); os.remove(raw)
    return True


def clean_voice(src, out):
    """前後の無音を切って、音の大きさをそろえる"""
    cut = "silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse"
    run([ffmpeg(), "-y", "-loglevel", "error", "-i", src, "-af", cut + ",loudnorm=I=-16:TP=-1.5", "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", out])


# ---------- 効果音（その場で計算して作る。音のファイルはいらない） ----------
_rnd = random.Random(7)
_cache = {}


def _noise(n): return [_rnd.uniform(-1, 1) for _ in range(n)]


def _sweep_noise(sec, f0, f1, shape):
    """明るさが変わっていく風の音"""
    n = int(sec * SR); out = [0.0] * n; lo = bp = 0.0
    for i, x in enumerate(_noise(n)):
        u = i / n; f = f0 * (f1 / f0) ** u; g = 2 * math.sin(math.pi * min(f, SR / 7) / SR)
        lo += g * bp; hi = x - lo - 0.9 * bp; bp += g * hi
        out[i] = bp * shape(u)
    return out


def _tone(sec, f0, f1, decay, harm=(1.0,)):
    n = int(sec * SR); out = [0.0] * n; ph = 0.0
    for i in range(n):
        u = i / n; ph += 2 * math.pi * (f0 * (f1 / f0) ** u) / SR
        a = math.exp(-decay * i / SR) * min(1, i / 60) * min(1, (n - i) / 300)
        out[i] = a * sum(h * math.sin(ph * (k + 1)) for k, h in enumerate(harm))
    return out


def _mix(*ls):
    n = max(len(l) for l in ls); out = [0.0] * n
    for l in ls:
        for i, v in enumerate(l): out[i] += v
    return out


def sfx(kind):
    """whoosh／swish／pop／tick／type／hit／boom／riser／ding／sparkle／drone／buzz"""
    if kind in _cache: return _cache[kind]
    bell = lambda u: math.sin(math.pi * u) ** 2
    k = {
        "whoosh": lambda: _sweep_noise(0.55, 300, 2600, bell),
        "swish": lambda: [v * 0.7 for v in _sweep_noise(0.26, 900, 5200, bell)],
        "pop": lambda: [v * 0.45 for v in _tone(0.13, 420, 980, 26)],
        "tick": lambda: [v * 0.28 for v in _tone(0.05, 1900, 1500, 70)],
        "type": lambda: _mix([v * 0.16 for v in _tone(0.04, 2400, 1700, 90)], [v * 0.10 * math.exp(-i / 350) for i, v in enumerate(_noise(1500))]),
        "hit": lambda: _mix([v * 0.85 for v in _tone(0.42, 150, 46, 9)], [v * 0.35 * math.exp(-i / 420) for i, v in enumerate(_noise(4000))]),
        "boom": lambda: _mix([v * 0.95 for v in _tone(1.7, 92, 30, 2.6, (1, .35, .12))], [v * 0.5 for v in _sweep_noise(1.2, 900, 90, lambda u: (1 - u) ** 3)]),
        "riser": lambda: _mix(_sweep_noise(1.2, 250, 6500, lambda u: 0.75 * u ** 2.2), [v * 0.10 * (i / (1.2 * SR)) ** 2 for i, v in enumerate(_tone(1.2, 180, 900, 0))]),
        "ding": lambda: [v * 0.24 for v in _tone(1.1, 1318, 1318, 4.2, (1, .45, .25, .1))],
        "sparkle": lambda: _mix(*[[0.0] * int(j * 0.055 * SR) + [v * 0.13 for v in _tone(0.5, f, f, 9, (1, .4))] for j, f in enumerate((1568, 2093, 2637, 3136))]),
        "buzz": lambda: [v * 0.20 for v in _tone(0.30, 128, 108, 5, (1, .8, .6, .5, .4))],
        "drone": lambda: [v * 0.16 * math.sin(math.pi * i / (4.0 * SR)) for i, v in enumerate(_mix(_tone(4.0, 55, 55, 0, (1, .5, .25)), _tone(4.0, 82.6, 82.6, 0, (.6, .2))))],
    }
    if kind not in k: sys.exit(f"効果音「{kind}」はありません。使えるのは：" + "／".join(k))
    _cache[kind] = k[kind]()
    return _cache[kind]


def mix_audio(total, voices, sounds, out, bgm=None, bgm_volume=0.18):
    """voices=[(時刻, wavの場所)]、sounds=[(時刻, 種類, 大きさ)]"""
    n = int(total * SR); buf = array.array("f", bytes(4 * n))
    for t, kind, vol in sounds:
        s = int(t * SR); gain = 0.62 * vol
        for i, v in enumerate(sfx(kind)):
            if 0 <= s + i < n: buf[s + i] += v * gain
    for t, path in voices:
        s = int(t * SR)
        for i, v in enumerate(read_wav(path)):
            if 0 <= s + i < n: buf[s + i] += v / 32768.0
    pcm = array.array("h", (int(max(-1, min(1, math.tanh(v * 1.05))) * 32000) for v in buf))
    with wave.open(out, "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    if bgm:
        tmp = out + ".mix.wav"
        run([ffmpeg(), "-y", "-loglevel", "error", "-i", out, "-stream_loop", "-1", "-i", bgm, "-filter_complex", f"[1:a]volume={bgm_volume}[b];[0:a][b]amix=inputs=2:duration=first:normalize=0", "-ar", str(SR), tmp])
        os.replace(tmp, out)


# ---------- コマ ----------
class Page:
    """絵を描く画面を、見えないブラウザで開く"""
    def __init__(self, root, path, gpu=False):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            sys.exit("playwright がありません。「python3 -m pip install playwright」→「python3 -m playwright install chromium」を入れてよいか、持ち主に聞いてください。")
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
            def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.pw = sync_playwright().start()
        args = []
        if gpu: args = ["--enable-gpu", "--ignore-gpu-blocklist"] + (["--use-angle=metal"] if sys.platform == "darwin" else ["--enable-unsafe-swiftshader"])
        self.b = self.pw.chromium.launch(headless=True, args=args)
        self.pg = self.b.new_page(viewport=dict(width=W, height=H), device_scale_factor=1)
        self.errors = []
        self.pg.on("pageerror", lambda e: self.errors.append(str(e)))
        self.pg.on("console", lambda m: self.errors.append(m.text) if m.type == "error" else None)
        self.pg.goto(f"http://127.0.0.1:{self.srv.server_address[1]}/{path}")
        try:
            self.info = self.pg.evaluate("window.ready")
        except Exception as e:
            self.close(); sys.exit("絵の準備で止まりました：" + str(e)[:900] + "\n" + "\n".join(self.errors[:5]))
        if self.errors: self.close(); sys.exit("絵の準備でエラーが出ました：\n" + "\n".join(self.errors[:5]))

    def shot(self, t, path=None):
        self.pg.evaluate("t => window.setT(t)", t)
        if self.errors: self.close(); sys.exit(f"{t:.2f}秒の絵でエラーが出ました：\n" + "\n".join(self.errors[:5]))
        kw = dict(path=path) if path else dict(type="jpeg", quality=95)
        return self.pg.screenshot(clip=dict(x=0, y=0, width=W, height=H), **kw)

    def close(self):
        self.b.close(); self.pw.stop(); self.srv.shutdown()


def render(page, total, audio, mp4):
    os.makedirs(os.path.dirname(mp4), exist_ok=True)
    n = math.ceil(total * FPS)
    p = subprocess.Popen([ffmpeg(), "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-", "-i", audio,
                          "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "medium", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k",
                          "-t", f"{n / FPS:.3f}", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    for f in range(n):
        p.stdin.write(page.shot(f / FPS))
        if f and f % (FPS * 5) == 0: print(f"  書き出し中… {f / FPS:.0f}／{total:.0f}秒", flush=True)
    p.stdin.close()
    if p.wait(): sys.exit("動画の書き出しに失敗しました。")


def sheet(mp4, png, total, cols=8):
    """1秒に1コマの一覧"""
    rows = math.ceil(math.ceil(total) / cols)
    run([ffmpeg(), "-y", "-loglevel", "error", "-i", mp4, "-vf", f"fps=1:start_time=0,scale=270:480,tile={cols}x{rows}:padding=6:color=white", "-frames:v", "1", "-update", "1", png])
