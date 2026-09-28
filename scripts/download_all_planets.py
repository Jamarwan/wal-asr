import os
import urllib.request
from PIL import Image
import numpy as np

URLS = {
    'sun': 'https://upload.wikimedia.org/wikipedia/commons/8/81/Transparent_Sun.png',
    'moon': 'https://raw.githubusercontent.com/iced-rs/iced/master/examples/solar_system/assets/moon.png',
    'mercury': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/mercury.png',
    'venus': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/venus.png',
    'earth': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/earth.png',
    'mars': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/mars.png',
    'jupiter': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/jupiter.png',
    'saturn': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/saturn.png',
    'uranus': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/uranus.png',
    'neptune': 'https://raw.githubusercontent.com/LFuciarelli/weight-planets/master/neptune.png',
    'pluto': 'https://upload.wikimedia.org/wikipedia/commons/9/94/Pluto-transparent.png',
}

TARGET_DIR = 'src/assets/celestial'

def download_and_format(key, url):
    headers = {'User-Agent': 'WalAsrApp/1.0 (contact@walasr.org)'}
    req = urllib.request.Request(url, headers=headers)
    
    with urllib.request.urlopen(req) as resp:
        data = resp.read()
        
    temp_path = f"temp_{key}.png"
    with open(temp_path, "wb") as f:
        f.write(data)
        
    im = Image.open(temp_path).convert('RGBA')
    arr = np.array(im)
    
    # Find bounding box where alpha > 15
    y_idx, x_idx = np.where(arr[:, :, 3] > 15)
    if len(x_idx) > 0 and len(y_idx) > 0:
        crop_box = (x_idx.min(), y_idx.min(), x_idx.max() + 1, y_idx.max() + 1)
        im = im.crop(crop_box)
        
    # Scale to match StarAstroIcon dimensions (28px total size with 27px visible disc):
    # In 128x128 canvas, 122px / 128 * 28 = 26.7px ~ 27px!
    w, h = im.size
    if key == 'saturn':
        target_w = 124
        target_h = int(h * (124.0 / w))
    else:
        # Standard spherical celestial body matching star icon (exact 122x122)
        target_w = 122
        target_h = 122
        
    resized = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    # Center on 128x128 transparent canvas
    canvas = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    paste_x = (128 - target_w) // 2
    paste_y = (128 - target_h) // 2
    canvas.paste(resized, (paste_x, paste_y), resized)
    
    out_path = os.path.join(TARGET_DIR, f"{key}.png")
    canvas.save(out_path, 'PNG')
    
    if os.path.exists(temp_path):
        os.remove(temp_path)
        
    print(f"Saved {out_path} ({target_w}x{target_h} in 128x128, matching StarAstroIcon 28px)")

if __name__ == '__main__':
    for key, url in URLS.items():
        try:
            download_and_format(key, url)
        except Exception as e:
            print(f"Error {key}: {e}")
            
    print("ALL PLANETS UNIFORMIZED WITH STAR ICON DIMENSIONS!")
