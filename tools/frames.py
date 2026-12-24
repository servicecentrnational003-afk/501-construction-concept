"""src/turn2/*.png -> img/turn/{h,l}/00..95.webp, evenly spaced by how far the camera has moved."""
import cv2, numpy as np, os, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
files = sorted(glob.glob('src/turn2/*.png')); N = 96
cv2.setNumThreads(2)
small = [cv2.cvtColor(cv2.resize(cv2.imread(f), (480, 270), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for f in files]
step = [np.abs(cv2.calcOpticalFlowFarneback(a, b, None, .5, 3, 21, 3, 5, 1.1, 0)[40:230, 160:330, 0]).mean() for a, b in zip(small, small[1:])]
step = np.convolve(np.pad(step, 4, 'edge'), np.ones(9) / 9, 'valid'); way = np.r_[0, np.cumsum(step)]; pick = np.interp(np.linspace(0, way[-1], N), way, np.arange(len(files))).round().astype(int)
for t in 'hl': os.makedirs(f'img/turn/{t}', exist_ok=True)
def one(j):
    im = Image.open(files[pick[j]]).convert('RGB')
    im.save(f'img/turn/h/{j:02d}.webp', quality=66, method=6); im.resize((1280, 720), Image.LANCZOS).save(f'img/turn/l/{j:02d}.webp', quality=62, method=6)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, range(N)))
print('frames', len(set(pick)), 'different of', N)
