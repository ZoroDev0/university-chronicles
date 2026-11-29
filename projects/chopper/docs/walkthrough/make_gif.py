"""Builds docs/walkthrough/walkthrough.gif from the frames recorded by frontend/e2e/walkthrough.ts.

    ml-service/.venv/Scripts/python docs/walkthrough/make_gif.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
FRAMES = HERE / "frames"
W = 960
BAR = 46

captions = json.loads((FRAMES / "captions.json").read_text(encoding="utf-8"))
font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 19)
small = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 14)
frames = []
for name in sorted(captions):
    im = Image.open(FRAMES / name).convert("RGB")
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    canvas = Image.new("RGB", (W, im.height + BAR), "#1d1f23")
    canvas.paste(im, (0, BAR))
    d = ImageDraw.Draw(canvas)
    d.text((16, 12), captions[name], font=font, fill="#ffffff")
    d.text((W - 16, 15), "CHOPPER walkthrough", font=small, fill="#9aa1ac", anchor="ra")
    frames.append(canvas.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))

out = HERE / "walkthrough.gif"
durations = [2600 if "Gemini" in captions[n] or "AI" in captions[n] else 2200 for n in sorted(captions)]
frames[0].save(out, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)
print(f"wrote {out} ({out.stat().st_size / 1e6:.1f} MB, {len(frames)} frames)")
