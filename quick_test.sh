#!/bin/bash

echo "🚀 快速测试 Ollama 连接状态"
echo "=========================="

# 检查 Ollama 服务状态
echo "1️⃣ 检查 Ollama 服务..."
if curl -s http://localhost:11434/ > /dev/null; then
    echo "   ✅ Ollama 服务运行正常"
else
    echo "   ❌ Ollama 服务未运行"
    echo "   💡 请运行: ./fix_ollama_cors.sh"
    exit 1
fi

# 检查 CORS 设置
echo "2️⃣ 测试 CORS 配置..."
CORS_TEST=$(curl -s -I -H "Origin: chrome-extension://test" http://localhost:11434/ | grep -i "access-control-allow-origin")
if [ -n "$CORS_TEST" ]; then
    echo "   ✅ CORS 已正确配置"
else
    echo "   ❌ CORS 配置异常"
    echo "   💡 请运行: ./fix_ollama_cors.sh"
fi

# 检查模型
echo "3️⃣ 检查可用模型..."
MODELS=$(curl -s http://localhost:11434/api/tags | jq -r '.models[]?.name' 2>/dev/null)
if [ -n "$MODELS" ]; then
    echo "   ✅ 可用模型:"
    echo "$MODELS" | while read -r model; do
        echo "      📦 $model"
    done
else
    echo "   ⚠️  无可用模型"
    echo "   💡 请安装: ollama pull qwen2.5:7b"
fi

# 测试翻译 API
echo "4️⃣ 测试翻译功能..."
API_RESPONSE=$(curl -s -w "%{http_code}" \
    -H "Content-Type: application/json" \
    -H "Origin: chrome-extension://test" \
    -d '{"model":"qwen2.5:7b","messages":[{"role":"user","content":"Hello"}],"stream":false}' \
    http://localhost:11434/v1/chat/completions \
    -o /tmp/test_response.json)

if [ "$API_RESPONSE" = "200" ]; then
    echo "   ✅ 翻译 API 工作正常"
    if [ -f /tmp/test_response.json ]; then
        CONTENT=$(cat /tmp/test_response.json | jq -r '.choices[0].message.content' 2>/dev/null || echo "解析失败")
        echo "   📄 测试响应: $CONTENT"
    fi
elif [ "$API_RESPONSE" = "404" ]; then
    echo "   ⚠️  模型未找到，请安装: ollama pull qwen2.5:7b"
else
    echo "   ❌ API 测试失败 (状态码: $API_RESPONSE)"
    if [ -f /tmp/test_response.json ]; then
        echo "   📄 错误内容: $(cat /tmp/test_response.json)"
    fi
fi

echo ""
echo "🎯 测试结果总结:"
if curl -s http://localhost:11434/ > /dev/null && [ -n "$CORS_TEST" ] && [ "$API_RESPONSE" = "200" ]; then
    echo "   ✅ 所有功能正常，Chrome 扩展应该可以正常工作！"
else
    echo "   ⚠️  发现问题，请运行修复脚本: ./fix_ollama_cors.sh"
fi

# 清理
rm -f /tmp/test_response.json

echo ""
echo "💡 如果扩展仍有问题："
echo "   1. 重新加载 Chrome 扩展"
echo "   2. 重启浏览器"
echo "   3. 检查扩展控制台错误信息"