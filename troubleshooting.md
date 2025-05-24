# 🚨 403 Forbidden 错误排除指南

## 快速诊断清单

### ✅ 步骤1: 检查API密钥

**OpenAI用户：**
- [ ] API密钥格式正确 (以 `sk-` 开头)
- [ ] 密钥复制时没有多余空格
- [ ] 账户余额充足 (至少$5)
- [ ] 密钥权限包含 "API usage"

**检查方法：**
1. 访问：https://platform.openai.com/api-keys
2. 重新生成一个新的API密钥
3. 确保账户已绑定付费方式

### ✅ 步骤2: 验证API配置

**在插件设置页面：**
- [ ] 选择正确的服务商 (OpenAI/Ollama/自定义)
- [ ] API URL地址正确
- [ ] 模型名称支持 (如 gpt-3.5-turbo)
- [ ] 点击"测试连接"验证

**常见URL错误：**
- ❌ `https://api.openai.com/v1/chat/completion` (缺少s)
- ✅ `https://api.openai.com/v1/chat/completions` (正确)

### ✅ 步骤3: 查看控制台日志

1. 打开Chrome开发者工具 (F12)
2. 切换到 "Console" 标签
3. 尝试翻译并查看错误信息
4. 查找以下关键信息：
   - 📤 发送请求到: [URL]
   - 📥 响应状态: [状态码]
   - ❌ 错误详情: [具体错误]

### ✅ 步骤4: 地区访问检查

**OpenAI地区限制：**
某些国家/地区可能无法直接访问OpenAI API

**解决方案：**
- 使用VPN连接到支持的地区
- 使用第三方OpenAI兼容API
- 使用本地Ollama模型

## 🔧 具体解决方案

### 方案A: OpenAI API问题

```bash
# 1. 测试API密钥 (在终端运行)
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer YOUR_API_KEY"

# 如果返回403，说明密钥或账户有问题
```

**常见403原因：**
1. **账户余额不足** - 需要充值至少$5
2. **API密钥过期** - 重新生成新密钥
3. **地区限制** - 使用VPN或代理
4. **账户未验证** - 完成手机号验证

### 方案B: 使用Ollama本地模型

如果OpenAI API有问题，建议切换到本地Ollama：

```bash
# 1. 安装Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# 2. 下载模型
ollama pull llama2:7b
# 或者
ollama pull qwen:7b

# 3. 启动服务
ollama serve
```

**插件配置：**
- 服务商：选择 "Ollama (本地)"
- API URL: `http://localhost:11434/v1/chat/completions`
- 模型名称: `llama2:7b` 或其他已安装模型
- API Key: 留空

### 方案C: 使用第三方API

**推荐的OpenAI兼容API：**
1. **Azure OpenAI**
2. **Claude API (Anthropic)**
3. **国内AI服务商** (如智谱AI、百度文心等)

**配置方法：**
- 服务商：选择 "自定义"
- API URL: 第三方提供的完整URL
- API Key: 第三方提供的密钥
- 模型名称: 第三方支持的模型

## 🚀 重新打包和测试

更新代码后需要重新打包：

```bash
# 1. 重新打包
./package.sh

# 2. 重新加载插件
# 在Chrome扩展页面点击插件的"重新加载"按钮

# 3. 测试翻译功能
# 打开任意网页，点击浮动翻译按钮
```

## 📞 获取帮助

如果问题仍然存在，请提供以下信息：

1. **使用的AI服务商** (OpenAI/Ollama/自定义)
2. **完整的错误信息** (来自Chrome控制台)
3. **API密钥前几位字符** (用于验证格式)
4. **账户状态** (余额、地区等)
5. **网络环境** (是否使用代理/VPN)

**联系方式：**
- GitHub Issues
- 插件设置页面的反馈链接

## 💡 预防措施

**避免常见错误：**
1. ✅ 定期检查账户余额
2. ✅ 妥善保管API密钥
3. ✅ 使用环境变量存储敏感信息
4. ✅ 监控API使用量和成本
5. ✅ 准备备用的API服务商