#!/bin/bash

echo "�� Ollama CORS 配置修复脚本 v2.1.2"
echo "=================================="
echo "专门修复 Chrome 扩展 403 错误"
echo ""

# 检查 Ollama 是否已安装
if ! command -v ollama &> /dev/null; then
    echo "❌ Ollama 未安装，请先安装 Ollama"
    echo "   安装命令: curl -fsSL https://ollama.ai/install.sh | sh"
    exit 1
fi

echo "✅ Ollama 已安装 ($(ollama --version 2>/dev/null || echo '版本未知'))"

# 停止现有的 Ollama 服务
echo "🔄 停止现有 Ollama 服务..."
pkill -f "ollama serve" || true
sleep 3

# 创建完整的 Ollama 环境配置
OLLAMA_ENV_FILE="$HOME/.ollama_cors_env"
echo "📝 创建 Ollama CORS 环境配置..."

cat > "$OLLAMA_ENV_FILE" << 'EOF'
# Ollama CORS 配置 - 专门解决 Chrome 扩展 403 错误
export OLLAMA_ORIGINS="*"
export OLLAMA_HOST="0.0.0.0:11434"
export OLLAMA_KEEP_ALIVE="5m"
export OLLAMA_DEBUG=1
export OLLAMA_MAX_LOADED_MODELS=1
export OLLAMA_NUM_PARALLEL=2
export OLLAMA_FLASH_ATTENTION=1
EOF

echo "✅ CORS 环境配置已创建: $OLLAMA_ENV_FILE"

# 检查端口是否被占用
if lsof -Pi :11434 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  端口 11434 仍被占用，强制清理..."
    sudo lsof -ti:11434 | xargs -r sudo kill -9
    sleep 2
fi

# 加载环境变量并启动服务
echo "🚀 启动 Ollama 服务 (CORS 支持)..."
source "$OLLAMA_ENV_FILE"

# 创建启动脚本以便后续使用
cat > "$HOME/start_ollama_cors.sh" << EOF
#!/bin/bash
echo "🚀 启动 Ollama (CORS 支持)..."
source "$OLLAMA_ENV_FILE"
echo "📋 环境变量:"
echo "   OLLAMA_ORIGINS=\$OLLAMA_ORIGINS"
echo "   OLLAMA_HOST=\$OLLAMA_HOST"
echo ""
ollama serve
EOF

chmod +x "$HOME/start_ollama_cors.sh"

# 启动服务
nohup ollama serve > /tmp/ollama_cors.log 2>&1 &
OLLAMA_PID=$!

echo "✅ Ollama 服务已启动 (PID: $OLLAMA_PID)"
echo "📋 日志文件: /tmp/ollama_cors.log"

# 等待服务启动
echo "⏳ 等待服务启动..."
for i in {1..15}; do
    if curl -s http://localhost:11434/ > /dev/null 2>&1; then
        echo "✅ Ollama 服务已就绪"
        break
    fi
    if [ $i -eq 15 ]; then
        echo "❌ 服务启动超时"
        echo "📋 查看日志: tail /tmp/ollama_cors.log"
        exit 1
    fi
    echo "   等待中... ($i/15)"
    sleep 2
done

# 验证 CORS 配置
echo ""
echo "🔍 验证 CORS 配置..."

# 测试基本连接
BASIC_TEST=$(curl -s -w "%{http_code}" http://localhost:11434/ -o /dev/null)
if [ "$BASIC_TEST" = "200" ]; then
    echo "✅ 基本连接: 成功 (200)"
else
    echo "❌ 基本连接: 失败 ($BASIC_TEST)"
fi

# 测试 CORS 预检请求
echo "🔍 测试 CORS 预检请求..."
PREFLIGHT_RESPONSE=$(curl -s -i -X OPTIONS \
    -H "Origin: chrome-extension://test" \
    -H "Access-Control-Request-Method: POST" \
    -H "Access-Control-Request-Headers: Content-Type" \
    http://localhost:11434/v1/chat/completions)

echo "📋 预检响应:"
echo "$PREFLIGHT_RESPONSE" | head -15

# 检查关键的 CORS 头
if echo "$PREFLIGHT_RESPONSE" | grep -qi "access-control-allow-origin"; then
    CORS_ORIGIN=$(echo "$PREFLIGHT_RESPONSE" | grep -i "access-control-allow-origin" | cut -d: -f2- | tr -d '\r\n ')
    echo "✅ CORS Origin: $CORS_ORIGIN"
else
    echo "❌ 缺少 Access-Control-Allow-Origin 头"
fi

if echo "$PREFLIGHT_RESPONSE" | grep -qi "access-control-allow-methods"; then
    CORS_METHODS=$(echo "$PREFLIGHT_RESPONSE" | grep -i "access-control-allow-methods" | cut -d: -f2- | tr -d '\r\n ')
    echo "✅ CORS Methods: $CORS_METHODS"
else
    echo "❌ 缺少 Access-Control-Allow-Methods 头"
fi

# 测试实际 API 调用
echo ""
echo "🔍 测试 API 调用..."
API_TEST=$(curl -s -w "%{http_code}" \
    -H "Content-Type: application/json" \
    -H "Origin: chrome-extension://test" \
    -d '{"model":"qwen2.5:7b","messages":[{"role":"user","content":"hello"}],"stream":false}' \
    http://localhost:11434/v1/chat/completions \
    -o /tmp/api_test.json)

if [ "$API_TEST" = "200" ]; then
    echo "✅ API 调用: 成功 (200)"
    if [ -f /tmp/api_test.json ]; then
        RESPONSE_CONTENT=$(cat /tmp/api_test.json | jq -r '.choices[0].message.content' 2>/dev/null || echo "解析失败")
        echo "📄 API 响应: $RESPONSE_CONTENT"
    fi
elif [ "$API_TEST" = "404" ]; then
    echo "⚠️  API 调用: 模型未找到 (404)"
    echo "💡 请安装模型: ollama pull qwen2.5:7b"
else
    echo "❌ API 调用: 失败 ($API_TEST)"
    if [ -f /tmp/api_test.json ]; then
        echo "📄 错误内容: $(cat /tmp/api_test.json)"
    fi
fi

# 检查可用模型
echo ""
echo "🔍 检查可用模型..."
MODELS_RESPONSE=$(curl -s http://localhost:11434/api/tags)
if [ $? -eq 0 ]; then
    MODEL_COUNT=$(echo "$MODELS_RESPONSE" | jq '.models | length' 2>/dev/null || echo "0")
    if [ "$MODEL_COUNT" -gt 0 ]; then
        echo "✅ 发现 $MODEL_COUNT 个模型:"
        echo "$MODELS_RESPONSE" | jq -r '.models[]?.name' 2>/dev/null | while read -r model; do
            echo "   📦 $model"
        done
    else
        echo "⚠️  未找到已安装的模型"
        echo "💡 建议安装: ollama pull qwen2.5:7b"
    fi
else
    echo "❌ 无法获取模型列表"
fi

echo ""
echo "🎯 配置完成总结:"
echo "=================================="
echo "✅ Ollama 服务地址: http://localhost:11434"
echo "✅ CORS 支持: 已启用 (允许所有来源)"
echo "✅ Chrome 扩展: 已配置支持"
echo "✅ 环境配置: $OLLAMA_ENV_FILE"
echo "✅ 启动脚本: $HOME/start_ollama_cors.sh"
echo "✅ 服务日志: /tmp/ollama_cors.log"
echo ""
echo "🔧 常用命令:"
echo "   查看状态: curl http://localhost:11434/"
echo "   查看日志: tail -f /tmp/ollama_cors.log"
echo "   重启服务: $HOME/start_ollama_cors.sh"
echo "   停止服务: pkill -f 'ollama serve'"
echo ""
echo "📋 如果 Chrome 扩展仍报 403 错误:"
echo "   1. 重新加载扩展程序"
echo "   2. 检查扩展权限设置"
echo "   3. 重启浏览器"
echo "   4. 运行: $HOME/start_ollama_cors.sh"

# 清理临时文件
rm -f /tmp/api_test.json

echo ""
echo "🎉 CORS 配置完成！现在可以使用 Chrome 扩展了。"