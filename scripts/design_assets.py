"""Regenerate the original icon and social PNG artwork with Pillow."""
from math import cos, hypot, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parents[1] / "assets"
GREEN = "#bdfb73"
DARK = "#171522"
FONT_ROOT = Path("/usr/share/fonts/truetype/dejavu")


def mark(draw, center, size, mode="normal"):
    center_x, center_y = center
    def point(x, y):
        return center_x + (x - 22) * size / 44, center_y + (y - 22) * size / 44
    def weight(width):
        return max(1, round(width * size / 44))
    if mode == "normal":
        draw.rounded_rectangle((*point(0, 0), *point(44, 44)), radius=weight(13), fill=GREEN)
    draw.arc((*point(8.5, 8.5), *point(35.5, 35.5)), 0, 270, fill=DARK, width=weight(2.3))
    draw.line([point(22, 8.5), point(22, 13.3)], fill=DARK, width=weight(2.3))
    draw.line([point(35.5, 22), point(30.7, 22)], fill=DARK, width=weight(2.3))
    draw.ellipse((*point(29.95, 8.95), *point(35.05, 14.05)), fill=DARK)
    draw.polygon([point(x, y) for x, y in ((24, 13.5), (16, 23.5), (21.3, 23.5), (20, 30),
                                          (28, 20), (22.7, 20))], fill=DARK)


def icon(size, filename, mode):
    supersample = size * 3
    background = GREEN if mode == "maskable" else (0, 0, 0, 0)
    image = Image.new("RGBA", (supersample, supersample), background)
    mark(ImageDraw.Draw(image), (supersample / 2, supersample / 2),
         supersample * (0.85 if mode == "maskable" else 0.96), mode)
    image.resize((size, size), Image.Resampling.LANCZOS).save(ASSETS / filename, optimize=True)


def font(size, name="DejaVuSans-Bold.ttf"):
    return ImageFont.truetype(str(FONT_ROOT / name), size)


def cover():
    width, height = 1200, 630
    image = Image.new("RGB", (width, height))
    pixels = image.load()
    for y in range(height):
        for x in range(width):
            strength = max(0, 1 - hypot((x - 928) * .8, y - 245) / 850)
            pixels[x, y] = (21 + round(38 * strength), 17 + round(28 * strength), 30 + round(52 * strength))
    draw = ImageDraw.Draw(image)
    for x in range(606, 1170, 16):
        for y in range(25, 610, 16):
            draw.point((x, y), fill="#786688")
    draw.rounded_rectangle((35, 34, 1165, 596), radius=28, outline="#67557b", width=2)
    mark(draw, (105, 107), 53)
    draw.text((145, 107), "ONE MINUTE", font=font(23), anchor="lm", fill="#e1d3eb")
    draw.text((78, 257), "ONE", font=font(126), anchor="ls", fill="#f5f2fa")
    draw.text((78, 382), "MINUTE", font=font(105), anchor="ls", fill="#f5f2fa")
    draw.ellipse((553, 356, 575, 378), fill=GREEN)
    draw.text((82, 454), "Five disciplines. One minute.", font=font(32), anchor="lm", fill="#f5f2fa")
    draw.text((82, 503), "Daily Challenge  /  Training", font=font(24, "DejaVuSans.ttf"),
              anchor="lm", fill="#bfb1cc")
    center = (904, 315)
    for radius in (145, 162, 181, 205):
        bounds = (center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius)
        draw.ellipse(bounds, outline="#685879", width=1)
    draw.arc((727, 138, 1081, 492), -90, 188, fill=GREEN, width=3)
    for i in range(60):
        angle = pi * (i / 30 - .5)
        points = [(center[0] + r * cos(angle), center[1] + r * sin(angle))
                  for r in (188, 199 if i % 5 == 0 else 195)]
        draw.line(points, fill=GREEN if i < 47 else "#836e94", width=2)
    draw.text((904, 299), "60", font=font(128, "DejaVuSansMono-Bold.ttf"),
              anchor="mm", fill="#f5f2fa")
    draw.text((904, 395), "S E C O N D S", font=font(19), anchor="mm", fill=GREEN)
    image.save(ASSETS / "social.png", optimize=True)


if __name__ == "__main__":
    for length in (192, 512):
        icon(length, f"icon-{length}.png", "normal")
    icon(180, "apple-touch-icon.png", "maskable")
    icon(512, "icon-maskable-512.png", "maskable")
    cover()
