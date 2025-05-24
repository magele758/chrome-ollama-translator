#!/usr/bin/env python3
"""
生成Chrome插件所需的不同尺寸图标
需要安装: pip install Pillow cairosvg
"""

import os
from PIL import Image, ImageDraw, ImageFont
import io

def create_icon(size):
    """创建指定尺寸的图标"""
    # 创建图像
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 计算尺寸
    center = size // 2
    radius = int(size * 0.47)

    # 绘制渐变背景圆形
    # 简化版本：使用纯色
    draw.ellipse([center-radius, center-radius, center+radius, center+radius],
                fill=(76, 175, 80, 255), outline=(46, 125, 50, 255), width=2)

    # 绘制地球轮廓
    earth_radius = int(radius * 0.75)
    draw.ellipse([center-earth_radius, center-earth_radius, center+earth_radius, center+earth_radius],
                fill=None, outline=(255, 255, 255, 255), width=max(1, size//64))

    # 绘制经纬线
    line_width = max(1, size//85)
    # 垂直椭圆
    draw.ellipse([center-earth_radius//2, center-earth_radius, center+earth_radius//2, center+earth_radius],
                fill=None, outline=(255, 255, 255, 255), width=line_width)
    # 水平椭圆
    draw.ellipse([center-earth_radius, center-earth_radius//2, center+earth_radius, center+earth_radius//2],
                fill=None, outline=(255, 255, 255, 255), width=line_width)

    # 绘制中心点
    center_dot_radius = max(2, size//43)
    draw.ellipse([center-center_dot_radius, center-center_dot_radius, center+center_dot_radius, center+center_dot_radius],
                fill=(255, 255, 255, 255))

    # 绘制AI文字
    if size >= 32:
        try:
            font_size = max(8, size//8)
            # 尝试使用系统字体
            try:
                font = ImageFont.truetype("Arial.ttf", font_size)
            except:
                try:
                    font = ImageFont.truetype("/System/Library/Fonts/Arial.ttf", font_size)
                except:
                    font = ImageFont.load_default()

            text = "AI"
            # 获取文字尺寸
            bbox = draw.textbbox((0, 0), text, font=font)
            text_width = bbox[2] - bbox[0]
            text_height = bbox[3] - bbox[1]

            # 计算文字位置
            text_x = center - text_width // 2
            text_y = center + radius - text_height - size//16

            draw.text((text_x, text_y), text, fill=(255, 255, 255, 255), font=font)
        except Exception as e:
            print(f"Warning: Could not add text to {size}x{size} icon: {e}")

    return img

def main():
    """生成所有尺寸的图标"""
    sizes = [16, 32, 48, 128]

    # 确保icons目录存在
    os.makedirs('icons', exist_ok=True)

    for size in sizes:
        print(f"Generating {size}x{size} icon...")
        icon = create_icon(size)
        icon.save(f'icons/icon{size}.png', 'PNG')
        print(f"Saved icons/icon{size}.png")

    print("All icons generated successfully!")

if __name__ == "__main__":
    main()