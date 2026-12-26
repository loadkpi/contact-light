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
