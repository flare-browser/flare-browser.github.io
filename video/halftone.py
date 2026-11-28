"""Render a photograph as a square-dot halftone in the Flare palette.

usage: halftone.py SRC OUT --width 2400 --height 1200 --cell 9 --bg #161110 [--focus x,y] [--gamma 1.4]

Each cell's dot is a square whose side follows the cell's brightness. Colour runs from the mauve accent (dim) through
soft mauve to paper (bright) over a flat graphite ground. Output is lossy WebP.
"""
import argparse, subprocess
import numpy as np
import imageio.v3 as iio
import imageio_ffmpeg

def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)

def main():
    a = argparse.ArgumentParser()
    a.add_argument('src'); a.add_argument('out')
    a.add_argument('--width', type=int, default=2400); a.add_argument('--height', type=int, default=1200)
    a.add_argument('--cell', type=int, default=9)
    a.add_argument('--bg', default='#161110')
    a.add_argument('--focus', default='0.5,0.5', help='crop centre as fractions of the source')
    a.add_argument('--gamma', type=float, default=1.3)
    a.add_argument('--floor', type=float, default=0.06, help='brightness below this draws nothing')
    o = a.parse_args()

    img = iio.imread(o.src).astype(np.float32)[..., :3] / 255.0
    h, w = img.shape[:2]
    # Crop to the output aspect around the focus point.
    target = o.width / o.height
    fx, fy = (float(v) for v in o.focus.split(','))
    if w / h > target:
        cw, ch = int(h * target), h
    else:
        cw, ch = w, int(w / target)
    x0 = int(min(max(fx * w - cw / 2, 0), w - cw)); y0 = int(min(max(fy * h - ch / 2, 0), h - ch))
    img = img[y0:y0 + ch, x0:x0 + cw]

    cols, rows = o.width // o.cell, o.height // o.cell
    # Area-average down to one value per cell.
    ys = (np.arange(rows + 1) * img.shape[0] / rows).astype(int)
    xs = (np.arange(cols + 1) * img.shape[1] / cols).astype(int)
    lum = 0.2126 * img[..., 0] + 0.7152 * img[..., 1] + 0.0722 * img[..., 2]
    integral = np.pad(lum.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    s = integral[ys[1:, None], xs[None, 1:]] - integral[ys[:-1, None], xs[None, 1:]] - integral[ys[1:, None], xs[None, :-1]] + integral[ys[:-1, None], xs[None, :-1]]
    area = (ys[1:] - ys[:-1])[:, None] * (xs[1:] - xs[:-1])[None, :]
    cell = np.clip(s / np.maximum(area, 1), 0, 1) ** (1 / o.gamma)
    cell = np.clip((cell - o.floor) / (1 - o.floor), 0, 1)

    accent, soft, paper, bg = hexrgb('#c43d1b'), hexrgb('#ffb08a'), hexrgb('#f4f1ea'), hexrgb(o.bg)
    t = cell[..., None]
    colour = np.where(t < 0.5, accent + (soft - accent) * (t / 0.5), soft + (paper - soft) * ((t - 0.5) / 0.5))

    # Per-pixel square dots, centred in each cell, side = cell * sqrt(brightness).
    H, W = rows * o.cell, cols * o.cell
    py = np.arange(H) % o.cell - (o.cell - 1) / 2
    px = np.arange(W) % o.cell - (o.cell - 1) / 2
    cy = np.repeat(np.arange(rows), o.cell); cx = np.repeat(np.arange(cols), o.cell)
    half = (np.sqrt(cell) * o.cell * 0.5)[cy][:, cx]
    cheb = np.maximum(np.abs(py)[:, None], np.abs(px)[None, :])
    cover = np.clip(half - cheb + 0.5, 0, 1)[..., None]
    out = bg + (colour[cy][:, cx] - bg) * cover
    frame = np.clip(out, 0, 255).astype(np.uint8)

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run([ff, '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-i', 'pipe:0',
                    '-c:v', 'libwebp', '-quality', '82', o.out], input=frame.tobytes(), check=True)
    print(f'{o.out}: {W}x{H}')

if __name__ == '__main__':
    main()
