"""Composes and renders the three original background tracks (no samples, no third-party music).
  python make_music.py      needs: pip install numpy lameenc"""
from pathlib import Path
import base64, json
import numpy as np, lameenc
MUSIC = {}
SR = 44100
OUT = Path(__file__).resolve().parent.parent / "assets/audio"
rng = np.random.default_rng(7)
N = {n: i for i, n in enumerate(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"])}
def hz(n): return 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)

def pluck(f, d, bright=.5):                     # ukulele: Karplus-Strong string
    n = int(SR * d); p = int(SR / f); buf = rng.uniform(-1, 1, p)
    buf = bright * buf + (1 - bright) * (buf + np.roll(buf, 1)) / 2
    out = np.empty(n)
    for i in range(0, n, p):
        m = min(p, n - i); out[i:i+m] = buf[:m]
        buf = .4975 * (buf + np.roll(buf, 1))
    return out * np.minimum(1, (n - np.arange(n)) / 900)
def t_(d): return np.arange(int(SR * d)) / SR
def marimba(f, d):
    t = t_(max(d, .6)); return (np.sin(2*np.pi*f*t)*np.exp(-5*t) + .35*np.sin(2*np.pi*3.93*f*t)*np.exp(-16*t)) * np.minimum(1, t*400)
def glock(f, d):
    t = t_(1.2); return (np.sin(2*np.pi*f*t)*np.exp(-3.5*t) + .3*np.sin(2*np.pi*2.76*f*t)*np.exp(-9*t)) * np.minimum(1, t*600)
def bass(f, d):
    t = t_(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(4*np.pi*f*t) + .12*np.sin(6*np.pi*f*t)) * np.exp(-2.2*t) * np.minimum(1, t*200) * np.minimum(1, (d-t)*60)
def flute(f, d):
    t = t_(d); v = 1 + .004*np.sin(2*np.pi*5.2*t)*np.minimum(1, t*3)
    ph = 2*np.pi*f*np.cumsum(v)/SR
    return (np.sin(ph) + .22*np.sin(2*ph) + .06*np.sin(3*ph)) * np.minimum(1, t*22) * np.minimum(1, (d-t)*18)
def hp(x): return np.diff(x, prepend=0)
def shaker(): t = t_(.07); return hp(rng.normal(0, .5, len(t))) * np.exp(-55*t)
def clap(): t = t_(.16); return hp(rng.normal(0, .6, len(t))) * (np.exp(-32*t) + .5*np.exp(-150*abs(t-.012)))
def kick(): t = t_(.22); return np.sin(2*np.pi*(48*t + 6*(1-np.exp(-28*t)))) * np.exp(-14*t)

CH = {"C":["G4","C4","E4","C5"],"G":["G4","D4","G4","B4"],"Am":["A4","C4","E4","A4"],"F":["A4","C4","F4","A4"],"Dm":["A4","D4","F4","A4"],
      "Em":["G4","B3","E4","B4"],"E":["G#4","B3","E4","B4"],"D":["A4","D4","F#4","A4"],"A":["A4","C#4","E4","A4"],"Bm":["F#4","B3","D4","B4"]}
ROOT = {"C":("C3","G2"),"G":("G2","D3"),"Am":("A2","E3"),"F":("F2","C3"),"Dm":("D3","A2"),"Em":("E2","B2"),"E":("E2","B2"),"D":("D3","A2"),"A":("A2","E3"),"Bm":("B2","F#3")}

def render(name, bpm, chords, melody, style):
    b = 60 / bpm; L = len(chords) * 4 * b
    mix = np.zeros((int(SR * (L + 2.5)), 2))
    def put(x, beat, g, pan=0):
        i = int(beat * b * SR); x = x[:len(mix) - i]
        mix[i:i+len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.2; mix[i:i+len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.2
    for bar, c in enumerate(chords):
        o = bar * 4; r, f5 = ROOT[c]
        if style == "sneaky":
            for k, n in enumerate([r, f5, r, f5]): put(bass(hz(n), b*.45), o + k, .34)
            for k in (.5, 1.5, 2.5, 3.5):
                for n in CH[c][1:3]: put(pluck(hz(n), .18, .3), o + k, .2, -.3)
            for k in range(4): put(shaker(), o + k + .5, .16, .4)
        else:
            for k, n in ((0, r), (2, f5), (3.5, r)): put(bass(hz(n), b * (1.4 if k < 3 else .45)), o + k, .36)
            strum = [(0,1,1),(1,.8,1),(1.5,.55,-1),(2.5,.6,-1),(3,.85,1),(3.5,.5,-1)]
            for k, v, way in strum:
                for j, n in enumerate(CH[c][::way]): put(pluck(hz(n), .75), o + k + j * .022, .15 * v, -.35)
            for k in np.arange(0, 4, .5): put(shaker(), o + k, .2 if k % 1 else .11, .45)
            for k in (1, 3): put(clap(), o + k, .16 if style == "move" else .07, .15)
            for k in ((0,1,2,3) if style == "move" else (0, 2)): put(kick(), o + k, .42 if style == "move" else .22)
    beat = 0
    for i, (n, d) in enumerate(melody):
        if n:
            second = beat >= len(chords) * 2
            put(marimba(hz(n), d*b), beat, .34, .2)
            if style == "sneaky": put(pluck(hz(n), .3, .6), beat, .2, .25)
            elif second: put(flute(hz(n), d*b*.95), beat, .085, .3)
            if d >= 1.5 and style != "sneaky": put(glock(hz(n[:-1] + str(int(n[-1]) + 1)), 1), beat, .06, .5)
        beat += d
    assert abs(beat - len(chords) * 4) < 1e-6, (name, beat, len(chords) * 4)
    ir_t = t_(.9); wet = np.zeros_like(mix)                     # small room reverb
    for c in (0, 1):
        ir = rng.normal(0, 1, len(ir_t)) * np.exp(-7 * ir_t); ir /= np.sqrt((ir**2).sum())
        m = len(mix) + len(ir); wet[:, c] = np.fft.irfft(np.fft.rfft(mix[:, c], m) * np.fft.rfft(ir, m), m)[:len(mix)]
    mix = mix + .16 * wet
    n = int(L * SR); tail = mix[n:]; mix = mix[:n].copy(); mix[:len(tail)] += tail     # ringing notes wrap round, so the loop is smooth
    mix = np.tanh(mix / np.abs(mix).max() * 1.5) * .72
    mix = np.concatenate([mix, mix[:SR // 2]])                  # a little extra, so the player can loop anywhere inside
    e = lameenc.Encoder(); e.set_bit_rate(96); e.set_in_sample_rate(SR); e.set_channels(2); e.set_quality(2); e.silence()
    data = bytes(e.encode((mix * 32767).astype(np.int16).tobytes()) + e.flush())
    (OUT / f"{name}.mp3").write_bytes(data)
    MUSIC[name] = {"len": round(L, 6), "data": base64.b64encode(data).decode()}
    print(name, f"{L:.1f}s", "rms %.3f" % np.sqrt((mix**2).mean()))

def mel(s): return [(None if x.split(":")[0] == "-" else x.split(":")[0], float(x.split(":")[1])) for x in s.split()]

A = "E5:.5 G5:.5 E5:.5 C5:.5 D5:1 E5:1  D5:.5 B4:.5 G4:1 -:1 G4:.5 A4:.5  C5:.5 C5:.5 E5:.5 D5:.5 C5:1 A4:1  A4:.5 C5:.5 F5:1 E5:.5 D5:.5 -:1 "
A2 = "E5:.5 G5:.5 E5:.5 C5:.5 D5:1 E5:1  D5:.5 B4:.5 G5:1 -:1 F5:.5 E5:.5  F5:1 E5:.5 D5:.5 C5:1 D5:1  C5:2 -:2 "
B = "A4:1 C5:.5 F5:.5 E5:1 C5:1  B4:1 D5:.5 G5:.5 F5:1 D5:1  G5:1 E5:.5 B4:.5 E5:2  A5:.5 G5:.5 E5:.5 C5:.5 E5:2 "
B2 = "A4:1 C5:.5 F5:.5 E5:1 C5:1  D5:.5 D5:.5 F5:1 E5:1 D5:1  G5:1.5 F5:.5 D5:1 B4:1  C5:2 -:2 "
pa = ["C","G","Am","F"]; pa2 = ["C","G","F","C"]
render("bgm_main", 108, pa + pa2 + ["F","G","Em","Am"] + ["F","Dm","G","C"], mel(A + A2 + B + B2), "happy")

M = "F#5:.5 F#5:.5 A5:1 F#5:.5 E5:.5 D5:1  E5:.5 E5:.5 C#5:1 -:.5 A4:.5 B4:.5 C#5:.5  D5:.5 D5:.5 F#5:1 E5:.5 D5:.5 B4:1  B4:.5 D5:.5 G5:.5 F#5:.5 E5:1 -:1 "
M2 = "F#5:.5 A5:.5 -:.5 A5:.5 F#5:1 D5:1  E5:.5 A5:.5 -:.5 A5:.5 E5:1 C#5:1  G5:.5 G5:.5 F#5:.5 E5:.5 D5:1 B4:1  E5:1 C#5:1 D5:2 "
render("bgm_move", 132, ["D","A","Bm","G"]*2 + ["D","A","G","D"] + ["D","A","Bm","G"] + ["D","A","G","D"], mel(M + M + M2 + M + M2), "move")

S = "A4:.5 -:.5 C5:.5 -:.5 E5:.5 D#5:.5 E5:1  D5:.5 -:.5 F5:.5 -:.5 D5:.5 C5:.5 A4:1  G#4:.5 -:.5 B4:.5 -:.5 D5:.5 C5:.5 B4:1  C5:.5 B4:.5 A4:1 -:2 "
S2 = "E5:.5 -:.5 E5:.5 F5:.5 E5:.5 D5:.5 C5:1  D5:.5 -:.5 D5:.5 E5:.5 D5:.5 C5:.5 B4:1  C5:.5 A4:.5 E5:1 D5:.5 B4:.5 G#4:1  A4:1 E4:.5 -:.5 A4:1 -:1 "
render("bgm_boss", 104, ["Am","Dm","E","Am"] + ["Am","E","E","Am"] + ["Am","Dm","E","Am"], mel(S + S2 + S), "sneaky")

# The same three files as text, because a page opened by double-click may not read MP3 bytes directly
(OUT.parent.parent / "js/music-data.js").write_text("/* Made by tools/make_music.py from assets/audio/bgm_*.mp3 */\nwindow.MUSIC = " + json.dumps(MUSIC) + ";\n", encoding="utf-8")
