# Trim, level and encode the sounds in ../sound.
# python3 bake-sound.py <0ad checkout>/binaries/data/mods/public/audio <folder of generated .mp3>
# One-shots: what is audible of them sits at -20 dBFS. Loops: at -24 dBFS, their
# end already faded over their beginning.
import json, subprocess, sys, numpy as np
ad, made = sys.argv[1:3]
rate = 44100
once = {
    'koel': 400, 'doel': 900, 'dove': 200, 'bulbul': 900, 'sparrow': 1200, 'crow': 300, 'rooster': 200, 'dog': 120,
    'duck': 200, 'frog': 150, 'owl': 500, 'bell': 300, 'paddle': 80, 'splash': 50, 'swim': 80, 'sip': 100,
    'schoolbell': 200, 'station': 200, 'pond': 100,
}
borrowed = {
    'cow1': 'actor/fauna/animal/cattle_02', 'cow2': 'actor/fauna/animal/cattle_05',
    'hen1': 'actor/fauna/animal/chicken_12', 'hen2': 'actor/fauna/animal/chicken_13',
    'goat1': 'actor/fauna/animal/sheep_10', 'goat2': 'actor/fauna/death/goat_13',
    'thunder1': 'ambient/weather/thunder_10', 'thunder2': 'ambient/weather/thunder_11',
    **{'hit%d' % (i + 1): 'attack/impact/fleshimp_1%d' % i for i in range(3)},
    **{n + str(i): 'actor/singlesteps/fs_%s%d' % (f, i) for n, f in [('grass', 'grass'), ('soil', 'sand'), ('hard', 'rock'), ('wood', 'wood')] for i in range(1, 5)},
}
# name: (file, start, seconds, high pass)
loops = {
    'birds': (ad + '/ambient/dayscape/day_tropical_10.ogg', 0, 31, 600),
    'river': (ad + '/ambient/water/river_slow_21.ogg', 1, 16, 60),
    'rain': (ad + '/ambient/weather/rain_12.ogg', 20, 18, 60),
    'wind': (ad + '/ambient/weather/wind_11.ogg', 20, 20, 60),
    **{n: (made + '/' + n + '.mp3', 0, 60, h) for n, h in [('night', 200), ('chain', 200), ('cart', 60), ('engine', 30), ('siren', 200), ('bazaar', 120), ('tea', 200),
        ('mosque', 150), ('madrasa', 150), ('primary', 150), ('secondary', 150), ('clinic', 60), ('office', 80), ('pump', 80), ('kitchen', 200),
        ('stand', 150), ('orchard', 100), ('paddy', 200), ('bridge', 60), *[('s_' + n, 100) for n in 'grocery vegetables fish fruit rice clothing tailor pharmacy barber restaurant sweets cycle hardware stationery agriculture fuchka'.split()]]},
}
def read(path, high, start=0, length=600):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(length), '-i', path, '-af', 'highpass=f=%d' % high, '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def loudness(a):
    n = 882
    e = (a[: len(a) // n * n].reshape(-1, n) ** 2).mean(1)
    return np.sqrt(e[e > e.max() * .01].mean())
def soft(a):  # Peaks bend instead of being cut off.
    k = .7
    over = np.abs(a) > k
    a[over] = np.sign(a[over]) * (k + (.95 - k) * np.tanh((np.abs(a[over]) - k) / (.95 - k)))
    return a
def write(name, a, bits):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', bits, '../sound/' + name + '.mp3'], input=a.astype(np.float32).tobytes(), check=True)
def shot(name, path, high):
    a = read(path, high)
    loud = np.flatnonzero(np.abs(a) > np.abs(a).max() * .012)
    a = a[max(0, loud[0] - 200): loud[-1] + 900]
    a *= 10 ** (-20 / 20) / loudness(a)
    f = min(1600, len(a) // 4)
    a[-f:] *= np.linspace(1, 0, f); a[:60] *= np.linspace(0, 1, 60)
    write(name, soft(a), '96k')
def phone():  # Keys being pressed on an old telephone, then its message tone.
    a, at = np.zeros(int(rate * 2.1)), 0
    for low, high, long, gap in [(770, 1336, .09, .13), (697, 1477, .09, .16), (852, 1209, .09, .12), (941, 1336, .1, .5), (1568, 0, .11, .06), (2093, 0, .2, 0)]:
        t = np.arange(int(long * rate)) / rate
        k = int(at * rate)
        a[k:k + len(t)] = .1 * (np.sin(2 * np.pi * low * t) + np.sin(2 * np.pi * high * t)) * np.minimum(1, np.minimum(t, long - t) / .006)
        at += long + gap
    return a[:int(at * rate) + 400]
write('s_recharge', phone(), '96k')
for n, h in once.items(): shot(n, made + '/' + n + '.mp3', h)
for n, f in borrowed.items(): shot(n, ad + '/' + f + '.ogg', 60)
turn = {}  # seconds one round of each loop lasts
for n, (path, start, length, high) in loops.items():
    a = read(path, high, start, length)
    f = int(min(1.2, len(a) / rate * .12) * rate)
    u = np.linspace(0, np.pi / 2, f)
    a[:f] = a[:f] * np.sin(u) + a[-f:] * np.cos(u)
    a = a[:-f]
    turn[n] = round(len(a) / rate, 6)
    a *= 10 ** (-24 / 20) / np.sqrt((a ** 2).mean())
    write(n, soft(np.concatenate([a[-4410:], a, a[:4410]])), '80k')
json.dump(turn, open('player/loops.json', 'w'))
