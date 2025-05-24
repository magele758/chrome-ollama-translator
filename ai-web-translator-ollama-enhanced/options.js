// Ollama专用版本设置控制器
class OptionsController {
  constructor() {
    this.settings = null;
    this.defaultSettings = {
      ollamaUrl: 'http://localhost:11434/v1/chat/completions',
      model: 'qwen2.5:7b',
      targetLanguage: 'zh-CN',
      isEnabled: false,
      provider: 'ollama', // 固定为ollama
      concurrentLimit: 3,
      batchSize: 5,
      maxTextLength: 300,
      temperature: 0.1,
      maxTokens: 500,
      timeout: 30
    };
    this.init();
  }

  async init() {
    try {
      // 加载设置
      await this.loadSettings();

      // 初始化UI
      this.initializeUI();

      // 绑定事件
      this.bindEvents();

      // 更新UI状态
      this.updateStatus();
    } catch (error) {
      console.error('初始化失败:', error);
      this.showMessage('初始化失败: ' + error.message, 'error');
    }
  }

  async getSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        resolve(response || this.defaultSettings);
      });
    });
  }

  async loadSettings() {
    try {
      this.settings = await this.getSettings();
      // 确保provider始终为ollama
      this.settings.provider = 'ollama';
      console.log('加载的设置:', this.settings);
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.settings = this.defaultSettings;
      this.showMessage('加载设置失败，使用默认设置', 'warning');
    }
  }

  initializeUI() {
    try {
      // 基本设置
      document.getElementById('isEnabled').checked = this.settings.isEnabled || false;
      document.getElementById('targetLanguage').value = this.settings.targetLanguage || 'zh-CN';

      // Ollama设置
      document.getElementById('ollamaUrl').value = this.settings.ollamaUrl || 'http://localhost:11434/v1/chat/completions';
      document.getElementById('model').value = this.settings.model || 'qwen2.5:7b';

      // 性能设置
      this.setRangeValue('concurrentLimit', this.settings.concurrentLimit || 3);
      document.getElementById('batchSize').value = this.settings.batchSize || 5;
      document.getElementById('maxTextLength').value = this.settings.maxTextLength || 300;

      // AI模型参数
      this.setRangeValue('temperature', this.settings.temperature || 0.1);
      document.getElementById('maxTokens').value = this.settings.maxTokens || 500;
      document.getElementById('timeout').value = this.settings.timeout || 30;
    } catch (error) {
      console.error('UI初始化失败:', error);
      this.showMessage('UI初始化失败: ' + error.message, 'error');
    }
  }

  setRangeValue(id, value) {
    const rangeElement = document.getElementById(id);
    const valueElement = document.getElementById(id + 'Value');
    if (rangeElement && valueElement) {
      rangeElement.value = value;
      valueElement.textContent = value;
    }
  }

  bindEvents() {
    // 表单提交
    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveSettings();
    });

    // 测试连接
    document.getElementById('test-connection').addEventListener('click', () => {
      this.testConnection();
    });

    // 重置设置
    document.getElementById('reset-settings').addEventListener('click', () => {
      this.resetSettings();
    });

    // 导出设置
    document.getElementById('export-settings').addEventListener('click', (e) => {
      e.preventDefault();
      this.exportSettings();
    });

    // 导入设置
    document.getElementById('import-settings').addEventListener('click', (e) => {
      e.preventDefault();
      this.importSettings();
    });

    // 滑块事件
    this.bindRangeSlider('concurrentLimit');
    this.bindRangeSlider('temperature');
  }

  bindRangeSlider(id) {
    const slider = document.getElementById(id);
    const valueSpan = document.getElementById(id + 'Value');

    if (slider && valueSpan) {
      slider.addEventListener('input', (e) => {
        valueSpan.textContent = e.target.value;
      });
    }
  }

  collectFormData() {
    return {
      isEnabled: document.getElementById('isEnabled').checked,
      targetLanguage: document.getElementById('targetLanguage').value,
      provider: 'ollama', // 固定为ollama
      ollamaUrl: document.getElementById('ollamaUrl').value,
      model: document.getElementById('model').value.trim(), // 添加trim()确保去除空格
      concurrentLimit: parseInt(document.getElementById('concurrentLimit').value),
      batchSize: parseInt(document.getElementById('batchSize').value),
      maxTextLength: parseInt(document.getElementById('maxTextLength').value),
      temperature: parseFloat(document.getElementById('temperature').value),
      maxTokens: parseInt(document.getElementById('maxTokens').value),
      timeout: parseInt(document.getElementById('timeout').value)
    };
  }

  async saveSettings() {
    try {
      const settings = this.collectFormData();
      console.log('保存设置:', settings);

      // 验证必填字段
      if (!settings.model || settings.model === '') {
        this.showMessage('请输入模型名称，例如：qwen2.5:7b', 'warning');
        document.getElementById('model').focus();
        return;
      }

      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'saveSettings',
          settings: settings
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });

      this.settings = settings;
      this.showMessage('设置已保存', 'success');
      this.updateStatus();
    } catch (error) {
      console.error('Failed to save settings:', error);
      this.showMessage('保存设置失败: ' + error.message, 'error');
    }
  }

  async testConnection() {
    const testBtn = document.getElementById('test-connection');
    const originalText = testBtn.textContent;

    try {
      testBtn.classList.add('loading');
      testBtn.disabled = true;
      testBtn.textContent = '测试中...';

      const formData = this.collectFormData();

      // 验证必填字段
      if (!formData.model || formData.model.trim() === '') {
        throw new Error('请先输入模型名称，例如：qwen2.5:7b');
      }

      // 发送测试消息
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          {
            action: 'translate',
            text: 'Hello, this is a test message.',
            testMode: true,
            testSettings: formData
          },
          (response) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else if (response.error) {
              reject(new Error(response.error));
            } else {
              resolve(response);
            }
          }
        );
      });

      this.showMessage(`✅ 连接测试成功！\n模型：${formData.model}\n翻译结果：${response.translatedText}`, 'success');
    } catch (error) {
      this.showMessage(`❌ 连接测试失败：${error.message}\n\n💡 请检查：\n1. Ollama是否已启动 (ollama serve)\n2. 模型是否已安装 (ollama pull ${this.collectFormData().model})\n3. 模型名称是否正确`, 'error');
    } finally {
      testBtn.classList.remove('loading');
      testBtn.disabled = false;
      testBtn.textContent = originalText;
    }
  }

  async resetSettings() {
    if (!confirm('确定要重置所有设置吗？此操作不可撤销。')) {
      return;
    }

    try {
      // 清除所有存储的设置
      await new Promise((resolve) => {
        chrome.storage.sync.clear(() => {
          resolve();
        });
      });

      this.showMessage('设置已重置', 'success');

      // 重新加载页面
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      this.showMessage('重置失败: ' + error.message, 'error');
    }
  }

  exportSettings() {
    const settings = this.collectFormData();
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'ai-translator-ollama-settings.json';
    link.click();

    this.showMessage('设置已导出', 'info');
  }

  importSettings() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const settings = JSON.parse(e.target.result);

          // 验证设置格式
          if (typeof settings !== 'object') {
            throw new Error('无效的设置文件格式');
          }

          // 应用设置到表单
          this.applySettingsToForm(settings);
          this.showMessage('设置已导入，请检查后点击保存', 'info');
        } catch (error) {
          this.showMessage('导入失败: ' + error.message, 'error');
        }
      };
      reader.readAsText(file);
    };

    input.click();
  }

  applySettingsToForm(settings) {
    try {
      // 基本设置
      if (settings.isEnabled !== undefined) {
        document.getElementById('isEnabled').checked = settings.isEnabled;
      }
      if (settings.targetLanguage) {
        document.getElementById('targetLanguage').value = settings.targetLanguage;
      }

      // Ollama设置
      if (settings.ollamaUrl) {
        document.getElementById('ollamaUrl').value = settings.ollamaUrl;
      }
      if (settings.model) {
        document.getElementById('model').value = settings.model;
      }

      // 性能设置
      if (settings.concurrentLimit) {
        this.setRangeValue('concurrentLimit', settings.concurrentLimit);
      }
      if (settings.batchSize) {
        document.getElementById('batchSize').value = settings.batchSize;
      }
      if (settings.maxTextLength) {
        document.getElementById('maxTextLength').value = settings.maxTextLength;
      }

      // AI参数
      if (settings.temperature !== undefined) {
        this.setRangeValue('temperature', settings.temperature);
      }
      if (settings.maxTokens) {
        document.getElementById('maxTokens').value = settings.maxTokens;
      }
      if (settings.timeout) {
        document.getElementById('timeout').value = settings.timeout;
      }
    } catch (error) {
      console.error('应用设置失败:', error);
      this.showMessage('应用部分设置失败: ' + error.message, 'warning');
    }
  }

  updateStatus() {
    // 显示当前状态
    const model = document.getElementById('model').value;
    if (model) {
      console.log(`当前配置模型: ${model}`);
    }
  }

  showMessage(message, type = 'info') {
    const statusEl = document.getElementById('status-message');
    statusEl.innerHTML = message.replace(/\n/g, '<br>'); // 支持换行显示
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';

    // 自动隐藏
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, type === 'error' ? 8000 : 5000); // 错误消息显示更久

    // 滚动到消息位置
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController();
});