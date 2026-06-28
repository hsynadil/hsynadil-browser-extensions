import os
from PIL import Image, ImageDraw

def create_icon_design_1(output_dir):
    # Design 1: Minimalist Camera with Neon Lime Lens and Viewfinder Brackets
    # Canvas size 512x512
    size = 512
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    
    # Outer Bento Card background
    # Rounded rectangle representing the icon body
    card_margin = 32
    card_rect = [card_margin, card_margin, size - card_margin, size - card_margin]
    card_radius = 90
    
    # Draw card background (#0c0c0c)
    draw.rounded_rectangle(card_rect, radius=card_radius, fill=(12, 12, 12, 255))
    
    # Draw card border (#222222)
    border_width = 8
    draw.rounded_rectangle(card_rect, radius=card_radius, outline=(34, 34, 34, 255), width=border_width)
    
    # Viewfinder corners (white, 12px stroke)
    vf_margin = 100
    vf_len = 45
    vf_w = 10
    white = (255, 255, 255, 255)
    neon_lime = (204, 255, 0, 255)
    
    # Top-Left corner
    draw.line([vf_margin, vf_margin, vf_margin + vf_len, vf_margin], fill=white, width=vf_w)
    draw.line([vf_margin, vf_margin, vf_margin, vf_margin + vf_len], fill=white, width=vf_w)
    
    # Top-Right corner
    draw.line([size - vf_margin, vf_margin, size - vf_margin - vf_len, vf_margin], fill=white, width=vf_w)
    draw.line([size - vf_margin, vf_margin, size - vf_margin, vf_margin + vf_len], fill=white, width=vf_w)
    
    # Bottom-Left corner
    draw.line([vf_margin, size - vf_margin, vf_margin + vf_len, size - vf_margin], fill=white, width=vf_w)
    draw.line([vf_margin, size - vf_margin, vf_margin, size - vf_margin - vf_len], fill=white, width=vf_w)
    
    # Bottom-Right corner
    draw.line([size - vf_margin, size - vf_margin, size - vf_margin - vf_len, size - vf_margin], fill=white, width=vf_w)
    draw.line([size - vf_margin, size - vf_margin, size - vf_margin, size - vf_margin - vf_len], fill=white, width=vf_w)
    
    # Camera Body (white outline)
    cam_w = 190
    cam_h = 120
    cam_x1 = (size - cam_w) // 2
    cam_y1 = (size - cam_h) // 2 + 10
    cam_x2 = cam_x1 + cam_w
    cam_y2 = cam_y1 + cam_h
    
    # Camera top button
    btn_w = 40
    btn_h = 14
    btn_x1 = size // 2 - btn_w // 2
    btn_y1 = cam_y1 - btn_h
    btn_x2 = btn_x1 + btn_w
    btn_y2 = cam_y1
    
    draw.rounded_rectangle([btn_x1, btn_y1, btn_x2, btn_y2], radius=4, fill=white)
    draw.rounded_rectangle([cam_x1, cam_y1, cam_x2, cam_y2], radius=18, outline=white, width=10)
    
    # Camera Lens (Neon Lime outer ring, dark center)
    lens_cx = size // 2
    lens_cy = (cam_y1 + cam_y2) // 2
    lens_r = 38
    draw.ellipse([lens_cx - lens_r, lens_cy - lens_r, lens_cx + lens_r, lens_cy + lens_r], outline=neon_lime, width=10)
    
    # Small neon-lime flash dot
    flash_cx = cam_x2 - 35
    flash_cy = cam_y1 + 30
    flash_r = 7
    draw.ellipse([flash_cx - flash_r, flash_cy - flash_r, flash_cx + flash_r, flash_cy + flash_r], fill=neon_lime)

    # Save sizes
    save_resized_icons(im, output_dir, "design1")


def create_icon_design_2(output_dir):
    # Design 2: Full Page Browser capture (Browser frame + neon-lime scan line + viewfinder brackets)
    size = 512
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    
    # Outer Bento Card background
    card_margin = 32
    card_rect = [card_margin, card_margin, size - card_margin, size - card_margin]
    card_radius = 90
    draw.rounded_rectangle(card_rect, radius=card_radius, fill=(12, 12, 12, 255))
    draw.rounded_rectangle(card_rect, radius=card_radius, outline=(34, 34, 34, 255), width=8)
    
    white = (255, 255, 255, 255)
    muted_white = (200, 200, 200, 255)
    neon_lime = (204, 255, 0, 255)
    neon_lime_glow = (204, 255, 0, 40)
    
    # Viewfinder corners
    vf_margin = 90
    vf_len = 40
    vf_w = 8
    
    # Top-Left corner
    draw.line([vf_margin, vf_margin, vf_margin + vf_len, vf_margin], fill=muted_white, width=vf_w)
    draw.line([vf_margin, vf_margin, vf_margin, vf_margin + vf_len], fill=muted_white, width=vf_w)
    
    # Top-Right corner
    draw.line([size - vf_margin, vf_margin, size - vf_margin - vf_len, vf_margin], fill=muted_white, width=vf_w)
    draw.line([size - vf_margin, vf_margin, size - vf_margin, vf_margin + vf_len], fill=muted_white, width=vf_w)
    
    # Bottom-Left corner
    draw.line([vf_margin, size - vf_margin, vf_margin + vf_len, size - vf_margin], fill=muted_white, width=vf_w)
    draw.line([vf_margin, size - vf_margin, vf_margin, size - vf_margin - vf_len], fill=muted_white, width=vf_w)
    
    # Bottom-Right corner
    draw.line([size - vf_margin, size - vf_margin, size - vf_margin - vf_len, size - vf_margin], fill=muted_white, width=vf_w)
    draw.line([size - vf_margin, size - vf_margin, size - vf_margin, size - vf_margin - vf_len], fill=muted_white, width=vf_w)
    
    # Central Browser/Webpage Frame (Vertical Rounded Rect)
    web_w = 170
    web_h = 270
    web_x1 = (size - web_w) // 2
    web_y1 = (size - web_h) // 2
    web_x2 = web_x1 + web_w
    web_y2 = web_y1 + web_h
    
    # Page boundary outline
    draw.rounded_rectangle([web_x1, web_y1, web_x2, web_y2], radius=16, outline=white, width=8)
    
    # Webpage Header bar line
    hdr_y = web_y1 + 35
    draw.line([web_x1, hdr_y, web_x2, hdr_y], fill=white, width=6)
    
    # Webpage mockup content lines (Bento style grid blocks inside)
    # Draw simple bento boxes inside the page mockup
    content_color = (80, 80, 80, 255)
    
    # Top box
    draw.rounded_rectangle([web_x1 + 18, hdr_y + 18, web_x2 - 18, hdr_y + 68], radius=6, fill=content_color)
    
    # Mid-left box
    draw.rounded_rectangle([web_x1 + 18, hdr_y + 82, web_x1 + 76, hdr_y + 142], radius=6, fill=content_color)
    # Mid-right box
    draw.rounded_rectangle([web_x1 + 88, hdr_y + 82, web_x2 - 18, hdr_y + 142], radius=6, fill=content_color)
    
    # Bottom box
    draw.rounded_rectangle([web_x1 + 18, hdr_y + 156, web_x2 - 18, hdr_y + 206], radius=6, fill=content_color)

    # Neon scanning line running across the browser page horizontally
    scan_y = size // 2 + 10
    scan_thickness = 12
    scan_glow_thickness = 24
    
    # Scanning glow
    draw.line([web_x1 - 35, scan_y, web_x2 + 35, scan_y], fill=neon_lime_glow, width=scan_glow_thickness)
    # Core scanning line
    draw.line([web_x1 - 30, scan_y, web_x2 + 30, scan_y], fill=neon_lime, width=scan_thickness)
    
    save_resized_icons(im, output_dir, "design2")


def create_icon_design_3(output_dir):
    # Design 3: Ultra Minimalist Shutter / Aperture (circular geometric layout)
    size = 512
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    
    card_margin = 32
    card_rect = [card_margin, card_margin, size - card_margin, size - card_margin]
    card_radius = 90
    draw.rounded_rectangle(card_rect, radius=card_radius, fill=(12, 12, 12, 255))
    draw.rounded_rectangle(card_rect, radius=card_radius, outline=(34, 34, 34, 255), width=8)
    
    white = (255, 255, 255, 255)
    neon_lime = (204, 255, 0, 255)
    
    # Draw a stylized modern shutter lens
    cx, cy = size // 2, size // 2
    r_outer = 130
    r_inner = 50
    
    # Outer ring
    draw.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=white, width=10)
    
    # Inner solid neon core
    draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], fill=neon_lime)
    
    # Shutter blades (minimal lines radiating outward)
    import math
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
        
        draw.line([x1, y1, x2, y2], fill=white, width=8)
        
    save_resized_icons(im, output_dir, "design3")


def save_resized_icons(img, output_dir, prefix):
    # Ensure directory exists
    os.makedirs(output_dir, exist_ok=True)
    
    # Save the original high-res design
    img.save(os.path.join(output_dir, f"{prefix}_512.png"))
    
    # Downscale and save
    for size in [16, 48, 128]:
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        resized.save(os.path.join(output_dir, f"{prefix}_{size}.png"))
        print(f"Saved {prefix}_{size}.png")

if __name__ == "__main__":
    out_dir = r"c:\GitHub\fullpage-screenshot-extension\scratch"
    create_icon_design_1(out_dir)
    create_icon_design_2(out_dir)
    create_icon_design_3(out_dir)
    print("All designs created successfully!")
