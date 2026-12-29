"""Composes three extra background songs the player can pick in Settings (original melodies, no samples):
Ocean Breeze (calm marimba by the sea), Kampung Morning (a sape-like lute and bamboo) and Rainforest Walk
(a flute with birds). Uses the same home-made instruments as make_fest_music.py.
  python make_extra_music.py      needs: pip install numpy lameenc
Writes assets/audio/bgm_ocean.mp3, bgm_kampung.mp3, bgm_forest.mp3 and js/music-extra.js
(loaded only when one of these songs is picked)."""
from pathlib import Path
import base64, json
import numpy as np, lameenc
SR = 44100
OUT = Path(__file__).resolve().parent.parent / "assets/audio"
rng = np.random.default_rng(23)
N = {n: i for i, n in enumerate(["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"])}
def hz(n): return 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def t_(d): return np.arange(int(SR * d)) / SR
def env(t, a, d): return np.minimum(1, t / a) * np.exp(-t / d)
def hp(x): return np.diff(x, prepend=0)
def noise(d): return rng.normal(0, 1, int(SR * d))

# ---------- instruments ----------
def pluck(f, d, bright=.5, keep=.4975):           # Karplus-Strong string (sape, guitar)
    n = int(SR * d); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p)
    buf = bright * buf + (1 - bright) * (buf + np.roll(buf, 1)) / 2
    out = np.empty(n)
    for i in range(0, n, p):
        m = min(p, n - i); out[i:i+m] = buf[:m]
        buf = keep * (buf + np.roll(buf, 1))
    return out * np.minimum(1, (n - np.arange(n)) / 900)
def marimba(f, d):
    t = t_(max(d, .6)); return (np.sin(2*np.pi*f*t)*np.exp(-5*t) + .35*np.sin(2*np.pi*3.93*f*t)*np.exp(-16*t)) * np.minimum(1, t*400)
def kalimba(f, d):
    t = t_(max(d, .9)); return (np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*5.95*f*t)*np.exp(-12*t)) * np.exp(-3.2*t) * np.minimum(1, t*500)
def glock(f, d):
    t = t_(1.3); return (np.sin(2*np.pi*f*t)*np.exp(-3.2*t) + .3*np.sin(2*np.pi*2.76*f*t)*np.exp(-9*t)) * np.minimum(1, t*600)
def flute(f, d):
    t = t_(d); v = 1 + .006*np.sin(2*np.pi*5.2*t)*np.minimum(1, t*3)
    ph = 2*np.pi*f*np.cumsum(v)/SR
    return (np.sin(ph) + .22*np.sin(2*ph) + .06*np.sin(3*ph) + .02*rng.normal(0, 1, len(t))) * np.minimum(1, t*18) * np.minimum(1, (d-t)*14)
def pad(f, d):                                    # soft warm chord pad
    t = t_(d); x = sum(np.sin(2*np.pi*f*k*t*(1 + .002*j)) / k for k in (1, 2, 3) for j in (-1, 1))
    return x * np.minimum(1, t*1.2) * np.minimum(1, (d-t)*1.5) * .25
def bass(f, d):
    t = t_(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(4*np.pi*f*t)) * np.exp(-2*t) * np.minimum(1, t*200) * np.minimum(1, (d-t)*60)
def shaker(): t = t_(.07); return hp(rng.normal(0, .5, len(t))) * np.exp(-55*t)
def kick(): t = t_(.22); return np.sin(2*np.pi*(48*t + 6*(1-np.exp(-28*t)))) * np.exp(-14*t)
def tom(f=90): t = t_(.5); return np.sin(2*np.pi*(f*t + 3*(1-np.exp(-20*t)))) * np.exp(-7*t)
def bamboo(f=700): t = t_(.12); return (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*2.7*t)) * np.exp(-45*t)
def gong(f=110, d=3.0):
    t = t_(d); x = np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*2.02*t)*np.exp(-1.2*t) + .3*np.sin(2*np.pi*f*2.93*t)*np.exp(-2*t)
    return x * (1 + .25*np.sin(2*np.pi*2.5*t)) * env(t, .006, .9)
def wave(d):                                      # one sea wave: noise that swells and washes out
    t = t_(d); x = noise(d); x = np.convolve(x, np.ones(40) / 40, mode="same")
    return x * np.sin(np.pi * t / d) ** 2 * .9
def bird(f0=2600):                                 # a little two-note chirp
    out = []
    for k in range(rng.integers(2, 4)):
        t = t_(.09); f = f0 * (1 + .25 * k % 2) + 900 * np.sin(np.pi * t / .09)
        out.append(np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi * t / .09) ** 2); out.append(np.zeros(int(SR * .04)))
    return np.concatenate(out)

CH = {"C":["G4","C4","E4","C5"],"G":["G4","D4","G4","B4"],"Am":["A4","C4","E4","A4"],"F":["A4","C4","F4","A4"],"Dm":["A4","D4","F4","A4"],
      "Em":["G4","B3","E4","B4"],"D":["A4","D4","F#4","A4"],"A#":["A#4","D4","F4","A#4"],"Gm":["G4","A#3","D4","G4"],"Bm":["F#4","B3","D4","B4"],"A":["A4","C#4","E4","A4"]}
ROOT = {"C":("C3","G2"),"G":("G2","D3"),"Am":("A2","E3"),"F":("F2","C3"),"Dm":("D3","A2"),"Em":("E2","B2"),"D":("D3","A2"),
        "A#":("A#2","F3"),"Gm":("G2","D3"),"Bm":("B2","F#3"),"A":("A2","E3")}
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
        if kind == "ocean":
            put(pad(hz(tones[1]), b * 4.2), o, .1, -.3); put(pad(hz(tones[2]), b * 4.2), o, .08, .3)
            for k, n in ((0, r), (2.5, f5)): put(bass(hz(n), b * 2), o + k, .26)
            arp = [1, 2, 3, 2, 1, 2, 3, 0]
            for k in range(8): put(marimba(hz(tones[arp[k]]), .5), o + k * .5, .085 if k % 2 else .11, -.45 + (k % 4) * .3)
            for k in np.arange(0, 4, .5): put(shaker(), o + k + .25, .05, .5)
            if bar % 2 == 0: put(wave(b * 7), o + .3, .06, -.6 if bar % 4 else .6)
        elif kind == "kampung":
            for k, n in ((0, r), (1.5, f5), (2, r)): put(bass(hz(n), b * 1.2), o + k, .24)
            for k in (.5, 1.5, 2.5, 3.5):
                for j, n in enumerate(tones[1:]): put(pluck(hz(n), .45, .4), o + k + j * .012, .07, -.35)
            for k, f in ((0, 620), (.75, 820), (1.5, 620), (2, 700), (2.75, 820), (3.5, 700)): put(bamboo(f), o + k, .13, .4)
            for k in (0, 2): put(tom(75), o + k, .18)
            if bar % 4 == 0: put(gong(hz(r[:-1] + "2"), 3.0), o, .16)
        elif kind == "forest":
            for k, n in ((0, r), (1, f5), (2, r), (3, f5)): put(pluck(hz(n), b * .9, .3, .499), o + k, .22)
            for k in range(8): put(kalimba(hz(tones[[1, 2, 3, 2][k % 4]]), .5), o + k * .5, .07, .35)
            for k in (0, 2.5): put(kick(), o + k, .2)
            for k in (1, 3): put(tom(150), o + k, .12, .2)
            for k in np.arange(0, 4, .5): put(shaker(), o + k, .07 if k % 1 else .1, -.5)
            if bar % 2 == 1: put(bird(2400 + rng.integers(0, 1200)), o + rng.uniform(0, 3), .05, rng.uniform(-.8, .8))
    beat = 0; half = len(chords) * 2
    for n, d in melody:
        if n:
            f = hz(n); late = beat >= half
            if kind == "ocean":
                put(kalimba(f, d * b), beat, .2, .1)
                if late: put(glock(f * 2 if f < 700 else f, d * b), beat, .05, -.3)
            elif kind == "kampung":
                put(pluck(f, max(.7, d * b * 1.2), .75, .499), beat, .3, .15)
                if late: put(flute(f, d * b * .95), beat, .07, -.3)
            elif kind == "forest":
                put(flute(f, d * b * .95), beat, .16, .15)
                if late: put(marimba(f, d * b), beat, .1, -.2)
        beat += d
    assert abs(beat - len(chords) * 4) < 1e-6, (name, beat, len(chords) * 4)
    ir_t = t_(1.2); wet = np.zeros_like(mix)
    for c in (0, 1):
        ir = rng.normal(0, 1, len(ir_t)) * np.exp(-5 * ir_t); ir /= np.sqrt((ir**2).sum())
        m = len(mix) + len(ir); wet[:, c] = np.fft.irfft(np.fft.rfft(mix[:, c], m) * np.fft.rfft(ir, m), m)[:len(mix)]
    mix = mix + .22 * wet
    n = int(L * SR); tail = mix[n:]; mix = mix[:n].copy(); mix[:len(tail)] += tail     # ringing notes wrap round, so the loop is smooth
    mix = np.tanh(mix / np.abs(mix).max() * 1.4) * .7
    mix = np.concatenate([mix, mix[:SR // 2]])
    e = lameenc.Encoder(); e.set_bit_rate(80); e.set_in_sample_rate(SR); e.set_channels(2); e.set_quality(2); e.silence()
    data = bytes(e.encode((mix * 32767).astype(np.int16).tobytes()) + e.flush())
    (OUT / f"{name}.mp3").write_bytes(data)
    MUSIC[name] = {"len": round(L, 6), "data": base64.b64encode(data).decode()}
    print(name, f"{L:.1f}s", f"{len(data)//1024} KB")

# Ocean Breeze: a calm kalimba tune over marimba ripples, a warm pad and waves on the shore
A = "C5:1 A4:.5 C5:.5 F5:1 E5:1 | D5:1.5 F5:.5 A5:1 G5:1 | F5:1 D5:.5 F5:.5 A#5:1 A5:1 | G5:2 E5:1 C5:1"
A2 = "C5:1 F5:.5 G5:.5 A5:1 C6:1 | A5:1 G5:.5 F5:.5 D5:2 | D5:.5 F5:.5 A#5:1 A5:.5 G5:.5 F5:1 | E5:1 G5:1 F5:2"
B = "A5:1.5 G5:.5 F5:1 A5:1 | G5:1 F5:.5 D5:.5 C5:2 | A#4:1 D5:.5 F5:.5 G5:1 F5:1 | E5:1 D5:.5 E5:.5 C5:2"
render("bgm_ocean", 84, ["F","Dm","A#","C", "F","Dm","Gm","C", "F","C","A#","C", "F","Dm","Gm","F"], mel(" | ".join([A, A2, B, A2])), "ocean")

# Kampung Morning: a sape-like lute tune, bamboo clappers and a soft gong, like waking up in the village
A = "E5:.5 G5:.5 A5:1 G5:.5 E5:.5 D5:1 | E5:.5 D5:.5 C5:1 A4:2 | C5:.5 D5:.5 E5:.5 G5:.5 A5:1 G5:1 | E5:.5 G5:.5 D5:3"
A2 = "E5:.5 G5:.5 A5:1 C6:.5 A5:.5 G5:1 | A5:.5 G5:.5 E5:1 D5:1 C5:1 | D5:.5 E5:.5 G5:.5 E5:.5 D5:.5 C5:.5 A4:1 | C5:3 -:1"
B = "G5:1 A5:.5 G5:.5 E5:1 D5:1 | C5:.5 D5:.5 E5:1 G5:2 | A5:.5 G5:.5 E5:.5 D5:.5 C5:1 D5:1 | E5:2 D5:1 -:1"
render("bgm_kampung", 96, ["C","Am","F","G", "C","Am","G","C", "F","C","Am","G", "C","Am","G","C"], mel(" | ".join([A, A2, B, A2])), "kampung")

# Rainforest Walk: a bouncy flute tune with kalimba, soft drums and birds in the trees
A = "D5:.5 E5:.5 F#5:1 A5:.5 F#5:.5 E5:1 | D5:.5 B4:.5 D5:1 E5:2 | G5:.5 F#5:.5 E5:1 D5:.5 E5:.5 F#5:1 | E5:2 A4:2"
A2 = "D5:.5 E5:.5 F#5:1 A5:.5 B5:.5 A5:1 | F#5:.5 E5:.5 D5:1 B4:2 | G4:.5 B4:.5 D5:1 E5:.5 F#5:.5 G5:1 | F#5:2 D5:2"
B = "B5:1 A5:.5 F#5:.5 A5:1 D5:1 | E5:.5 F#5:.5 G5:1 F#5:.5 E5:.5 D5:1 | B4:.5 D5:.5 F#5:1 E5:.5 D5:.5 B4:1 | A4:1 D5:1 E5:2"
render("bgm_forest", 100, ["D","Bm","G","A", "D","Bm","G","D", "G","D","Em","A", "D","Bm","Em","D"], mel(" | ".join([A, A2, B, A2])), "forest")

(OUT.parent.parent / "js/music-extra.js").write_text(
    "/* Made by tools/make_extra_music.py: three extra background songs, loaded only when one is picked in Settings */\n"
    "window.MUSIC = Object.assign(window.MUSIC || {}, " + json.dumps(MUSIC) + ");\n", encoding="utf-8")
