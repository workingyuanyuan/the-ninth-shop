# /// script
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Run uv run surfaces.py to regenerate the seamless material data texture."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

rng = np.random.default_rng(641)
size = 768
y, x = np.indices((size, size), dtype=float)


def noise(radius):
    field = gaussian_filter(rng.normal(size=x.shape), radius, mode='wrap')
    return (field - field.mean()) / field.std()


def fractal():
    return sum(noise(2**k) * 0.82**k for k in range(7)) / 1.72


# Red holds aggregate and the depressions left by air pockets in poured cement.
pits = np.clip((noise(1.25) + 0.53*noise(3) - 2.16)*1.8, 0, 1)
crust = 0.53 + 0.104*fractal() + 0.065*noise(0.45) - 0.42*pits
crust += 0.12 * np.roll(pits, 2, axis=0)

# Green holds longitudinal fibres. Bend the lines around embedded knots.
warp = 5.1*noise((83, 46)) + 0.67*noise((24, 18)) + 0.16*noise((6, 4))
stain = 0
for _ in range(9):
    dx, dy = (x-rng.uniform(0, size)+size/2)%size-size/2, (y-rng.uniform(0, size)+size/2)%size-size/2
    r2 = (dx*dx + 0.22*dy*dy) / rng.uniform(25, 190)
    warp -= 0.86*dx*np.exp(-r2/6)
    stain += np.exp(-1.2*r2) * (0.34 + 0.1*np.sin(12*r2))
fibres = 0.079*noise((28, 1)) + 0.043*noise((5, 0.55)) + 0.067*noise((62, 7))
rings = 0.5 + 0.5*np.sin((x+warp)*np.pi*2*51/size)
wood = 0.54 + map_coordinates(fibres, [y, x+warp], mode='grid-wrap') - 0.21*rings**6 - stain

# Blue supplies a second, independent field for runoff and patches of wear.
weather = 0.5 + 0.15*fractal() + 0.064*noise((30, 4)) + 0.07*noise(37)
rgb = np.stack([crust, wood, weather], axis=-1)
Image.fromarray(np.clip(rgb*255, 0, 255).astype('uint8')).save(
    Path(__file__).parent / 'public' / 'surfaces.webp', lossless=True, method=6)
