#!/bin/bash

# Chrome插件打包脚本
echo "🚀 开始打包AI Web Translator Chrome插件..."

# 创建打包目录
PACKAGE_DIR="ai-web-translator"
if [ -d "$PACKAGE_DIR" ]; then
    rm -rf "$PACKAGE_DIR"
fi
mkdir "$PACKAGE_DIR"

# 复制必要文件
echo "📂 复制插件文件..."
cp manifest.json "$PACKAGE_DIR/"
cp background.js "$PACKAGE_DIR/"
cp content.js "$PACKAGE_DIR/"
cp content.css "$PACKAGE_DIR/"
cp popup.html "$PACKAGE_DIR/"
cp popup.css "$PACKAGE_DIR/"
cp popup.js "$PACKAGE_DIR/"
cp options.html "$PACKAGE_DIR/"
cp options.css "$PACKAGE_DIR/"
cp options.js "$PACKAGE_DIR/"

# 复制图标文件夹（如果存在）
if [ -d "icons" ]; then
    cp -r icons "$PACKAGE_DIR/"
    echo "✅ 图标文件已复制"
else
    echo "⚠️  警告: icons目录不存在，请手动添加图标文件"
    mkdir "$PACKAGE_DIR/icons"
    echo "   需要的图标文件："
    echo "   - icons/icon16.png"
    echo "   - icons/icon32.png"
    echo "   - icons/icon48.png"
    echo "   - icons/icon128.png"
fi

# 创建zip包（可选）
if command -v zip &> /dev/null; then
    echo "📦 创建zip包..."
    zip -r "${PACKAGE_DIR}.zip" "$PACKAGE_DIR"
    echo "✅ 已创建 ${PACKAGE_DIR}.zip"
fi

echo ""
echo "🎉 打包完成！"
echo ""
echo "📋 安装说明："
echo "1. 打开Chrome浏览器"
echo "2. 访问 chrome://extensions/"
echo "3. 开启"开发者模式""
echo "4. 点击"加载已解压的扩展程序""
echo "5. 选择 $PACKAGE_DIR 文件夹"
echo ""
echo "🔧 配置说明："
echo "1. 点击插件图标打开弹窗"
echo "2. 点击"设置"配置AI服务商"
echo "3. 输入API密钥和选择模型"
echo "4. 启用翻译功能"
echo ""

# 检查文件完整性
echo "📋 文件检查："
REQUIRED_FILES=(
    "manifest.json"
    "background.js"
    "content.js"
    "content.css"
    "popup.html"
    "popup.css"
    "popup.js"
    "options.html"
    "options.css"
    "options.js"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$PACKAGE_DIR/$file" ]; then
        echo "✅ $file"
    else
        echo "❌ $file - 缺失"
    fi
done

echo ""
echo "🎯 插件功能："
echo "- ✅ 支持OpenAI、Ollama、自定义API"
echo "- ✅ 实时网页翻译"
echo "- ✅ 多语言支持"
echo "- ✅ 智能文本提取"
echo "- ✅ 翻译结果缓存"
echo "- ✅ 一键恢复原文"
echo "- ✅ 浮动翻译按钮"