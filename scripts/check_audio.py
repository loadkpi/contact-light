"""Compare the shipped recording to both original channels in five blocks."""
import subprocess
import numpy as np


def decode(path, *options):
    pcm = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-xerror', *options, '-i', path,
        '-ar', '8000', '-f', 's16le', '-'])
    return np.frombuffer(pcm, '<i2')


raw = decode('data/raw/DOD_100738653.mp3', '-ss', '1720', '-t', '235')
clip = decode('public/assets/radio.mp3')
assert clip.size == 235 * 8000
for original, result in zip(np.split(raw.reshape(-1, 2), 5), np.split(clip, 5)):
    left, right = np.corrcoef(original.T, result)[2, :2]
    print(f'Correlation L {left:.4f} R {right:.4f}')
    assert left > .98 and abs(right) < .1

# 100 ms RMS bins in the shipped mono clip. Detect the noise floor at
# edits and activity near cues, without treating energy as a transcript.
bins = clip.astype(float).reshape(-1, 800) / 32768
db = 10 * np.log10(np.mean(bins ** 2, axis=1) + 1e-12)
for start, stop, quiet in [(0, 1, False), (46, 48, True), (52, 54, False),
                           (147, 149, False), (176, 177, False),
                           (180, 185, True), (185, 186, False),
                           (188, 190, False), (208, 210.6, False),
                           (210.6, 211, True), (234, 235, False)]:
    peak = db[round(start*10):round(stop*10)].max()
    print(f'{start}–{stop} s   loudest bin {peak:.1f} dBFS')
    assert peak < -33 if quiet else peak > -25
