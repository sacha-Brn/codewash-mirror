"""Convertit des GIF animés en WebP animés sans perte (mission Performance, DEBT-27).

Usage : python3 scripts/assets/gif_to_webp.py public/assets/.../image.gif [...]
Nécessite Pillow (pip install pillow). Crée image.webp à côté de chaque GIF.

- Sans perte : les pixels affichés sont identiques au GIF.
- Chaque image garde sa durée. Les délais GIF <= 10 ms sont écrits à 100 ms, la valeur que les
  navigateurs utilisent réellement pour ces GIF.
- Vérifier ensuite que le WebP est plus petit que le GIF ; sinon, garder le GIF.
- Ne pas utiliser ffmpeg pour cette conversion : il perd les durées variables entre images.

Outil de développement, non livré au joueur. Voir docs/PERFORMANCE.md.
"""
import os
import sys

from PIL import Image


def effective_duration(ms):
    return ms if ms and ms > 10 else 100


def convert(src, dst, method=6):
    im = Image.open(src)
    frames, durations = [], []
    for i in range(getattr(im, 'n_frames', 1)):
        im.seek(i)
        frames.append(im.convert('RGBA'))
        durations.append(effective_duration(im.info.get('duration', 0)))
    frames[0].save(dst, 'WEBP', save_all=True, append_images=frames[1:], duration=durations,
                   loop=im.info.get('loop', 0), lossless=True, method=method, quality=100)


if __name__ == '__main__':
    # method 0 (rapide) à 6 (plus petit) ; 4 est un bon compromis pour les longues animations.
    method = int(os.environ.get('WEBP_METHOD', 4))
    for path in sys.argv[1:]:
        out = path[:-4] + '.webp'
        convert(path, out, method)
        print(f'{path}: {os.path.getsize(path) // 1024} Ko -> {os.path.getsize(out) // 1024} Ko')
