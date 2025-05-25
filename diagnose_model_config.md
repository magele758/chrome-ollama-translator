# 🔧 模型配置问题诊断指南

## 问题描述
添加了新模型，但无法在页面中使用进行翻译

## 🆕 v2.2.0 重要变更

### 配置系统重构
- **旧版本**: 全局配置Ollama URL + 模型名称
- **新版本**: 基于模型的配置，每个模型独立配置

### 新配置结构
```json
{
  "isEnabled": true,
  "activeModelId": "my-qwen-model",
  "models": {
    "my-qwen-model": {
      "name": "qwen2.5:7b",
      "displayName": "千问2.5 7B",
      "provider": "ollama",
      "apiUrl": "http://localhost:11434/v1/chat/completions",
      "apiKey": "",
      "supportsThinking": false,
      "supportsVision": false,
      "temperature": 0.1,
      "maxTokens": 500
    }
  }
}
```

## 🚨 常见问题及解决方案

### 1. 错误："请先在设置中配置并选择翻译模型"

**原因**:
- 未添加任何模型
- 或者已添加模型但未在"当前翻译模型"中选择

**解决步骤**:
```bash
1. 右键插件图标 → 选项
2. 在"AI模型配置"部分点击"添加模型"
3. 填写模型信息（见下方配置示例）
4. 保存模型
5. 在"当前翻译模型"下拉框中选择刚添加的模型
6. 点击"保存设置"
```

### 2. 模型配置示例

#### Ollama本地模型
```
模型名称: qwen2.5:7b
显示名称: 千问2.5 7B
服务提供商: Ollama (本地)
API地址: http://localhost:11434/v1/chat/completions
API密钥: (留空)
模型能力: 根据实际情况勾选
```

#### OpenAI模型
```
模型名称: gpt-4
显示名称: GPT-4
服务提供商: OpenAI
API地址: https://api.openai.com/v1/chat/completions
API密钥: sk-xxxxxxxxx
模型能力: 根据实际情况勾选
```

#### Claude模型（Anthropic）
```
模型名称: claude-3-5-sonnet-20241022
显示名称: Claude-3.5 Sonnet
服务提供商: Anthropic
API地址: https://api.anthropic.com/v1/messages
API密钥: sk-ant-xxxxxxxxx
模型能力: ✅ 支持Thinking, ✅ 支持Vision
```

### 3. 配置验证检查清单

- [ ] ✅ 已添加至少一个模型
- [ ] ✅ 模型名称正确（如qwen2.5:7b, gpt-4等）
- [ ] ✅ API地址格式正确
- [ ] ✅ API密钥正确（如需要）
- [ ] ✅ 在"当前翻译模型"中选择了模型
- [ ] ✅ 启用了翻译功能
- [ ] ✅ 点击了"保存设置"

### 4. 测试模型连接

在设置页面中：
1. 配置完模型后
2. 点击"测试当前模型"按钮
3. 查看是否显示成功消息
4. 如果失败，根据错误信息调整配置

### 5. 检查浏览器Console

按F12打开开发者工具，查看Console标签：

**正常日志示例**:
```
🔄 开始翻译请求...
🤖 使用模型: {name: "qwen2.5:7b", displayName: "千问2.5 7B", provider: "ollama"}
📤 发送请求到: http://localhost:11434/v1/chat/completions
✅ 翻译完成
```

**错误日志示例**:
```
❌ 未配置活动模型，请在设置中选择一个模型
❌ 活动模型 "xxx" 不存在，请重新配置
```

## 🔧 快速修复步骤

### 方法1: 重新配置（推荐）
```bash
1. chrome://extensions/ → 找到插件 → 点击"详细信息"
2. 点击"扩展程序选项"
3. 删除所有现有模型（如果有）
4. 点击"添加模型" → 按上述示例配置
5. 保存并测试
```

### 方法2: 导入预设配置
```bash
1. 创建配置文件（见下方JSON示例）
2. 在设置页面点击"导入设置"
3. 选择配置文件
4. 检查并保存
```

### 方法3: 重置插件
```bash
1. 设置页面 → 点击"重置设置"
2. 重新配置模型
3. 启用翻译功能
```

## 📄 预设配置文件模板

### Ollama配置
```json
{
  "isEnabled": true,
  "targetLanguage": "zh-CN",
  "activeModelId": "ollama-qwen",
  "concurrentLimit": 3,
  "batchSize": 5,
  "maxTextLength": 300,
  "timeout": 30,
  "showThinkingProcess": false,
  "enableImageUnderstanding": false,
  "imageProcessingMode": "hover",
  "imageMaxSize": 1024,
  "imageLanguage": "same",
  "models": {
    "ollama-qwen": {
      "name": "qwen2.5:7b",
      "displayName": "千问2.5 7B",
      "provider": "ollama",
      "apiUrl": "http://localhost:11434/v1/chat/completions",
      "apiKey": "",
      "supportsThinking": false,
      "supportsVision": false,
      "temperature": 0.1,
      "maxTokens": 500
    }
  }
}
```

### OpenAI配置
```json
{
  "isEnabled": true,
  "targetLanguage": "zh-CN",
  "activeModelId": "openai-gpt4",
  "models": {
    "openai-gpt4": {
      "name": "gpt-4",
      "displayName": "GPT-4",
      "provider": "openai",
      "apiUrl": "https://api.openai.com/v1/chat/completions",
      "apiKey": "你的OpenAI API密钥",
      "supportsThinking": false,
      "supportsVision": false,
      "temperature": 0.1,
      "maxTokens": 500
    }
  }
}
```

## 🆘 仍然无法解决？

### 检查插件版本
确保使用的是 v2.2.0 Enhanced Edition

### 重新安装插件
1. chrome://extensions/
2. 移除现有插件
3. 重新安装最新版本
4. 重新配置

### 获取帮助
1. 使用测试页面 `test_model_config.html` 进行诊断
2. 检查浏览器Console的详细错误信息
3. 确认API服务（如Ollama）正常运行
4. 验证网络连接和防火墙设置

---

**版本**: v2.2.0 Enhanced Edition
**更新时间**: 2024-12-25
**支持模型**: Ollama, OpenAI, Anthropic, 自定义API