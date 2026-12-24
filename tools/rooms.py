"""src/rooms/*.png -> img/rooms/*.webp"""
import glob, os
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# the floor meets the wall at this share of the height in each picture; all are brought to one line, so the floor runs on from room to room
FLOOR = {'sitting': .794, 'hall': .7775, 'kitchen': .775, 'living': .769, 'window': .811}; LINE = .82
for f in glob.glob('src/rooms/*.png'):
    n = os.path.basename(f)[:-4]; i = Image.open(f).convert('RGB')
    if n != 'cut':
        k = max(1, LINE / FLOOR[n]); w, h = i.width / k, i.height / k; i = i.resize((1920, 1080), Image.LANCZOS, box=((i.width - w) / 2, 0, (i.width + w) / 2, h)).filter(ImageFilter.UnsharpMask(1.2, 45, 2))
    else:  # the wall: photo and its reflection, so that it can run on for any height
        i = ImageEnhance.Brightness(i.resize((640, 1137), Image.LANCZOS)).enhance(.84); t = Image.new('RGB', (640, 2274)); t.paste(i, (0, 0)); t.paste(ImageOps.flip(i), (0, 1137)); i = t
    i.save(f'img/rooms/{n}.webp', quality=84, method=6); print(n, i.size, os.path.getsize(f'img/rooms/{n}.webp') // 1024, 'KB')
