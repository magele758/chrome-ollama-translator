# AI Web Translator - Intelligent Web Page Translation Extension

A Chrome browser extension based on Large Language Models for real-time web page content translation.

## ✨ Features

- 🤖 **Multi-AI Provider Support**: OpenAI, Ollama local models, Custom APIs
- 🌐 **Real-time Web Translation**: Intelligently extract and translate web text content
- 🎯 **Precise Text Recognition**: Automatically filter scripts, styles, and other non-text content
- 💾 **Translation Cache**: Avoid redundant translations for improved efficiency
- 🔄 **One-click Restore**: Switch between translated and original content anytime
- 🎨 **Beautiful Interface**: Modern UI design with convenient floating button
- 📱 **Multi-language Support**: Support translation to various target languages
- ⚙️ **Flexible Configuration**: Rich personalization settings

## 🚀 Installation

### Developer Mode Installation

1. Download or clone this project
2. Open Chrome browser and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked"
5. Select the project folder
6. Extension installed successfully, icon will appear in the toolbar

### Package Installation

```bash
# Run packaging script
chmod +x package.sh
./package.sh

# Follow the script instructions to complete installation
```

## ⚙️ Configuration

### 1. Basic Settings

- **Enable Translation**: Must be enabled for the extension to work
- **Target Language**: Select the target language for translation

### 2. AI Provider Configuration

#### OpenAI Configuration
- **API Key**: Get from [OpenAI Platform](https://platform.openai.com/api-keys)
- **Model Selection**: Support GPT-3.5-turbo, GPT-4, etc.
- **API URL**: Default official address, can also configure third-party compatible APIs

#### Ollama Configuration (Local)
- **API URL**: Local Ollama service address (default: `http://localhost:11434/v1/chat/completions`)
- **Model Name**: Installed model name, e.g., `llama2:7b`, `qwen:7b`, etc.

#### Custom API Configuration
- **API URL**: Custom API full address
- **API Key**: Authentication key
- **Model Name**: Model name used by the API

### 3. Advanced Settings

- **Batch Size**: Number of text blocks to translate simultaneously (1-20)
- **Max Text Length**: Maximum characters per text block (50-2000)
- **Request Timeout**: API request timeout (5-60 seconds)

## 📖 Usage Guide

### Basic Usage

1. **Configure Provider**: First-time use requires configuring AI provider in settings
2. **Enable Function**: Check "Enable Translation"
3. **Translate Web Page**: Click floating button or use popup to translate
4. **Restore Original**: Click again to restore original content

### Quick Operations

- **Floating Button**: Green globe icon in the top right of web pages
  - Translate page
  - Restore original
  - Open settings
- **Extension Popup**: Click toolbar icon
  - Quick translate/restore
  - Switch target language
  - View status information

### Settings Import/Export

- **Export Settings**: Save configuration as JSON file (excluding API keys)
- **Import Settings**: Restore configuration from JSON file
- **Reset Settings**: Clear all configurations back to default

## 🛠️ Supported Website Types

- ✅ Standard HTML web pages
- ✅ Dynamically loaded content
- ✅ Text-format PDFs (displayed in browser)
- ⚠️ Images, videos, and other multimedia content not currently supported

## 🔧 Troubleshooting

### Common Issues

**1. Translation button not showing**
- Confirm translation function is enabled
- Check if page type is supported
- Try refreshing the page

**2. Translation fails**
- Check if API key is correct
- Confirm network connection is normal
- Verify API provider status

**3. Ollama connection fails**
- Confirm Ollama service is running
- Check if API address is correct
- Verify model is installed

### Test Connection

Click the "Test Connection" button on the settings page to verify API configuration.

## 📋 Technical Specifications

### File Structure
```
chrome-plugin/
├── manifest.json          # Extension configuration
├── background.js           # Background service script
├── content.js              # Content script
├── content.css            # Content styles
├── popup.html             # Popup page
├── popup.css              # Popup styles
├── popup.js               # Popup script
├── options.html           # Settings page
├── options.css            # Settings styles
├── options.js             # Settings script
├── icons/                 # Icon folder
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── package.sh             # Packaging script
```

### API Compatibility

The extension supports OpenAI Chat Completions API format:

```javascript
{
  "model": "model-name",
  "messages": [
    {"role": "system", "content": "system prompt"},
    {"role": "user", "content": "user input"}
  ],
  "temperature": 0.3,
  "max_tokens": 1000
}
```

## 🤝 Contributing

Issues and Pull Requests are welcome!

### Development Environment Setup

1. Clone the project locally
2. Load the extension in Chrome for debugging
3. Reload the extension after modifying code for testing

### Code Standards

- Use ES6+ syntax
- Keep code comments complete
- Follow existing code style

## 📄 License

MIT License - See LICENSE file for details

## 🆕 Changelog

### v1.0.0 (2024-12-19)
- 🎉 Initial release
- ✅ Support for OpenAI, Ollama, Custom APIs
- ✅ Implemented intelligent web text extraction and translation
- ✅ Modern UI interface
- ✅ Complete settings configuration system

## 📞 Support & Feedback

If you encounter problems or have feature suggestions:

1. Check the common issues section
2. Submit an Issue on GitHub
3. Provide detailed error information and reproduction steps

---

**Enjoy the convenience of intelligent translation!** 🚀