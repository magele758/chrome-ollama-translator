#!/bin/bash

echo "🦙 AI Web Translator - Ollama 配置检测工具"
echo "============================================"
echo

# 检查Ollama是否安装
echo "1️⃣ 检查Ollama安装..."
if command -v ollama &> /dev/null; then
    echo "✅ Ollama 已安装"
    ollama --version
else
    echo "❌ Ollama 未安装"
    echo "📝 安装方法: curl -fsSL https://ollama.ai/install.sh | sh"
    exit 1
fi

echo

# 检查Ollama服务状态
echo "2️⃣ 检查Ollama服务状态..."
if curl -s http://localhost:11434/api/version &> /dev/null; then
    echo "✅ Ollama 服务运行正常"
    VERSION=$(curl -s http://localhost:11434/api/version | python3 -c "import sys, json; print('版本:', json.load(sys.stdin)['version'])" 2>/dev/null || echo "无法获取版本信息")
    echo "$VERSION"
else
    echo "❌ Ollama 服务未运行"
    echo "📝 启动方法: ollama serve"
    echo
    echo "🔄 尝试自动启动..."
    ollama serve &
    sleep 3
    if curl -s http://localhost:11434/api/version &> /dev/null; then
        echo "✅ 服务已启动"
    else
        echo "❌ 自动启动失败，请手动运行: ollama serve"
        exit 1
    fi
fi

echo

# 检查已安装模型
echo "3️⃣ 检查已安装模型..."
MODELS=$(ollama list 2>/dev/null)
if [ $? -eq 0 ]; then
    echo "✅ 已安装模型："
    echo "$MODELS"

    # 检查推荐模型
    echo
    echo "🎯 推荐模型检查："
    if echo "$MODELS" | grep -q "qwen2.5:7b"; then
        echo "✅ qwen2.5:7b (推荐用于翻译)"
    else
        echo "💡 qwen2.5:7b 未安装 - 推荐用于翻译"
        echo "   安装命令: ollama pull qwen2.5:7b"
    fi

    if echo "$MODELS" | grep -q "llama3.1:8b"; then
        echo "✅ llama3.1:8b (高质量翻译)"
    else
        echo "💡 llama3.1:8b 未安装 - 高质量翻译选择"
        echo "   安装命令: ollama pull llama3.1:8b"
    fi
else
    echo "❌ 无法获取模型列表"
    echo "📝 下载推荐模型: ollama pull qwen2.5:7b"
fi

echo

# 测试API连接
echo "4️⃣ 测试API连接..."
TEST_RESPONSE=$(curl -s -X POST http://localhost:11434/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen2.5:7b",
    "messages": [{"role": "user", "content": "Hello"}],
    "max_tokens": 10
  }' 2>/dev/null)

if [ $? -eq 0 ] && echo "$TEST_RESPONSE" | grep -q "choices"; then
    echo "✅ API连接测试成功"
    RESPONSE_TEXT=$(echo "$TEST_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['choices'][0]['message']['content'])" 2>/dev/null || echo "解析响应失败")
    echo "📝 测试响应: $RESPONSE_TEXT"
else
    echo "❌ API连接测试失败"
    if echo "$TEST_RESPONSE" | grep -q "model"; then
        echo "💡 请确保已安装 qwen2.5:7b 模型"
        echo "   安装命令: ollama pull qwen2.5:7b"
    else
        echo "💡 请检查Ollama服务状态和API端点"
    fi
fi

echo

# 插件配置建议
echo "5️⃣ 插件配置建议..."
MEMORY_GB=$(free -g 2>/dev/null | awk '/^Mem:/{print $2}' || sysctl -n hw.memsize 2>/dev/null | awk '{print int($1/1024/1024/1024)}' || echo "未知")

echo "💻 系统内存: ${MEMORY_GB}GB"

if [ "$MEMORY_GB" != "未知" ] && [ "$MEMORY_GB" -ge 16 ]; then
    echo "🚀 推荐配置（高性能）："
    echo "   模型: qwen2.5:7b 或 llama3.1:8b"
    echo "   并发: 3-5"
    echo "   批处理: 5-8"
    echo "   温度: 0.2"
elif [ "$MEMORY_GB" != "未知" ] && [ "$MEMORY_GB" -ge 8 ]; then
    echo "🖥️ 推荐配置（标准）："
    echo "   模型: qwen2.5:7b"
    echo "   并发: 2-3"
    echo "   批处理: 3-5"
    echo "   温度: 0.1"
else
    echo "📱 推荐配置（节省内存）："
    echo "   模型: qwen2.5:3b"
    echo "   并发: 1-2"
    echo "   批处理: 3"
    echo "   温度: 0.1"
fi

echo
echo "🎉 配置检测完成！"
echo "📚 详细使用指南请查看: OLLAMA_GUIDE.md"
echo "🔧 插件配置地址: chrome://extensions/ → AI Web Translator → 详细信息 → 扩展程序选项"