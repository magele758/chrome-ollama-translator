#!/bin/bash

# Ollama状态检查脚本
echo "🔍 正在检查Ollama服务状态..."
echo "=================================="

# 检查Ollama是否安装
echo "1. 检查Ollama安装状态..."
if command -v ollama &> /dev/null; then
    echo "✅ Ollama已安装"
    ollama --version
else
    echo "❌ Ollama未安装"
    echo "💡 安装命令: curl -fsSL https://ollama.ai/install.sh | sh"
    exit 1
fi

echo ""

# 检查Ollama服务是否运行
echo "2. 检查Ollama服务状态..."
if pgrep -f "ollama" > /dev/null; then
    echo "✅ Ollama服务正在运行"
else
    echo "❌ Ollama服务未运行"
    echo "💡 启动命令: ollama serve"
    echo "💡 或后台运行: nohup ollama serve > ollama.log 2>&1 &"
fi

echo ""

# 检查端口是否监听
echo "3. 检查端口11434..."
if lsof -i :11434 &> /dev/null; then
    echo "✅ 端口11434正在监听"
else
    echo "❌ 端口11434未监听"
    echo "💡 可能原因:"
    echo "   - Ollama服务未启动"
    echo "   - 端口被其他程序占用"
    echo "   - 防火墙阻止了端口"
fi

echo ""

# 测试HTTP连接
echo "4. 测试Ollama API连接..."
if curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
    echo "✅ Ollama API连接正常"
else
    echo "❌ 无法连接到Ollama API"
    echo "💡 请检查:"
    echo "   - ollama serve 是否正在运行"
    echo "   - 防火墙设置"
    echo "   - 网络配置"
fi

echo ""

# 列出已安装的模型
echo "5. 检查已安装的模型..."
if command -v ollama &> /dev/null; then
    models=$(ollama list 2>/dev/null)
    if [ $? -eq 0 ] && [ -n "$models" ]; then
        echo "✅ 已安装的模型:"
        echo "$models"
    else
        echo "❌ 未找到已安装的模型"
        echo "💡 推荐安装:"
        echo "   ollama pull qwen:7b     # 中文友好"
        echo "   ollama pull llama2:7b   # 英文通用"
        echo "   ollama pull codellama   # 代码处理"
    fi
else
    echo "❌ 无法检查模型列表"
fi

echo ""

# 测试Chat API
echo "6. 测试Chat Completions API..."
api_url="http://localhost:11434/v1/chat/completions"

# 首先检查基础连接
if curl -s "$api_url" > /dev/null 2>&1; then
    echo "✅ Chat API端点可访问"

    # 获取第一个可用模型进行测试
    first_model=$(ollama list 2>/dev/null | awk 'NR==2 {print $1}' | cut -d':' -f1)
    if [ -n "$first_model" ]; then
        echo "🧪 使用模型 '$first_model' 进行测试..."

        test_response=$(curl -s -X POST "$api_url" \
            -H "Content-Type: application/json" \
            -d "{
                \"model\": \"$first_model\",
                \"messages\": [{\"role\": \"user\", \"content\": \"Hello\"}],
                \"max_tokens\": 10
            }" 2>/dev/null)

        if echo "$test_response" | jq -e '.choices[0].message.content' > /dev/null 2>&1; then
            echo "✅ Chat API测试成功"
            echo "📄 响应: $(echo "$test_response" | jq -r '.choices[0].message.content')"
        else
            echo "❌ Chat API测试失败"
            echo "📄 响应: $test_response"
        fi
    else
        echo "⚠️  无可用模型进行测试"
    fi
else
    echo "❌ Chat API端点不可访问"
    echo "💡 可能原因:"
    echo "   - Ollama版本过旧，不支持OpenAI兼容API"
    echo "   - 需要更新Ollama版本"
fi

echo ""
echo "=================================="
echo "🎯 插件配置建议:"
echo "   服务商: Ollama (本地)"
echo "   API URL: http://localhost:11434/v1/chat/completions"
echo "   模型名称: (选择上面列出的任一模型)"
echo "   API Key: (留空)"
echo ""

# 给出下一步建议
if ! pgrep -f "ollama" > /dev/null; then
    echo "🚀 下一步:"
    echo "1. 启动Ollama服务: ollama serve"
    echo "2. 下载模型: ollama pull qwen:7b"
    echo "3. 重新测试插件"
fi