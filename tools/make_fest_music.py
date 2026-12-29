"""Composes the six festival theme songs (original melodies, no samples, no third-party music):
Chinese New Year, Hari Raya, Deepavali, Gawai, Christmas and Merdeka.
  python make_fest_music.py      needs: pip install numpy lameenc
Writes assets/audio/fest_*.mp3 and js/music-fest.js (loaded only when a festival is picked)."""
from pathlib import Path
import base64, json
import numpy as np, lameenc
SR = 44100
OUT = Path(__file__).resolve().parent.parent / "assets/audio"
rng = np.random.default_rng(11)
N = {n: i for i, n in enumerate(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"])}
def hz(n): return 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def t_(d): return np.arange(int(SR * d)) / SR
def env(t, a, d): return np.minimum(1, t / a) * np.exp(-t / d)

# ---------- instruments ----------
def pluck(f, d, bright=.5, keep=.4975):           # Karplus-Strong string (guzheng, sape, sitar)
    n = int(SR * d); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p)
    buf = bright * buf + (1 - bright) * (buf + np.roll(buf, 1)) / 2
    out = np.empty(n)
    for i in range(0, n, p):
        m = min(p, n - i); out[i:i+m] = buf[:m]
        buf = keep * (buf + np.roll(buf, 1))
    return out * np.minimum(1, (n - np.arange(n)) / 900)
def marimba(f, d):
    t = t_(max(d, .6)); return (np.sin(2*np.pi*f*t)*np.exp(-5*t) + .35*np.sin(2*np.pi*3.93*f*t)*np.exp(-16*t)) * np.minimum(1, t*400)
def glock(f, d):
    t = t_(1.3); return (np.sin(2*np.pi*f*t)*np.exp(-3.2*t) + .3*np.sin(2*np.pi*2.76*f*t)*np.exp(-9*t) + .12*np.sin(2*np.pi*5.4*f*t)*np.exp(-14*t)) * np.minimum(1, t*600)
def flute(f, d):
    t = t_(d); v = 1 + .005*np.sin(2*np.pi*5.4*t)*np.minimum(1, t*3)
    ph = 2*np.pi*f*np.cumsum(v)/SR
    return (np.sin(ph) + .22*np.sin(2*ph) + .06*np.sin(3*ph) + .02*rng.normal(0, 1, len(t))) * np.minimum(1, t*22) * np.minimum(1, (d-t)*18)
def brass(f, d):
    t = t_(d); ph = 2*np.pi*f*t*(1 + .003*np.sin(2*np.pi*5*t))
    x = sum(np.sin(k*ph) * (1/k) * np.exp(-t*(.3*k)) for k in range(1, 8))
    return x * np.minimum(1, t*30) * np.minimum(1, (d-t)*14) * .6
def bass(f, d):
    t = t_(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(4*np.pi*f*t) + .12*np.sin(6*np.pi*f*t)) * np.exp(-2.2*t) * np.minimum(1, t*200) * np.minimum(1, (d-t)*60)
def drone(f, d):
    t = t_(d); return (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*1.5*t) + .25*np.sin(4*np.pi*f*t)) * np.minimum(1, t*2) * np.minimum(1, (d-t)*2)
def hp(x): return np.diff(x, prepend=0)
def noise(d): return rng.normal(0, 1, int(SR * d))
def kick(): t = t_(.22); return np.sin(2*np.pi*(48*t + 6*(1-np.exp(-28*t)))) * np.exp(-14*t)
def tom(f=90): t = t_(.5); return np.sin(2*np.pi*(f*t + 3*(1-np.exp(-20*t)))) * np.exp(-7*t)
def clap(): t = t_(.16); return hp(rng.normal(0, .6, len(t))) * (np.exp(-32*t) + .5*np.exp(-150*abs(t-.012)))
def shaker(): t = t_(.07); return hp(rng.normal(0, .5, len(t))) * np.exp(-55*t)
def snare(): t = t_(.2); return (hp(noise(.2)) * .6 + .5*np.sin(2*np.pi*190*t)) * np.exp(-22*t)
def cymbal(): t = t_(1.6); return hp(hp(noise(1.6))) * np.exp(-2.6*t) * .5
def bells():                                     # sleigh bells
    t = t_(.25); x = sum(np.sin(2*np.pi*f*t) for f in (5200, 6800, 8100)) / 3
    return (x * .6 + hp(noise(.25)) * .3) * np.exp(-18*t)
def gong(f=110, d=3.0):                          # agung / luo: a deep shimmer
    t = t_(d); x = np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*2.02*t)*np.exp(-1.2*t) + .3*np.sin(2*np.pi*f*2.93*t)*np.exp(-2*t)
    return x * (1 + .25*np.sin(2*np.pi*2.5*t)) * env(t, .006, .9)
def smallgong(f=520):
    t = t_(.8); return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2.4*t)) * env(t, .002, .22)
def woodblock(): t = t_(.08); return np.sin(2*np.pi*900*t) * np.exp(-60*t)
def tabla(f, hard=False):                        # pitched drum that bends down
    t = t_(.4); x = np.sin(2*np.pi*(f*t - f*.12*(1-np.exp(-12*t))/12)) * np.exp(-(9 if hard else 5)*t)
    return x + hp(noise(.4)) * .15 * np.exp(-60*t)
def kompang():                                   # Malay frame drum: a bright slap and a body
    t = t_(.18); return (hp(noise(.18)) * .5 * np.exp(-40*t) + np.sin(2*np.pi*210*t) * np.exp(-22*t))

CH = {"C":["G4","C4","E4","C5"],"G":["G4","D4","G4","B4"],"Am":["A4","C4","E4","A4"],"F":["A4","C4","F4","A4"],"Dm":["A4","D4","F4","A4"],
      "Em":["G4","B3","E4","B4"],"E":["G#4","B3","E4","B4"],"D":["A4","D4","F#4","A4"],"A#":["A#4","D4","F4","A#4"],"Gm":["G4","A#3","D4","G4"],
      "Cm":["G4","C4","D#4","C5"]}
ROOT = {"C":("C3","G2"),"G":("G2","D3"),"Am":("A2","E3"),"F":("F2","C3"),"Dm":("D3","A2"),"Em":("E2","B2"),"E":("E2","B2"),"D":("D3","A2"),
        "A#":("A#2","F3"),"Gm":("G2","D3"),"Cm":("C3","G2")}
MUSIC = {}
def mel(s):
    out = []
    for bar in s.split("|"):
        notes = [(None if x.split(":")[0] == "-" else x.split(":")[0], float(x.split(":")[1])) for x in bar.split()]
        assert abs(sum(d for _, d in notes) - 4) < 1e-6, bar
        out += notes
    return out

def render(name, bpm, chords, melody, kind):
    b = 60 / bpm; L = len(chords) * 4 * b
    mix = np.zeros((int(SR * (L + 3.5)), 2))
    def put(x, beat, g, pan=0):
        i = int(beat * b * SR); x = x[:len(mix) - i]
        mix[i:i+len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.2; mix[i:i+len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.2
    for bar, c in enumerate(chords):
        o = bar * 4; r, f5 = ROOT[c]; tones = CH[c]
        if kind == "cny":
            for k, n in ((0, r), (2, f5)): put(bass(hz(n), b * 1.6), o + k, .34)
            for k in range(8): put(pluck(hz(tones[[1, 2, 3, 2][k % 4]]), .5, .85), o + k * .5, .11, -.4)
            for k in (0, 2): put(tom(80), o + k, .42); put(tom(120), o + 3.5, .22)
            for k in range(8): put(woodblock(), o + k * .5, .07 if k % 2 else .11, .5)
            put(smallgong(560), o + 3, .14, .3)
            if bar % 2 == 0: put(cymbal(), o, .16, -.2)
        elif kind == "raya":
            for k, n in ((0, r), (1.5, f5), (2, r), (3, f5)): put(bass(hz(n), b * .9), o + k, .32)
            for k in (.5, 1.5, 2.5, 3.5):
                for j, n in enumerate(tones[1:]): put(pluck(hz(n), .4, .45), o + k + j * .015, .1, -.35)
            for k, g in ((0, .3), (1, .18), (1.5, .22), (2, .3), (3, .18), (3.5, .24), (3.75, .14)): put(kompang(), o + k, g, .25 * (1 if k % 1 else -1))
            for k in np.arange(0, 4, .5): put(shaker(), o + k, .12, .45)
            if bar % 4 == 0: put(gong(98, 2.5), o, .2)
        elif kind == "deepavali":
            if bar % 2 == 0: put(drone(hz("D3"), b * 8), o, .1); put(drone(hz("A2"), b * 8), o, .06, .3)
            put(bass(hz(r), b * 1.8), o, .3)
            pat = [(0, 95, 1, .34), (.5, 280, 0, .16), (1, 300, 0, .2), (1.5, 95, 1, .26), (2, 95, 1, .3), (2.5, 280, 0, .16), (3, 300, 0, .22), (3.25, 300, 0, .12), (3.5, 140, 1, .24)]
            for k, f, low, g in pat: put(tabla(f, not low), o + k, g, -.2 if low else .25)
            for k in np.arange(0, 4, .5): put(shaker(), o + k + .25, .08, .5)
        elif kind == "gawai":
            put(gong(hz(r[:-1] + "2"), 3.0), o, .28)
            put(bass(hz(r), b * 3.5), o, .2)
            for k in range(8): put(marimba(hz(tones[[1, 3, 2, 3][k % 4]][:-1] + "4"), .3), o + k * .5, .1 if k % 2 else .14, -.35)
            for k in (.5, 1.5, 2.5, 3.5): put(smallgong(hz(tones[2][:-1] + "5")), o + k, .1, .4)
            for k in (0, 1.5, 2, 3): put(tom(70), o + k, .2)
        elif kind == "xmas":
            for k, n in ((0, r), (1, f5), (2, r), (3, f5)): put(bass(hz(n), b * .9), o + k, .3)
            strum = [(0,1,1),(1,.7,1),(1.5,.5,-1),(2,.9,1),(3,.7,1),(3.5,.5,-1)]
            for k, v, way in strum:
                for j, n in enumerate(tones[::way]): put(pluck(hz(n), .6), o + k + j * .02, .12 * v, -.35)
            for k in np.arange(0, 4, .5): put(bells(), o + k, .2 if k % 1 == 0 else .13, .45)
            for k in (0, 2): put(kick(), o + k, .3)
            for k in (1, 3): put(clap(), o + k, .09, .15)
        elif kind == "merdeka":
            for k, n in ((0, r), (1, f5), (2, r), (3, f5)): put(bass(hz(n), b * .8), o + k, .34)
            for k in (.5, 1.5, 2.5, 3.5):
                for j, n in enumerate(tones[1:]): put(brass(hz(n), b * .4), o + k, .07, -.3)
            for k in (0, 2): put(kick(), o + k, .4)
            for k in (1, 3): put(snare(), o + k, .26, .2)
            for k in (3.5, 3.625, 3.75, 3.875): put(snare(), o + k, .1, .2)
            if bar % 4 == 0: put(cymbal(), o, .2, -.3)
    beat = 0; half = len(chords) * 2
    for n, d in melody:
        if n:
            f = hz(n); late = beat >= half
            if kind == "cny":
                put(pluck(f, max(.6, d * b), .9, .4985), beat, .3, .15)
                if late: put(flute(f * 2 if f < 600 else f, d * b * .95), beat, .07, .3)
            elif kind == "raya":
                put(flute(f, d * b * .95), beat, .14, .2); put(marimba(f, d * b), beat, .16, -.1)
            elif kind == "deepavali":
                put(pluck(f, max(.5, d * b), .95, .4988), beat, .26, .15)
                if late: put(flute(f, d * b * .95), beat, .1, .3)
            elif kind == "gawai":
                put(pluck(f, max(.8, d * b * 1.2), .7, .499), beat, .34, .2)
                if late: put(pluck(f * 2, .5, .9), beat + .02, .1, -.3)
            elif kind == "xmas":
                put(glock(f, d * b), beat, .22, .25); put(marimba(f, d * b), beat, .2, -.1)
                if late: put(flute(f, d * b * .95), beat, .06, .3)
            elif kind == "merdeka":
                put(brass(f, d * b * .92), beat, .24, .15)
                if late: put(flute(f * 2 if f < 700 else f, d * b * .9), beat, .06, .35)
        beat += d
    assert abs(beat - len(chords) * 4) < 1e-6, (name, beat, len(chords) * 4)
    ir_t = t_(1.0); wet = np.zeros_like(mix)
    for c in (0, 1):
        ir = rng.normal(0, 1, len(ir_t)) * np.exp(-6 * ir_t); ir /= np.sqrt((ir**2).sum())
        m = len(mix) + len(ir); wet[:, c] = np.fft.irfft(np.fft.rfft(mix[:, c], m) * np.fft.rfft(ir, m), m)[:len(mix)]
    mix = mix + .18 * wet
    n = int(L * SR); tail = mix[n:]; mix = mix[:n].copy(); mix[:len(tail)] += tail     # ringing notes wrap round, so the loop is smooth
    mix = np.tanh(mix / np.abs(mix).max() * 1.5) * .72
    mix = np.concatenate([mix, mix[:SR // 2]])
    e = lameenc.Encoder(); e.set_bit_rate(80); e.set_in_sample_rate(SR); e.set_channels(2); e.set_quality(2); e.silence()
    data = bytes(e.encode((mix * 32767).astype(np.int16).tobytes()) + e.flush())
    (OUT / f"{name}.mp3").write_bytes(data)
    MUSIC[name] = {"len": round(L, 6), "data": base64.b64encode(data).decode()}
    print(name, f"{L:.1f}s", f"{len(data)//1024} KB")

# Chinese New Year: bright pentatonic tune on a plucked zither, drums, woodblock and a little gong
A = "E5:.5 G5:.5 A5:1 G5:.5 E5:.5 D5:1 | C5:.5 D5:.5 E5:1 A4:1 -:1 | A4:.5 C5:.5 D5:.5 E5:.5 G5:1 E5:1 | D5:1.5 E5:.5 D5:1 -:1"
A2 = "E5:.5 G5:.5 A5:1 C6:.5 A5:.5 G5:1 | E5:.5 G5:.5 A5:.5 G5:.5 E5:1 D5:1 | D5:.5 E5:.5 G5:.5 E5:.5 D5:.5 C5:.5 A4:1 | C5:2 -:2"
B = "A5:1 G5:.5 A5:.5 C6:1 A5:1 | G5:1 E5:.5 G5:.5 A5:2 | D5:.5 E5:.5 G5:.5 A5:.5 G5:1 E5:1 | D5:1 E5:.5 D5:.5 G4:2"
render("fest_cny", 118, ["C","Am","F","G", "C","Am","G","C", "F","C","Dm","G", "C","Am","G","C"], mel(" | ".join([A, A2, B, A2])), "cny")

# Hari Raya: a joget-style tune on flute and marimba over kompang drums
A = "E5:1 D5:.5 C5:.5 B4:.5 C5:.5 A4:1 | D5:.5 E5:.5 F5:1 E5:.5 D5:.5 F5:1 | E5:.5 F5:.5 G#5:1 F5:.5 E5:.5 D5:1 | C5:.5 B4:.5 A4:2 -:1"
A2 = "A4:.5 C5:.5 E5:1 A5:1 G5:1 | F5:.5 E5:.5 D5:1 F5:.5 E5:.5 D5:1 | B4:.5 D5:.5 G5:1 F5:.5 E5:.5 D5:1 | E5:2 C5:1 -:1"
B = "A5:1 G5:.5 F5:.5 E5:1 C5:1 | D5:.5 E5:.5 F5:.5 A5:.5 G5:1 F5:1 | E5:.5 G#5:.5 B5:1 A5:.5 G#5:.5 E5:1 | A5:2 -:2"
render("fest_raya", 100, ["Am","Dm","E","Am", "Am","Dm","G","C", "F","Dm","E","Am", "Am","Dm","E","Am"], mel(" | ".join([A, A2, B, A])), "raya")

# Deepavali: a sitar-like pluck and a bansuri flute over a drone and tabla
A = "D5:.5 D#5:.5 F#5:1 G5:.5 F#5:.5 D#5:.5 D5:.5 | A4:1 A#4:.5 A4:.5 F#4:1 -:1 | G4:.5 A#4:.5 D5:1 C5:.5 A#4:.5 A4:1 | D#5:.5 D5:.5 C5:.5 A#4:.5 A4:2"
A2 = "D5:.5 F#5:.5 A5:1 G5:.5 F#5:.5 D#5:1 | C5:.5 D#5:.5 G5:1 F#5:.5 D#5:.5 D5:1 | F#5:.5 G5:.5 A5:.5 A#5:.5 A5:.5 G5:.5 F#5:1 | D5:2 -:2"
B = "A#5:1 A5:.5 G5:.5 F#5:1 G5:1 | D5:.5 G5:.5 A#5:1 A5:.5 G5:.5 F#5:1 | A5:1.5 G5:.5 F#5:.5 D#5:.5 D5:1 | D#5:.5 F#5:.5 D5:3"
render("fest_deepavali", 104, ["D","D","Gm","D", "D","Cm","D","D", "Gm","Gm","D","D", "D","Cm","D","D"], mel(" | ".join([A, A2, B, A2])), "deepavali")

# Gawai: a sape-like lute over gongs and bamboo, like a longhouse celebration
A = "A4:.5 C5:.5 E5:.5 C5:.5 D5:.5 C5:.5 A4:1 | A4:.5 C5:.5 E5:.5 G5:.5 E5:1 D5:1 | G4:.5 A4:.5 C5:.5 D5:.5 E5:1 D5:1 | C5:.5 A4:.5 G4:.5 A4:.5 A4:2"
A2 = "E5:.5 G5:.5 A5:1 G5:.5 E5:.5 D5:1 | D5:.5 E5:.5 G5:1 E5:.5 D5:.5 C5:1 | E5:.5 D5:.5 C5:.5 A4:.5 G4:1 E4:1 | A4:3 -:1"
B = "C5:.5 E5:.5 G5:.5 E5:.5 A5:1 G5:1 | D5:.5 G5:.5 E5:.5 D5:.5 C5:1 A4:1 | A4:.5 C5:.5 D5:.5 E5:.5 G5:.5 E5:.5 D5:1 | C5:.5 D5:.5 A4:3"
render("fest_gawai", 92, ["Am","Am","G","Am", "Am","G","Em","Am", "C","G","Am","Am", "Am","Am","G","Am"], mel(" | ".join([A, A2, B, A])), "gawai")

# Christmas: bells, glockenspiel and a happy strum
A = "C5:.5 A4:.5 C5:.5 F5:.5 E5:1 C5:1 | D5:.5 F5:.5 A5:1 G5:.5 F5:.5 D5:1 | D5:.5 F5:.5 A#5:1 A5:.5 G5:.5 F5:1 | E5:1 G5:1 C5:2"
A2 = "F5:.5 G5:.5 A5:1 C6:.5 A5:.5 F5:1 | A5:.5 G5:.5 F5:1 D5:1 F5:1 | G5:.5 A5:.5 A#5:1 A5:.5 G5:.5 E5:1 | G5:2 -:2"
B = "D6:1 C6:.5 A#5:.5 A5:1 F5:1 | G5:1 A5:.5 G5:.5 E5:1 C5:1 | C6:1 A5:.5 E5:.5 A5:1 C6:1 | D6:1.5 C6:.5 A5:2"
E = "A#5:.5 A5:.5 G5:.5 F5:.5 G5:1 D5:1 | E5:.5 F5:.5 G5:.5 A5:.5 A#5:1 E5:1 | F5:2 A5:1 C6:1 | F5:2 -:2"
render("fest_xmas", 124, ["F","Dm","A#","C", "F","Dm","Gm","C", "A#","C","Am","Dm", "Gm","C","F","F"], mel(" | ".join([A, A2, B, E])), "xmas")

# Merdeka: a proud little march with brass, snare drum and fife
A = "G4:.75 G4:.25 C5:1 E5:1 G5:1 | D5:1 G5:1 F5:.5 E5:.5 D5:1 | E5:.75 E5:.25 G5:1 C6:1 G5:1 | A5:1 F5:1 C5:2"
A2 = "G5:.75 G5:.25 E5:1 C5:1 E5:1 | D5:1 B4:1 G4:1 B4:1 | C5:1 E5:.5 G5:.5 C6:1 B5:1 | D6:2 -:1 G5:1"
B = "A5:1.5 G5:.5 F5:1 A5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:1 E5:.5 F5:.5 G5:1 B5:1 | C6:2 G5:2"
E = "A5:1 C6:1 A5:1 F5:1 | G5:1 E5:1 C5:1 E5:1 | D5:.5 E5:.5 F5:.5 D5:.5 G5:1 B4:1 | C5:2 -:2"
render("fest_merdeka", 116, ["C","G","C","F", "C","G","C","G", "F","C","G","C", "F","C","G","C"], mel(" | ".join([A, A2, B, E])), "merdeka")

(OUT.parent.parent / "js/music-fest.js").write_text(
    "/* Made by tools/make_fest_music.py: the six festival songs, loaded only when a festival is picked */\n"
    "window.MUSIC = Object.assign(window.MUSIC || {}, " + json.dumps(MUSIC) + ");\n", encoding="utf-8")
