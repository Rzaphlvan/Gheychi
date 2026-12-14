"""Builds every Tiyma logo asset from the single transparent source file.

Source: .cloud-attachments/<hash>.webp (user-supplied transparent ribbon logo).
Outputs keep the colours exactly as supplied; only size and background change.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / ".cloud-attachments" / "34757ebb71211d6d517e2502d1c4e1f8461bd2a4383a683dca18009a972c1400.webp"
# Owner's full lockup: ribbon mark, Persian wordmark and Tiyma.ir line.
LOCKUP = ROOT / ".cloud-attachments" / "c0d2d2e8db710bc24e36f260ec1097027bab82c2f2f642e3f7fc9120eae10e7a.webp"

logo = Image.open(SOURCE).convert("RGBA")


def clean_edges(image: Image.Image) -> Image.Image:
    """Drop the faint alpha noise the chat encoder leaves in empty areas."""
    data = image.copy()
    alpha = data.getchannel("A").point(lambda v: 0 if v < 8 else v)
    data.putalpha(alpha)
    return data


# Wordmark cut from the lockup (rows 310-407, columns 135-362) and recoloured per theme.
word = clean_edges(Image.open(LOCKUP).convert("RGBA").crop((135, 309, 363, 408)))
word_alpha = word.getchannel("A")
for name, color in {"tiyma-word-navy.png": (26, 27, 84), "tiyma-word-white.png": (238, 236, 255)}.items():
    layer = Image.new("RGBA", word.size, color + (0,))
    layer.putalpha(word_alpha)
    layer.save(ROOT / "public/brand" / name, "PNG", optimize=True)
    print(f"  public/brand/{name}  {word.size[0]}x{word.size[1]}")

# 1. Master logo for the web: unchanged pixels, 640 px square (2x of 320 px), PNG with alpha.
logo.resize((640, 640), Image.LANCZOS).save(ROOT / "public/brand/tiyma-logo.png", "PNG", optimize=True)

# 2. Apple touch icon: opaque backdrop (iOS paints transparent icons black).
apple = Image.new("RGBA", (1024, 1024), (245, 245, 247, 255))
mark = logo.resize((760, 760), Image.LANCZOS)
apple.alpha_composite(mark, ((1024 - 760) // 2, (1024 - 760) // 2))
apple.convert("RGB").save(ROOT / "src/app/apple-icon.png", "PNG", optimize=True)

# 3. Social preview card (1.91:1), light surface so the ribbon keeps contrast.
og = Image.new("RGB", (1200, 630), (245, 245, 247))
mark = logo.resize((460, 460), Image.LANCZOS)
og.paste(mark, ((1200 - 460) // 2, (630 - 460) // 2), mark)
og.save(ROOT / "public/brand/tiyma-og.png", "PNG", optimize=True)

# 4. Android launcher drawable.
logo.resize((512, 512), Image.LANCZOS).save(
    ROOT / "android/app/src/main/res/drawable-nodpi/tiyma_logo.png", "PNG", optimize=True
)

for path in [
    "public/brand/tiyma-logo.png",
    "src/app/apple-icon.png",
    "public/brand/tiyma-og.png",
    "android/app/src/main/res/drawable-nodpi/tiyma_logo.png",
]:
    print(f"  {path}  {(ROOT / path).stat().st_size // 1024} KB")
