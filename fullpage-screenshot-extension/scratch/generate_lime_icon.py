import os
import math
from PIL import Image, ImageDraw

def create_neon_lime_shutter_icon(output_dir, final_icons_dir):
    # Design 3: Ultra Minimalist Shutter / Aperture (neon-lime only)
    size = 512
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    
    # Outer Bento Card background
    card_margin = 32
    card_rect = [card_margin, card_margin, size - card_margin, size - card_margin]
    card_radius = 90
    
    # Opaque dark card background
    draw.rounded_rectangle(card_rect, radius=card_radius, fill=(12, 12, 12, 255))
    
    # Neon lime border with 15% opacity (accent glow style)
    # 15% of 255 is ~38
    draw.rounded_rectangle(card_rect, radius=card_radius, outline=(204, 255, 0, 38), width=8)
    
    # Core neon lime color
    neon_lime = (204, 255, 0, 255)
    
    # Draw a stylized modern shutter lens in neon lime only
    cx, cy = size // 2, size // 2
    r_outer = 130
    r_inner = 50
    
    # Outer ring in neon lime
    draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=neon_lime, width=10)
    
    # Inner solid neon core in neon lime
    draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=neon_lime)
    
    # Shutter blades (neon lime lines radiating outward)
    num_blades = 6
    for i in range(num_blades):
        angle = i * (2 * math.pi / num_blades)
        # Start at inner ring boundary, end at outer ring boundary
        x1 = cx + r_inner * math.cos(angle)
        y1 = cy + r_inner * math.sin(angle)
        
        # Draw tangential line segment
        tangent_angle = angle + math.pi/4
        x2 = x1 + (r_outer - r_inner) * math.cos(tangent_angle)
        y2 = y1 + (r_outer - r_inner) * math.sin(tangent_angle)
        
        draw.line([x1, y1, x2, y2], fill=neon_lime, width=8)
        
    # Ensure directories exist
    os.makedirs(output_dir, exist_ok=True)
    os.makedirs(final_icons_dir, exist_ok=True)
    
    # Save the original high-res design preview
    img_preview_path = os.path.join(output_dir, "design3_lime_512.png")
    im.save(img_preview_path)
    print(f"Saved preview: {img_preview_path}")
    
    # Downscale and save directly to extension's icons folder as well as scratch
    for size_val in [16, 48, 128]:
        resized = im.resize((size_val, size_val), Image.Resampling.LANCZOS)
        # Save to scratch
        resized.save(os.path.join(output_dir, f"icon{size_val}.png"))
        # Save directly to final destination
        dest_path = os.path.join(final_icons_dir, f"icon{size_val}.png")
        resized.save(dest_path)
        print(f"Saved icon{size_val}.png to {dest_path}")

if __name__ == "__main__":
    scratch_dir = r"c:\GitHub\fullpage-screenshot-extension\scratch"
    icons_dir = r"c:\GitHub\fullpage-screenshot-extension\icons"
    create_neon_lime_shutter_icon(scratch_dir, icons_dir)
    print("Generation complete!")
