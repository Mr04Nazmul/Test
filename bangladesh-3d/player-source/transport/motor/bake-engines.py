# Engine loops out of real recordings. python bake-engines.py <folder with the clips> [out folder]
#
# The clips are engines running at one speed. Playing one faster for more revs
# also squeezes the ring of its exhaust, and it buzzes like a toy. A real engine
# fires more often through the same pipe. So single firings are cut out of the
# recording and set down again at the pace of the revs wanted.
# Sources and licences: SOUNDS.md
import sys, json, subprocess, tempfile, os, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, resample
src, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '../../../sound'
here = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(4); SR = 44100
def read(n):
    r, x = wavfile.read(f'{src}/{n}.wav'); x = x.astype(float) / 32768; assert r == SR; return x.mean(1) if x.ndim > 1 else x
def band(x, a, b): return sosfiltfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), x)
def firings(x, lo, hi, t0=0, t1=99):
    """Where each firing begins: the period from the envelope, then its onsets one after another."""
    x = x[int(t0 * SR):int(t1 * SR)]; e = np.abs(band(x, 60, 3000)); e = sosfiltfilt(butter(2, min(400, hi * 6), 'low', fs=SR, output='sos'), e)
    c = e - e.mean(); a = np.correlate(c[:SR * 2], c[:SR * 2], 'full')[SR * 2 - 1 if len(c) >= SR * 2 else len(c) - 1:]
    i0, i1 = int(SR / hi), int(SR / lo); T = i0 + np.argmax(a[i0:i1]); p = [int(np.argmax(e[:T]))]
    while p[-1] + 1.4 * T < len(e): q = p[-1] + int(.68 * T); p.append(q + int(np.argmax(e[q:q + int(.64 * T)])))
    # Set to one another by their shape, so that they add up to a note.
    q = band(x, 50, 900); W = int(T * .7); m = int(T * .16); p = np.array([i for i in p if m < i < len(x) - W - m]); ref = q[p[len(p) // 2]:p[len(p) // 2] + W].copy()
    for _ in range(4):
        p = np.array([i - m + int(np.argmax(np.correlate(q[i - m:i + W + m], ref, 'valid'))) for i in p if m < i < len(x) - W - m]); ref = np.mean([q[i:i + W] / (np.std(q[i:i + W]) + 1e-9) for i in p], 0)
    return x, p, T
def loop(x, p, T, rate, pitch, length=1.7, rough=.02):
    """`rate` firings a second, for ever."""
    n = max(8, round(length * rate)); N = round(n / rate * SR); y = np.zeros(N); P = N / n; last = -1
    pre = int(min(.16 * T, .004 * SR)); keep = int(min(T * 1.05, max(P * 1.9, .021 * SR)))
    use = [i for i in p if i > pre + 8 and i + T * 1.1 < len(x)]; lv = np.array([np.sqrt((x[i:i + T] ** 2).mean()) for i in use]); mid = np.median(lv)
    use = [i for i, l in zip(use, lv) if .55 * mid < l < 1.7 * mid]
    even = np.mean([x[i - pre:i - pre + keep] for i in use], 0); even *= .8 * np.sqrt((np.array([x[i - pre:i - pre + keep] for i in use]) ** 2).mean() / ((even ** 2).mean() + 1e-12)); share = min(.72, .25 + .16 * T / P)
    for k in range(n):
        i = last
        while i == last: i = int(rng.integers(len(use)))
        last = i; g = x[use[i] - pre:use[i] - pre + keep].copy(); g *= mid / (np.sqrt((x[use[i]:use[i] + T] ** 2).mean()) + 1e-9)
        g = (1 - share) * g + share * even
        w = np.ones(keep); w[:pre] = np.sin(np.linspace(0, np.pi / 2, pre)) ** 2; f = int(keep * .55); w[-f:] = np.cos(np.linspace(0, np.pi / 2, f)) ** 2
        g = resample(g * w, int(keep / pitch)); at = int(k * P + rng.normal(0, rough * P * min(1, P / T + .12))) % N
        y[(at + np.arange(len(g))) % N] += g * (1 + rng.normal(0, .05))
    return y
def finish(name, y, level, drive=1, low=None, loops=None):
    N = len(y); m = 6; z = np.tile(y, m); z = sosfiltfilt(butter(2, 32, 'high', fs=SR, output='sos'), z)
    if low: z = sosfiltfilt(butter(1, low, 'low', fs=SR, output='sos'), z)
    z /= np.sqrt((z ** 2).mean()); z = np.tanh(z * .42 * drive) / drive; z *= level / np.sqrt((z ** 2).mean())
    a = int(.075 * SR); cut = z[2 * N - a:3 * N + int(.16 * SR)]
    write(name, cut); loops[name] = round(N / SR, 5)
def write(name, y):
    y = np.clip(y, -.98, .98)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, SR, (y * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '80k', f'{out}/{name}.mp3'], check=True)
path = os.path.join(here, '../../player/loops.json'); loops = json.load(open(path))
# A single cylinder fires every second turn: revs / 120. Four cylinders: revs / 30.
bike = firings(read('3-119455-A-44'), 14, 25); moped = firings(read('2-78651-A-44'), 7, 14)
idle = firings(read('5-243773-A-44'), 11, 16); pull = firings(read('5-243773-B-44'), 20, 27)
print('firing', [round(SR / a[2], 1) for a in (bike, moped, idle, pull)])
for i, rpm in enumerate((1400, 2500, 4200, 6500, 9500)):
    finish(f'bike{i}', loop(*bike, rpm / 120, .96 + .05 * i), .13, 1 + .12 * i, None, loops)
    finish(f'sport{i}', loop(*bike, rpm / 120, 1.16 + .09 * i), .13, 1 + .2 * i, None, loops)
for i, rpm in enumerate((1250, 2100, 3400, 5000)): finish(f'cng{i}', loop(*moped, rpm / 120, .9 + .05 * i), .13, 1.1, 6500, loops)
for i, rpm in enumerate((800, 1300, 2100, 3300)): finish(f'diesel{i}', loop(*(idle if i == 0 else pull), rpm / 60, 1 + .07 * i, rough=.008), .13, 1, 5200 + 900 * i, loops)
def horn(name, clip, a, b, level=.2):
    # The steady middle of a horn, held for as long as the button is.
    x = read(clip); s, e = int(a * SR), int(b * SR); f = int(.06 * SR); y = x[s:e].copy(); y[-f:] = y[-f:] * np.cos(np.linspace(0, np.pi / 2, f)) ** 2 + x[s - f:s] * np.sin(np.linspace(0, np.pi / 2, f)) ** 2
    finish(name, y, level, 1, None, loops)
horn('horn-bike', '3-243726-A-43', .35, 1.45, .13); horn('horn-car', '2-125520-A-43', 1.3, 2.3, .15); 
x = read('4-195451-A-44'); y = x[:int(1.5 * SR)] * np.r_[np.ones(int(1.1 * SR)), np.linspace(1, 0, int(1.5 * SR) - int(1.1 * SR))]; write('start-car', y / (np.abs(y).max() + 1e-6) * .7)
json.dump(loops, open(path, 'w'), indent=1 if open(path).read(3).count('\n') else None)
