# AI Web Translator - Ollama 本地版使用指南

🦙 **专为 Ollama 本地模型设计的网页翻译插件**

## 🚀 快速开始

### 1️⃣ 安装 Ollama
```bash
# macOS/Linux
curl -fsSL https://ollama.ai/install.sh | sh

# Windows
# 下载安装包：https://ollama.ai/download
```

### 2️⃣ 启动 Ollama 服务
```bash
ollama serve
```

### 3️⃣ 下载推荐模型
```bash
# 推荐：阿里千问2.5-7B（小巧快速）
ollama pull qwen2.5:7b

# 或者其他模型
ollama pull llama3.1:8b      # Meta Llama
ollama pull mistral:7b       # Mistral
ollama pull deepseek-coder   # 代码专用
```

### 4️⃣ 安装插件
1. 下载 `ai-web-translator-ollama.zip`
2. 解压文件
3. 打开 Chrome 浏览器
4. 进入 `chrome://extensions/`
5. 开启"开发者模式"
6. 点击"加载已解压的扩展程序"
7. 选择解压后的文件夹

### 5️⃣ 配置插件
1. 右键点击插件图标 → 选项
2. 输入模型名称：`qwen2.5:7b`
3. 选择目标语言（默认中文）
4. 启用翻译功能
5. 点击"测试连接"验证配置
6. 保存设置

## 🎯 使用方法

### 网页翻译
- **快速翻译**：选中文本后会自动显示翻译按钮
- **批量翻译**：点击插件图标 → 翻译整页
- **快捷键**：`Ctrl+Shift+T` 翻译选中文本

### 性能调优
- **并发数量**：建议设置为 2-5（根据电脑性能）
- **批处理大小**：建议 5-10
- **最大文本长度**：建议 200-400
- **温度值**：0.1（保守翻译）到 0.3（灵活翻译）

## 🔧 常见问题

### ❓ 连接失败
```bash
# 检查服务状态
ollama ps

# 重启服务
ollama serve

# 检查端口
curl http://localhost:11434/api/version
```

### ❓ 模型错误
```bash
# 查看已安装模型
ollama list

# 重新下载模型
ollama pull qwen2.5:7b
```

### ❓ 翻译质量
- 降低温度值（0.1-0.2）获得更准确翻译
- 选择更大的模型（如14B版本）提升质量
- 调整最大输出长度避免截断

## 📊 推荐模型配置

### 💻 低配置电脑（8GB RAM）
```
模型：qwen2.5:3b
并发：2
批处理：3
温度：0.1
```

### 🖥️ 中等配置（16GB RAM）
```
模型：qwen2.5:7b
并发：3
批处理：5
温度：0.2
```

### 🔥 高性能设备（32GB+ RAM）
```
模型：qwen2.5:14b 或 llama3.1:8b
并发：5
批处理：8
温度：0.3
```

## 🛠️ 高级设置

### 自定义提示词（开发者）
编辑 `background.js` 第 56 行的系统提示：
```javascript
content: `You are a professional translator. Translate the following text to ${settings.targetLanguage}. Only return the translated text, no explanations or additional content.`
```

### 模型切换
```bash
# 下载新模型
ollama pull llama3.1:8b

# 在插件设置中更改模型名称为：llama3.1:8b
```

## 📝 版本信息
- **版本**：v2.0.0 - Ollama Edition
- **兼容性**：Ollama 0.1.0+
- **推荐模型**：qwen2.5:7b, llama3.1:8b
- **系统要求**：8GB+ RAM，Chrome 88+

## 🔗 相关链接
- [Ollama 官网](https://ollama.ai)
- [模型库](https://ollama.ai/library)
- [GitHub Issues](https://github.com/ollama/ollama/issues)

## 📧 支持
遇到问题？检查：
1. Ollama 服务是否运行：`ollama ps`
2. 模型是否存在：`ollama list`
3. 插件控制台是否有错误（F12）
4. 网络连接是否正常

---
✨ **享受本地化、隐私安全的AI翻译体验！** ✨