# Cut single barefoot steps out of longer recordings.
# python3 bake-steps.py <folder with soil, grass, hard, wood, water .mp3>
import subprocess, sys, os, numpy as np
rate, src, out = 44100, sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sound')
for name, to, count, gap, length, high in [('soil', 'soil', 5, .32, .34, 45), ('grass', 'grass', 5, .32, .38, 70), ('hard', 'hard', 5, .32, .30, 45), ('wood', 'wood', 5, .45, .42, 40), ('water', 'wade', 3, .7, .8, 80)]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{name}.mp3', '-af', f'highpass=f={high}', '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    w = 441
    e = np.sqrt((a[:len(a) // w * w].reshape(-1, w) ** 2).mean(1))
    e = np.convolve(e, np.ones(3) / 3, 'same')
    peaks = []
    for i in np.argsort(-e):  # the loudest first, none within `gap` of another
        if all(abs(i - p) * .01 > gap for p in peaks) and .06 < i * .01 < len(a) / rate - length: peaks.append(i)
        if len(peaks) > 14: break
    # The most ordinary ones: neither the loudest nor the faintest.
    level = np.array([e[p] for p in peaks]); keep = level > level.max() * .22
    peaks = [p for p, k in zip(peaks, keep) if k]
    mid = np.median([e[p] for p in peaks])
    peaks = sorted(peaks, key=lambda p: abs(np.log(e[p] / mid)))[:count]
    assert len(peaks) == count, (name, len(peaks))
    for n, p in enumerate(peaks, 1):
        on = p
        while on > max(0, p - 12) and e[on - 1] > e[p] * .12: on -= 1
        s = a[max(0, int((on * .01 - .012) * rate)):][:int(length * rate)].copy()
        s[:220] *= np.linspace(0, 1, 220); f = int(.4 * len(s)); s[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
        k = s[:len(s) // 882 * 882].reshape(-1, 882); k = (k ** 2).mean(1); loud = np.sqrt(k[k > k.max() * .02].mean())
        s *= 10 ** (-20 / 20) / loud
        s = np.where(np.abs(s) > .6, np.sign(s) * (.6 + .3 * np.tanh((np.abs(s) - .6) / .3)), s)
        if name in ('grass', 'hard', 'soil'):  # Recorded too close: only the hiss of the skin. Give it a foot's weight.
            k = 1 / (1 + (np.fft.rfftfreq(len(s), 1 / rate) / {'hard': 2600, 'grass': 4200, 'soil': 3000}[name]) ** 4) ** .5
            s = np.fft.irfft(np.fft.rfft(s) * k, len(s)); s *= .09 / max(1e-6, np.sqrt((s[:6000] ** 2).mean())) * .7
            t = np.arange(len(s)) / rate; w0 = {'hard': 175, 'grass': 150, 'soil': 160}[name] * (1 + .07 * ((n * 2) % 5 - 2))
            s += {'hard': .15, 'grass': .07, 'soil': .13}[name] * np.sin(2 * np.pi * (w0 * t + 1.1 * np.exp(-t / .018))) * np.exp(-t / .042) * np.minimum(1, t / .004)
        if name == 'wood': s = np.tanh(s * 5) * .3  # overtones, or a telephone's speaker plays nothing
        f = np.abs(np.fft.rfft(s)) ** 2; hz = np.fft.rfftfreq(len(s), 1 / rate)
        print(to + str(n), 'at %.2f s, centre %.0f Hz, below 400 Hz %.0f%%' % (p * .01, (f * hz).sum() / f.sum(), 100 * f[hz < 400].sum() / f.sum()))
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '96k', f'{out}/{to}{n}.mp3'], input=s.astype(np.float32).tobytes(), check=True)
