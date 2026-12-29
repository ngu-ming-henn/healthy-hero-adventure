"""Generates every narration line as MP3 with the open-source Kokoro-82M voice model (Apache 2.0).

  python make_voices.py <model.onnx> <voices.bin> [line_id ...]

Needs: pip install kokoro-onnx lameenc   and Node.js (to read js/content.js)
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np, lameenc
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets/audio/voice"; OUT.mkdir(parents=True, exist_ok=True)
js = ("global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));"
      "console.log(JSON.stringify(Object.entries(window.LINES).map(([k,t])=>[k,t,window.speakerOf(k)])))")
lines = json.loads(subprocess.check_output(["node", "-e", js, str(ROOT / "js/content.js")], encoding="utf-8"))

# voice, speaking speed, pitch factor (pitch is changed by resampling, speed compensates), room echo
# A voice can be a mix of two voices ("a:.7+b:.3"): every island kid gets a voice of their own.
CAST = {"narrator": ("af_heart", .78, 1.0, 0), "sihat": ("af_bella", .80, 1.13, 0),
        "blob": ("am_fenrir", .78, .86, 0), "buddy": ("am_puck", .78, 1.16, 0),
        # the island kids on the map: six different voices (girls and boys, two accents), each with its own pitch and pace
        "npc0": ("bf_emma:.8+bf_lily:.2", .78, 1.12, .06),       # Mei: bright and bubbly
        "npc1": ("am_michael:.7+am_puck:.3", .9, 1.3, .06),     # Ravi: fast and full of energy
        "npc2": ("af_kore:.55+af_nicole:.45", 1.0, 1.2, .06),    # Nurul: soft and kind
        "npc3": ("bm_fable:.6+bm_george:.4", .85, 1.22, .06),     # Arif: sporty, a bit cheeky
        "npc4": ("af_sarah:.7+af_aoede:.3", .86, 1.1, .06),      # Dayang: adventurous
        "npc5": ("bf_isabella:.6+af_nova:.4", .89, 1.17, .06)}   # Kavitha: giggly and warm
# feelings change the speed: excited lines are quicker, sleepy or sad ones slower
FEEL = {"npc0_b": 1.1, "npc1_a": 1.12, "npc1_c": .9, "npc2_b": 1.06, "npc2_c": .88, "npc3_a": 1.14, "npc3_c": .82,
        "npc4_b": 1.1, "npc4_c": .9, "npc5_b": 1.1}
# Malay words need their own pronunciation (IPA)
MALAY = {"Sihat's": "sˈihɑts", "Teh tarik": "tˈeh tˈɑɹik", "teh tarik": "tˈeh tˈɑɹik", "Kampung Ceria": "kˈɑmpʊŋ ʧəɹˈiə", "Suku-Suku Separuh": "sˈuku sˈuku səpˈɑɹuh", "Sihat": "sˈihɑt"}
SR = 24000
k = Kokoro(sys.argv[1], sys.argv[2])

def style(spec):
    """'af_x' or a mix like 'bf_emma:.7+af_kore:.3'"""
    if "+" not in spec and ":" not in spec: return spec
    parts = [p.split(":") for p in spec.split("+")]
    return sum(float(w) * k.get_voice_style(n) for n, w in parts).astype(np.float32)

def resample(a, f):
    """Band-limited change of pitch (and speed) by f, done in the frequency domain: no harsh, robotic aliasing."""
    n = len(a); m = int(round(n / f)); X = np.fft.rfft(a)
    Y = np.zeros(m // 2 + 1, dtype=complex); c = min(len(X), len(Y)); Y[:c] = X[:c]
    return np.fft.irfft(Y, m) * (m / n)

def room(a, mix):
    """A tiny bit of room sound (like a real recording), not a dry computer voice."""
    if not mix: return a
    rng = np.random.default_rng(7); L = int(SR * .22)
    ir = rng.standard_normal(L) * np.exp(-np.linspace(0, 9, L)); ir[:int(SR * .012)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    wet = np.fft.irfft(np.fft.rfft(a, len(a) + L) * np.fft.rfft(ir, len(a) + L))[:len(a)]
    return a + wet * mix

def phonemes(text, lang="en-us"):
    parts = re.split("(" + "|".join(map(re.escape, MALAY)) + ")", text)
    out = ""
    for p in parts:
        if p in MALAY: out += MALAY[p]
        elif not re.search(r"\w", p): out += p
        else:
            lead = " " if p[0] == " " else ""; tail = " " if p[-1] == " " else ""
            out += lead + k.tokenizer.phonemize(p.strip(), lang).strip() + tail
    return out

for id_, text, who in lines:
    if len(sys.argv) > 3 and id_ not in sys.argv[3:]: continue
    voice, speed, pitch, echo = CAST[who]
    speed *= FEEL.get(id_, 1)
    lang = "en-gb" if voice.split(":")[0][:1] == "b" else "en-us"         # British voices speak British English
    a, sr = k.create(phonemes(text, lang), voice=style(voice), speed=speed / pitch, is_phonemes=True)
    assert sr == SR
    if pitch != 1: a = resample(a.astype(np.float64), pitch)
    a = room(a, echo)
    loud = np.where(np.abs(a) > .012)[0]                       # trim silence
    a = a[max(0, loud[0] - 1200): loud[-1] + 3600].astype(np.float64)
    f = 240; a[:f] *= np.linspace(0, 1, f); a[-1200:] *= np.linspace(1, 0, 1200)
    active = a[np.abs(a) > .02]
    a *= .13 / np.sqrt(np.mean(active ** 2))                    # same loudness for every line
    a = np.tanh(a * 1.05) if np.abs(a).max() > .9 else a        # soft limit
    a = np.concatenate([np.zeros(1440), a, np.zeros(3600)])
    e = lameenc.Encoder(); e.set_bit_rate(64); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2); e.silence()
    data = e.encode((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()) + e.flush()
    (OUT / f"{id_}.mp3").write_bytes(data)
    print(f"{id_:20s}{who:9s}{len(a)/SR:5.1f}s peak {np.abs(a).max():.2f}  {len(text.split())/(len(a)/SR)*60:.0f} wpm", flush=True)
