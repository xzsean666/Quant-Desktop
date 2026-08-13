import os
import struct
import math
import zlib

def create_bmp_24bit(width, height, pixel_func, filepath):
    row_bytes = (width * 3 + 3) & ~3
    image_size = row_bytes * height
    file_size = 54 + image_size

    bmp_header = struct.pack('<2sIHHI', b'BM', file_size, 0, 0, 54)
    dib_header = struct.pack('<IIIHHIIIIII', 40, width, height, 1, 24, 0, image_size, 2835, 2835, 0, 0)

    pixel_data = bytearray()
    for y in range(height):
        row = bytearray()
        actual_y = height - 1 - y
        for x in range(width):
            r, g, b = pixel_func(x, actual_y, width, height)
            row.extend([b, g, r])
        padding = row_bytes - (width * 3)
        row.extend([0] * padding)
        pixel_data.extend(row)

    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'wb') as f:
        f.write(bmp_header)
        f.write(dib_header)
        f.write(pixel_data)
    print(f"Generated BMP: {filepath} ({width}x{height})")

def sidebar_pixel_func(x, y, w, h):
    t = y / h
    base_r = int(9 + t * 12)
    base_g = int(13 + t * 20)
    base_b = int(22 + t * 35)

    if x % 24 == 0 or y % 24 == 0:
        base_r = min(255, base_r + 6)
        base_g = min(255, base_g + 10)
        base_b = min(255, base_b + 18)

    if 30 <= x <= 38 and 180 <= y <= 240:
        return (16, 185, 129) if x in [33, 34] or (200 <= y <= 230) else (base_r, base_g, base_b)
    if 50 <= x <= 58 and 150 <= y <= 220:
        return (6, 182, 212) if x in [53, 54] or (165 <= y <= 205) else (base_r, base_g, base_b)
    if 70 <= x <= 78 and 130 <= y <= 190:
        return (59, 130, 246) if x in [73, 74] or (140 <= y <= 180) else (base_r, base_g, base_b)
    if 90 <= x <= 98 and 100 <= y <= 170:
        return (99, 102, 241) if x in [93, 94] or (115 <= y <= 155) else (base_r, base_g, base_b)

    dx = x - 82
    dy = y - 55
    dist = math.sqrt(dx*dx + dy*dy)
    if dist < 22:
        if dist > 18:
            return (56, 189, 248)
        elif abs(dx) < 6 and abs(dy) < 14:
            return (255, 255, 255)

    return (base_r, base_g, base_b)

def header_pixel_func(x, y, w, h):
    t = y / h
    r = int(15 + t * 10)
    g = int(23 + t * 12)
    b = int(42 + t * 15)

    if y == h - 1 or y == h - 2:
        return (14, 165, 233)

    if x > w - 40:
        dx = x - (w - 20)
        dy = y - 28
        if math.sqrt(dx*dx + dy*dy) < 12:
            return (56, 189, 248)

    return (r, g, b)

def create_png_bytes(width, height):
    # Generates a modern high-resolution 256x256 RGBA PNG icon
    raw_scanlines = bytearray()
    for y in range(height):
        raw_scanlines.append(0) # Filter type 0 (None)
        for x in range(width):
            dx = x - width / 2
            dy = y - height / 2
            dist = math.sqrt(dx*dx + dy*dy)
            max_r = width * 0.44

            if dist < max_r:
                # Rounded square background or glowing circle
                if dist > max_r - 8:
                    # Glowing Cyan border
                    raw_scanlines.extend([56, 189, 248, 255])
                elif abs(dx) < 24 and abs(dy) < 60:
                    # White vertical stem of Quant Q/Logo
                    raw_scanlines.extend([255, 255, 255, 255])
                elif 10 < dx < 45 and 10 < dy < 45:
                    # Diagonal tail of Q
                    raw_scanlines.extend([14, 165, 233, 255])
                else:
                    # Gradient slate background (#0f172a to #0284c7)
                    t = (y / height)
                    r = int(11 + t * 5)
                    g = int(17 + t * 115)
                    b = int(32 + t * 167)
                    raw_scanlines.extend([r, g, b, 255])
            else:
                raw_scanlines.extend([0, 0, 0, 0]) # Transparent

    def make_chunk(tag, data):
        length = len(data)
        crc = zlib.crc32(tag + data) & 0xffffffff
        return struct.pack('>I4s', length, tag) + data + struct.pack('>I', crc)

    png_header = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_chunk = make_chunk(b'IHDR', ihdr_data)
    
    compressed = zlib.compress(bytes(raw_scanlines), 9)
    idat_chunk = make_chunk(b'IDAT', compressed)
    iend_chunk = make_chunk(b'IEND', b'')

    return png_header + ihdr_chunk + idat_chunk + iend_chunk

def create_ico_256(filepath):
    # 256x256 PNG data embedded in ICO container
    png_data = create_png_bytes(256, 256)
    
    # ICO Header: Reserved(0), Type(1 for ICO), Count(1)
    ico_header = struct.pack('<HHH', 0, 1, 1)
    
    # Directory entry: Width(0 for 256), Height(0 for 256), Colors(0), Reserved(0), Planes(1), BPP(32), Size, Offset
    data_size = len(png_data)
    offset = 6 + 16
    dir_entry = struct.pack('<BBBBHHII', 0, 0, 0, 0, 1, 32, data_size, offset)

    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'wb') as f:
        f.write(ico_header)
        f.write(dir_entry)
        f.write(png_data)
    print(f"Generated 256x256 ICO: {filepath} ({data_size} bytes)")

def main():
    target_dir = os.path.abspath("apps/desktop/build")
    os.makedirs(target_dir, exist_ok=True)
    
    create_bmp_24bit(164, 314, sidebar_pixel_func, os.path.join(target_dir, "installerSidebar.bmp"))
    create_bmp_24bit(164, 314, sidebar_pixel_func, os.path.join(target_dir, "uninstallerSidebar.bmp"))
    create_bmp_24bit(150, 57, header_pixel_func, os.path.join(target_dir, "installerHeader.bmp"))
    
    create_ico_256(os.path.join(target_dir, "icon.ico"))
    
    print("All NSIS installer visual assets (256x256 ICO + 24bit BMP) generated successfully.")

if __name__ == "__main__":
    main()
