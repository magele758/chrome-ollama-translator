// 选项页面脚本
class OptionsController {
  constructor() {
    this.settings = null;
    this.defaultSettings = {
      apiUrl: 'https://api.openai.com/v1/chat/completions',
      apiKey: '',
      model: 'gpt-3.5-turbo',
      targetLanguage: 'zh-CN',
      isEnabled: false,
      provider: 'openai',
      ollamaUrl: 'http://localhost:11434/v1/chat/completions',
      concurrentLimit: 3,
      batchSize: 5,
      maxTextLength: 500,
      temperature: 0.3,
      maxTokens: 1000,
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

      // 服务商设置
      document.getElementById('provider').value = this.settings.provider || 'openai';

      // 模型和API设置 - 使用统一的字段
      document.getElementById('apiKey').value = this.settings.apiKey || '';
      document.getElementById('apiUrl').value = this.settings.apiUrl || 'https://api.openai.com/v1/chat/completions';
      document.getElementById('model').value = this.settings.model || 'gpt-3.5-turbo';

      // Ollama特定设置
      document.getElementById('ollamaUrl').value = this.settings.ollamaUrl || 'http://localhost:11434/v1/chat/completions';
      document.getElementById('ollamaModel').value = this.settings.model || 'llama2:7b';

      // 自定义API设置
      document.getElementById('customUrl').value = this.settings.apiUrl || '';
      document.getElementById('customApiKey').value = this.settings.apiKey || '';
      document.getElementById('customModel').value = this.settings.model || '';

      // 性能设置
      this.setRangeValue('concurrentLimit', this.settings.concurrentLimit || 3);
      document.getElementById('batchSize').value = this.settings.batchSize || 5;
      document.getElementById('maxTextLength').value = this.settings.maxTextLength || 500;

      // AI模型参数
      this.setRangeValue('temperature', this.settings.temperature || 0.3);
      document.getElementById('maxTokens').value = this.settings.maxTokens || 1000;
      document.getElementById('timeout').value = this.settings.timeout || 30;

      // 更新服务商特定UI
      this.updateProviderSettings();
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

  updateProviderSettings() {
    const provider = document.getElementById('provider').value;

    // 隐藏所有服务商设置
    document.getElementById('openai-settings').style.display = 'none';
    document.getElementById('ollama-settings').style.display = 'none';
    document.getElementById('custom-settings').style.display = 'none';

    // 显示选中的服务商设置
    document.getElementById(`${provider}-settings`).style.display = 'block';

    // 根据服务商同步模型字段
    if (provider === 'ollama') {
      const ollamaModel = document.getElementById('ollamaModel').value;
      if (ollamaModel) {
        document.getElementById('model').value = ollamaModel;
      }
    } else if (provider === 'custom') {
      const customModel = document.getElementById('customModel').value;
      if (customModel) {
        document.getElementById('model').value = customModel;
      }
      const customUrl = document.getElementById('customUrl').value;
      if (customUrl) {
        document.getElementById('apiUrl').value = customUrl;
      }
      const customApiKey = document.getElementById('customApiKey').value;
      if (customApiKey) {
        document.getElementById('apiKey').value = customApiKey;
      }
    }
  }

  bindEvents() {
    // 服务商选择变化
    document.getElementById('provider').addEventListener('change', () => {
      this.updateProviderSettings();
    });

    // 模型字段同步
    document.getElementById('ollamaModel').addEventListener('input', (e) => {
      if (document.getElementById('provider').value === 'ollama') {
        document.getElementById('model').value = e.target.value;
      }
    });

    document.getElementById('customModel').addEventListener('input', (e) => {
      if (document.getElementById('provider').value === 'custom') {
        document.getElementById('model').value = e.target.value;
      }
    });

    document.getElementById('customUrl').addEventListener('input', (e) => {
      if (document.getElementById('provider').value === 'custom') {
        document.getElementById('apiUrl').value = e.target.value;
      }
    });

    document.getElementById('customApiKey').addEventListener('input', (e) => {
      if (document.getElementById('provider').value === 'custom') {
        document.getElementById('apiKey').value = e.target.value;
      }
    });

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
    const provider = document.getElementById('provider').value;

    return {
      isEnabled: document.getElementById('isEnabled').checked,
      targetLanguage: document.getElementById('targetLanguage').value,
      provider: provider,
      apiUrl: document.getElementById('apiUrl').value,
      apiKey: document.getElementById('apiKey').value,
      model: document.getElementById('model').value,
      ollamaUrl: document.getElementById('ollamaUrl').value,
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
      if (formData.provider !== 'ollama' && !formData.apiKey) {
        throw new Error('API密钥不能为空');
      }

      if (!formData.model) {
        throw new Error('模型名称不能为空');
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

      this.showMessage('连接测试成功！翻译结果: ' + response.translatedText, 'success');
    } catch (error) {
      this.showMessage('连接测试失败: ' + error.message, 'error');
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

    // 移除敏感信息
    const exportData = { ...settings };
    delete exportData.apiKey;

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'ai-translator-settings.json';
    link.click();

    this.showMessage('设置已导出（不包含API密钥）', 'info');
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
      if (settings.provider) {
        document.getElementById('provider').value = settings.provider;
        this.updateProviderSettings();
      }

      // API设置
      if (settings.apiUrl) {
        document.getElementById('apiUrl').value = settings.apiUrl;
      }
      if (settings.model) {
        document.getElementById('model').value = settings.model;
        // 同步到对应的服务商字段
        if (settings.provider === 'ollama') {
          document.getElementById('ollamaModel').value = settings.model;
        } else if (settings.provider === 'custom') {
          document.getElementById('customModel').value = settings.model;
        }
      }
      if (settings.ollamaUrl) {
        document.getElementById('ollamaUrl').value = settings.ollamaUrl;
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
    // 可以添加状态更新逻辑
    console.log('设置状态已更新');
  }

  showMessage(message, type = 'info') {
    const statusEl = document.getElementById('status-message');
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';

    // 自动隐藏
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 5000);

    // 滚动到消息位置
    statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController();
});