# Joins the frames made by tools/demo.mjs into docs/demo.gif (needs Pillow)
import json, os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = os.path.join(root, 'tests', 'out', 'demo')
frames = json.load(open(os.path.join(src, 'list.json')))
images = [Image.open(os.path.join(src, f)).convert('RGB').quantize(96, dither=Image.Dither.NONE) for f, _ in frames]
out = os.path.join(root, 'docs', 'demo.gif')
images[0].save(out, save_all=True, append_images=images[1:], duration=[ms for _, ms in frames], loop=0, optimize=True)
print(os.path.getsize(out) // 1024, 'KB')
