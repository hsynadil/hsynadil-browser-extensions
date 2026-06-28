import os
import sys
import subprocess

def install_and_import(package):
    try:
        import PIL
    except ImportError:
        print(f"Installing {package}...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        import PIL

# Ensure Pillow is installed
install_and_import('pillow')

from PIL import Image, ImageDraw

def create_icon(size):
    # Create transparent canvas
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    
    # 1. Calculate values based on size to ensure pixel perfection
    if size == 16:
        r = 3
        bg_outline_w = 1
        bg_outline_color = (255, 255, 255, 20) # Slightly higher opacity at small size for visibility
        
        w = 2
        g = 1
        x0 = 4
        y_base = 12
        h1 = 3
        h2 = 5
        h3 = 8
        bar_radius = 1
    elif size == 48:
        r = 10
        bg_outline_w = 1
        bg_outline_color = (255, 255, 255, 15)
        
        w = 5
        g = 3
        x0 = 13
        y_base = 35
        h1 = 9
        h2 = 15
        h3 = 23
        bar_radius = 2
    else: # 128
        r = 28
        bg_outline_w = 2
        bg_outline_color = (255, 255, 255, 15)
        
        w = 14
        g = 8
        x0 = 35
        y_base = 94
        h1 = 25
        h2 = 44
        h3 = 65
        bar_radius = 7

    # 2. Draw Squircle background
    draw.rounded_rectangle(
        [0, 0, size - 1, size - 1],
        radius=r,
        fill=(11, 11, 11, 255),
        outline=bg_outline_color,
        width=bg_outline_w
    )
    
    # Draw Bar 1 (shortest, 30% white)
    draw.rounded_rectangle(
        [x0, y_base - h1, x0 + w - 1, y_base],
        radius=bar_radius,
        fill=(255, 255, 255, 77)
    )
    
    # Draw Bar 2 (medium, 60% white)
    x1 = x0 + w + g
    draw.rounded_rectangle(
        [x1, y_base - h2, x1 + w - 1, y_base],
        radius=bar_radius,
        fill=(255, 255, 255, 153)
    )
    
    # Draw Bar 3 (tallest, neon lime)
    x2 = x0 + 2 * (w + g)
    draw.rounded_rectangle(
        [x2, y_base - h3, x2 + w - 1, y_base],
        radius=bar_radius,
        fill=(204, 255, 0, 255)
    )
    
    os.makedirs("icons", exist_ok=True)
    image.save(f"icons/icon{size}.png")
    print(f"Created icons/icon{size}.png")

if __name__ == "__main__":
    create_icon(16)
    create_icon(48)
    create_icon(128)
    print("All icons generated successfully.")
