"""Export the Flare stills (scripts/capture-flare.mjs) as WebP + AVIF for the website and rewrite the manifest."""
from pathlib import Path
import subprocess, hashlib, json, datetime, plistlib
import imageio_ffmpeg
root = Path(__file__).resolve().parents[1]
ff = imageio_ffmpeg.get_ffmpeg_exe()
accepted = ['split4', 'peek', 'wiki-before', 'wiki-after', 'developer']
src_dir = root/'reference/flare-current'
out_dir = root/'public/native-flare'
info = plistlib.loads((root.parent/'flare-browser/Resources/Info.plist').read_bytes())
manifest = {'capturedAt': datetime.datetime.fromtimestamp((src_dir/'split4.png').stat().st_mtime, datetime.timezone.utc).isoformat(),
            'flareVersion': info['CFBundleShortVersionString'],
            'captureType': 'Flare window captures (screencapture -l) of real websites, in a throwaway profile.',
            'userDataUsed': False, 'files': []}
# Full 2x size for retina screens, and a 1280 px copy for phones.
sizes = {'': 'iw', '-1280': 'min(1280\\,iw)'}
for name in accepted:
    src = src_dir/f'{name}.png'
    for suffix, width in sizes.items():
        scale = f'scale={width}:-2:flags=lanczos'
        webp, avif = out_dir/f'{name}{suffix}.webp', out_dir/f'{name}{suffix}.avif'
        subprocess.run([ff, '-y', '-v', 'error', '-i', str(src), '-vf', scale, '-c:v', 'libwebp', '-quality', '92', '-compression_level', '6', str(webp)], check=True)
        # AVIF through avifenc (Homebrew libavif), from a Pillow resize: lighter on memory than ffmpeg's libaom path.
        from PIL import Image
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
            im = Image.open(src)
            if suffix and im.width > 1280:
                im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
            im.save(tmp.name)
            subprocess.run(['avifenc', '-q', '82', '-s', '6', '-y', '444', '-j', '2', tmp.name, str(avif)], check=True, capture_output=True)
        for target in (webp, avif):
            manifest['files'].append({'name': target.name, 'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                                      'capturePNGHash': hashlib.sha256(src.read_bytes()).hexdigest()})
for stale in list(out_dir.glob('*.webp')) + list(out_dir.glob('*.avif')):
    if stale.stem.removesuffix('-1280') not in accepted: stale.unlink()
manifest['driverSHA256'] = hashlib.sha256((root/'scripts/capture-flare.mjs').read_bytes()).hexdigest()
(out_dir/'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('Exported Flare stills for the website')
