"""3.0: builds the instruments of the melodies: game/assets/sound/<instrument>.mp3 and game/src/bank.ts.

The recordings come from two libraries that are in the public domain (CC0 1.0, see NOTICE):
  VCSL       https://github.com/sgossner/VCSL        Versilian Community Sample Library
  VSCO-2-CE  https://github.com/sgossner/VSCO-2-CE   VS Chamber Orchestra: Community Edition
Take them with  git clone --filter=blob:none --no-checkout --depth 1 <address>  : only the files named below are fetched.

One file holds all the notes of an instrument, one after another. Every note is made mono (the louder microphone),
starts exactly where its sound starts, is as loud as the others to the ear, and fades out. Its true pitch is measured,
so that the game can tune it to the cent. The first note starts 0.05 s after the beginning: the game finds it there and
knows by how much a decoder has shifted the file.

Usage: python3 -I tools/samples.py <folder of the two libraries>
"""
import io, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/home/claude/samples'
SR = 44100
NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
GLOCK = 'Idiophones/Struck Idiophones/Glockenspiel/glock_medium_%s_01.wav'
HARP = 'Chordophones/Composite Chordophones/Concert Harp/KSHarp_%s.wav'
PIANO = 'Chordophones/Zithers/Grand Piano, Kawai - Legacy/Sustains/GrandPno_Main_Sus_%s_v2_rr1.wav'
FLUTE = 'Woodwinds/Flute/susvib/LDFlute_susvib_%s_v1_1.wav'
CELLO = 'Strings/Cello Section/pizzT/pizzT_%s_v2_RR1.wav'
VIOLA = 'Strings/Viola Section/susvib/ViolaEns_susvib_%s_v1_1.wav'
CELLO_BOW = 'Strings/Cello Section/susvib/susvib_%s_v1_1.wav'

# instrument: (library, [(file pattern, note in the file name, note that sounds)], seconds kept, fade at the end, soft start?, kbit/s)
SETS = {
    # A glockenspiel, played an octave (and a little) lower by the game: the plates sing like those of a music box.
    'box': ('VCSL', [(GLOCK, n, m) for n, m in (('G4', 79), ('C5', 84), ('G5', 91), ('C6', 96), ('G6', 103), ('C7', 108))], 2.4, 0.7, False, 112),
    'harp': ('VCSL', [(HARP, n, None) for n in ('A2_mf1', 'E3_mf1', 'G3_mf1', 'B3_mf1', 'D4_mf1', 'F4_mf1', 'A4_mf1', 'C5_mf1', 'E5_mf1', 'G5_mf1', 'B5_mf1', 'D6_mf1', 'F6_mf1')], 3.0, 0.9, False, 112),
    'piano': ('VCSL', [(PIANO, n, m) for n, m in (('A2', 57), ('C3', 60), ('E3', 64), ('G3', 67), ('B3', 71), ('D4', 74), ('F4', 77), ('A4', 81), ('C5', 84), ('G5', 91))] + [(PIANO, 'C2', 48), (PIANO, 'F2', 53)], 2.8, 0.8, False, 112),
    'pizz': ('VSCO-2-CE', [(CELLO, n, m) for n, m in (('G1', 43), ('B1', 47), ('D2', 50), ('F2', 53), ('A2', 57), ('C3', 60))], 1.7, 0.6, False, 96),
    'strings': ('VSCO-2-CE', [(VIOLA, n, m) for n, m in (('G2', 55), ('B2', 59), ('D3', 62), ('F3', 65), ('A3', 69), ('C4', 72))], 5.0, 1.8, True, 96),
    'flute': ('VSCO-2-CE', [(FLUTE, n, m) for n, m in (('E3', 64), ('A3', 69), ('C4', 72), ('E4', 76), ('A4', 81), ('C5', 84), ('E5', 88))], 2.6, 0.6, True, 96),
    # Soft strings that never end, behind the board: each note is a ring, its end runs into its beginning.
    'bed': ('VSCO-2-CE', [(CELLO_BOW, n, m) for n, m in (('A2', 57), ('C3', 60), ('E3', 64))] + [(VIOLA, 'C2', 48), (VIOLA, 'E2', 52)], 6.0, 0, 'ring', 80),
}


def take(lib, path):
    raw = subprocess.run(['git', '-C', os.path.join(LIB, lib), 'show', 'HEAD:' + path], capture_output=True, check=True).stdout
    rate, d = wavfile.read(io.BytesIO(raw))
    d = d.astype(np.float64) / {np.dtype('int32'): 2 ** 31, np.dtype('int16'): 2 ** 15}.get(d.dtype, 1)
    if d.ndim > 1:
        d = d[:, int(np.argmax((d ** 2).sum(0)))]
    assert rate == SR, (path, rate)
    return d - d.mean()


def spectrum(x, n):
    return np.abs(np.fft.rfft(x * np.hanning(len(x)), n)), np.fft.rfftfreq(n, 1 / SR)


def pitch(d, midi):
    """True pitch near `midi`, as a midi number with cents."""
    want = 440 * 2 ** ((midi - 69) / 12)
    s, f = spectrum(d[int(.04 * SR):int(.9 * SR)], 1 << 19)
    k = np.flatnonzero((f > want * 2 ** (-.7 / 12)) & (f < want * 2 ** (.7 / 12)))
    j = k[np.argmax(s[k])]
    a, b, c = np.log(s[j - 1:j + 2] + 1e-12)
    return 69 + 12 * np.log2((j + .5 * (a - c) / (a - 2 * b + c)) * SR / (1 << 19) / 440)


def loud(x):
    """Loudness to the ear (the K curve of ITU-R BS.1770), as an amplitude."""
    y = sosfilt(butter(2, 38, 'high', fs=SR, output='sos'), x)
    y = y + .58 * sosfilt(butter(1, 1500, 'high', fs=SR, output='sos'), y)
    return np.sqrt(np.mean(y ** 2))


def ring(d, secs):
    """`secs` seconds from the steady middle of a bowed note that can be played in a circle, and 0.2 s of its beginning again."""
    w = int(.02 * SR)
    level = np.sqrt(np.convolve(d ** 2, np.ones(w) / w, 'same'))
    i = int(np.argmax(level > level[: 4 * SR].max() * .16)) + int(.9 * SR)
    over = int(1.2 * SR)
    n = int(secs * SR)
    if i + over + n > len(d):
        i = max(0, len(d) - over - n - 1)
    slow = np.sqrt(np.convolve(d ** 2, np.ones(SR // 2) / (SR // 2), 'same'))  # the bow presses evenly
    d = d / np.maximum(slow, slow.max() * .1)
    y = d[i + over:i + over + n].copy()
    u = np.arange(over) / over
    y[-over:] = y[-over:] * np.cos(u * np.pi / 2) + d[i:i + over] * np.sin(u * np.pi / 2)
    return np.concatenate([y, y[:int(.2 * SR)]])


def cut(d, secs, fade, soft):
    if soft == 'ring':
        return ring(d, secs)
    e = np.abs(d)
    if soft:  # bowed or blown: from where it can be heard, with a short rise of our own
        w = int(.02 * SR)
        level = np.sqrt(np.convolve(d ** 2, np.ones(w) / w, 'same'))
        i = int(np.argmax(level > level[: 4 * SR].max() * .16))
        rise = .05
    else:  # struck or plucked: exactly at the start of the sound
        i = max(0, int(np.argmax(e > e[: 2 * SR].max() * .04)) - int(.0008 * SR))
        rise = .0008
    x = d[i:i + int(secs * SR)].copy()
    n = int(rise * SR)
    x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / n)
    n = min(len(x), int(fade * SR))
    x[-n:] *= .5 + .5 * np.cos(np.pi * np.arange(n) / n)
    return x


def main():
    out = os.path.join(ROOT, 'game', 'assets', 'sound')
    os.makedirs(out, exist_ok=True)
    lines, credits, total = [], [], 0
    for name, (lib, notes, secs, fade, soft, kbit) in SETS.items():
        parts, at, rows = [np.zeros(int(.05 * SR))], .05, []
        for pattern, label, midi in notes:
            path = pattern % label
            if midi is None:
                step, octave = label.split('_')[0][:-1], int(label.split('_')[0][-1])
                midi = NAMES.index(step) + 12 * (octave + 1)
            d = take(lib, path)
            low = 440 * 2 ** ((midi - 69) / 12)
            d = sosfiltfilt(butter(2, max(30, low * .55), 'high', fs=SR, output='sos'), d)
            if name == 'box':  # an octave down its overtones come into the middle of the ear: softer, so that the tune is clear
                d = sosfilt(butter(1, low * (1.7 if midi < 82 else 2.3), 'low', fs=SR, output='sos'), d)
            x = cut(d, secs, fade, soft)
            true = pitch(x, midi)
            heard = slice(int(.3 * SR), int(1.5 * SR)) if soft else slice(0, int(.35 * SR))
            x *= .12 / loud(x[heard])
            x *= min(1, .89 / np.abs(x).max())
            # what is still missing to be as loud as the others, for the game to add
            more = .12 / loud(x[heard])
            rows.append((round(true, 2), round(at, 3), secs if soft == 'ring' else round(len(x) / SR, 3), round(more, 2)))
            gap = np.zeros(int(.08 * SR))
            parts += [x, gap]
            at += (len(x) + len(gap)) / SR
            credits.append('%s: %s' % (lib, path))
            print('%-8s %-7s midi %.2f (%+.0f c) peak %.2f more %.2f %.2f s' % (name, label, true, (true - midi) * 100, np.abs(x).max(), more, len(x) / SR))
        wav = np.concatenate(parts + [np.zeros(int(.1 * SR))])
        file = os.path.join(out, name + '.mp3')
        ff = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '%dk' % kbit, file],
                            input=wav.astype('<f4').tobytes(), check=True)
        size = os.path.getsize(file)
        total += size
        lines.append("  %s: [%s]," % (name, ', '.join('[%g, %g, %g, %g]' % r for r in rows)))
        print('%-8s %.1f s, %d kB' % (name, len(wav) / SR, size // 1024))
    with open(os.path.join(ROOT, 'game', 'src', 'bank.ts'), 'w') as f:
        f.write("// Made by tools/samples.py: do not edit here. The recorded instruments (assets/sound/<name>.mp3), all in the public\n"
                "// domain (CC0, see NOTICE). For each note: its true pitch (60 = middle C, with cents), where it starts and how\n"
                "// long it is (seconds), and what makes it as loud as the others. The first note of a file starts at 0.05.\n\n"
                "export const BANK = {\n" + '\n'.join(lines) + "\n} as const;\n\nexport type Instrument = keyof typeof BANK;\n")
    with open(os.path.join(ROOT, 'game', 'assets', 'sound', 'SOURCES.txt'), 'w') as f:
        f.write('Recordings used by tools/samples.py, all CC0 1.0 (public domain):\n' + '\n'.join(credits) + '\n')
    print('all: %.2f MB' % (total / 1e6))


if __name__ == '__main__':
    main()
