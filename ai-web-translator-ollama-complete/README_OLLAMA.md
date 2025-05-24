# AI Web Translator - Ollama Edition

🦙 **专为 Ollama 本地模型设计的简化版网页翻译插件**

## ✨ 特点

- 🔒 **完全本地化** - 无需API密钥，数据不离开本机
- 🚀 **简化配置** - 去除复杂的多服务商配置，专注Ollama
- 🎯 **智能翻译** - 支持选中文本翻译和整页翻译
- ⚡ **高性能** - 可配置并发数量和批处理大小
- 🎨 **现代UI** - 美观的设置界面和翻译提示

## 🚀 快速开始

### 1. 安装 Ollama
```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

### 2. 启动服务并下载模型
```bash
# 启动Ollama服务
ollama serve

# 下载推荐模型（另开终端）
ollama pull qwen2.5:7b
```

### 3. 安装插件
1. 下载 `ai-web-translator-ollama-complete.zip`
2. 解压到任意文件夹
3. 打开 Chrome → `chrome://extensions/`
4. 开启"开发者模式"
5. 点击"加载已解压的扩展程序"
6. 选择解压后的文件夹

### 4. 配置插件
1. 右键插件图标 → "选项"
2. 输入模型名称：`qwen2.5:7b`
3. 启用翻译功能
4. 点击"测试连接"
5. 保存设置

## 🛠️ 故障排除

### 运行测试脚本
```bash
# 解压后进入文件夹
cd ai-web-translator-ollama
chmod +x test_ollama_setup.sh
./test_ollama_setup.sh
```

### 常见问题

**❓ 连接测试失败**
- 确保 Ollama 服务运行：`ollama ps`
- 检查模型是否安装：`ollama list`
- 重启服务：`ollama serve`

**❓ 模型名称不能为空**
- 在设置页面输入正确的模型名称，如：`qwen2.5:7b`
- 确保模型已下载：`ollama pull qwen2.5:7b`

**❓ 翻译速度慢**
- 降低并发数量（1-3）
- 减少批处理大小（3-5）
- 选择更小的模型（如 qwen2.5:3b）

## 📊 推荐配置

| 系统配置 | 推荐模型 | 并发数 | 批处理 | 温度 |
|---------|---------|--------|--------|------|
| 8GB RAM | qwen2.5:3b | 2 | 3 | 0.1 |
| 16GB RAM | qwen2.5:7b | 3 | 5 | 0.2 |
| 32GB+ RAM | qwen2.5:14b | 5 | 8 | 0.3 |

## 🎯 使用方法

- **选中翻译**：选择网页文本，点击翻译按钮
- **整页翻译**：点击插件图标 → "翻译此页面"
- **快捷键**：`Ctrl+Shift+T` 翻译选中文本
- **恢复原文**：再次点击翻译按钮或使用插件菜单

## 📁 文件说明

- `manifest.json` - 插件配置文件
- `background.js` - 后台翻译服务
- `content.js` - 网页内容处理
- `options.html/js/css` - 设置页面
- `popup.html/js/css` - 弹出菜单
- `OLLAMA_GUIDE.md` - 详细使用指南
- `test_ollama_setup.sh` - 配置检测脚本

## 🔗 相关链接

- [Ollama 官网](https://ollama.ai)
- [模型库](https://ollama.ai/library)
- [详细指南](OLLAMA_GUIDE.md)

## 📝 版本信息

- **版本**：v2.0.0 - Ollama Edition
- **更新日期**：2024年
- **兼容性**：Chrome 88+, Ollama 0.1.0+

---

💡 **提示**：首次使用建议运行 `test_ollama_setup.sh` 检测配置！