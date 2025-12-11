#!/bin/bash
# 创建图标文件

mkdir -p icons

# 创建192x192图标
echo '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192">
  <rect width="192" height="192" fill="#6a11cb"/>
  <text x="96" y="110" font-family="Arial" font-size="80" fill="white" text-anchor="middle">T</text>
</svg>' > icons/icon-192.svg

# 创建512x512图标  
echo '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="#6a11cb"/>
  <text x="256" y="300" font-family="Arial" font-size="200" fill="white" text-anchor="middle">T</text>
</svg>' > icons/icon-512.svg

echo "✅ 图标文件已创建在 icons/ 文件夹"