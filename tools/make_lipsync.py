"""Measures how loud each voice recording is, 15 times a second, and writes js/lipsync.js.
The game uses it to open and close the speaker's mouth. Run again after changing any recording.
  python make_lipsync.py     needs: pip install numpy soundfile"""
import json
from pathlib import Path
import numpy as np, soundfile as sf
ROOT = Path(__file__).resolve().parent.parent
FPS = 15
out = {}
for p in sorted((ROOT / "assets/audio/voice").glob("*.mp3")):
    a, sr = sf.read(p); a = a if a.ndim == 1 else a.mean(1)
    n = sr // FPS
    rms = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a), n)])
    out[p.stem] = "".join(str(int(round(v))) for v in np.clip(rms / (np.percentile(rms, 92) + 1e-9), 0, 1) ** .8 * 9)
(ROOT / "js/lipsync.js").write_text("/* Made by tools/make_lipsync.py: loudness (0-9) of every recording */\nwindow.LIPS_FPS = %d;\nwindow.LIPS = %s;\n" % (FPS, json.dumps(out, indent=0)), encoding="utf-8")
print(len(out), "recordings")
