// 弹出窗口脚本
class PopupController {
  constructor() {
    this.settings = null;
    this.init();
  }

  async init() {
    // 获取设置
    await this.loadSettings();

    // 更新UI
    this.updateUI();

    // 绑定事件
    this.bindEvents();
  }

  async loadSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        this.settings = response;
        resolve();
      });
    });
  }

  updateUI() {
    const statusEl = document.getElementById('status');
    const providerEl = document.getElementById('provider');
    const enableToggle = document.getElementById('enable-toggle');
    const targetLanguage = document.getElementById('target-language');
    const translateBtn = document.getElementById('translate-btn');
    const restoreBtn = document.getElementById('restore-btn');

    // 更新状态显示
    if (this.settings.isEnabled) {
      statusEl.textContent = '已启用';
      statusEl.className = 'status-value status-enabled';
      translateBtn.disabled = false;
      restoreBtn.disabled = false;
    } else {
      statusEl.textContent = '未启用';
      statusEl.className = 'status-value status-disabled';
      translateBtn.disabled = true;
      restoreBtn.disabled = true;
    }

    // 更新服务商显示
    const providerNames = {
      'openai': 'OpenAI',
      'ollama': 'Ollama',
      'custom': '自定义'
    };
    providerEl.textContent = providerNames[this.settings.provider] || '未配置';

    // 更新控件状态
    enableToggle.checked = this.settings.isEnabled;
    targetLanguage.value = this.settings.targetLanguage;

    // 检查是否已配置API
    if (!this.settings.apiKey && this.settings.provider !== 'ollama') {
      translateBtn.title = '请先配置API密钥';
    } else {
      translateBtn.title = '';
    }
  }

  bindEvents() {
    // 启用/禁用切换
    document.getElementById('enable-toggle').addEventListener('change', async (e) => {
      this.settings.isEnabled = e.target.checked;
      await this.saveSettings();
      this.updateUI();
    });

    // 目标语言选择
    document.getElementById('target-language').addEventListener('change', async (e) => {
      this.settings.targetLanguage = e.target.value;
      await this.saveSettings();
    });

    // 翻译按钮
    document.getElementById('translate-btn').addEventListener('click', () => {
      this.translateCurrentPage();
    });

    // 恢复按钮
    document.getElementById('restore-btn').addEventListener('click', () => {
      this.restoreCurrentPage();
    });

    // 设置按钮
    document.getElementById('settings-btn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      window.close();
    });
  }

  async saveSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { action: 'saveSettings', settings: this.settings },
        (response) => {
          resolve();
        }
      );
    });
  }

  async translateCurrentPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await chrome.tabs.sendMessage(tab.id, { action: 'toggleTranslation' });

      // 显示成功消息
      this.showMessage('翻译请求已发送', 'success');

      // 延迟关闭弹窗
      setTimeout(() => {
        window.close();
      }, 1000);
    } catch (error) {
      console.error('Translation error:', error);
      this.showMessage('翻译失败: ' + error.message, 'error');
    }
  }

  async restoreCurrentPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await chrome.tabs.sendMessage(tab.id, { action: 'toggleTranslation' });

      this.showMessage('恢复请求已发送', 'success');

      setTimeout(() => {
        window.close();
      }, 1000);
    } catch (error) {
      console.error('Restore error:', error);
      this.showMessage('恢复失败: ' + error.message, 'error');
    }
  }

  showMessage(message, type = 'info') {
    // 创建临时消息显示
    const messageEl = document.createElement('div');
    messageEl.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      right: 10px;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 1000;
      text-align: center;
    `;

    if (type === 'success') {
      messageEl.style.backgroundColor = '#4CAF50';
      messageEl.style.color = 'white';
    } else if (type === 'error') {
      messageEl.style.backgroundColor = '#f44336';
      messageEl.style.color = 'white';
    } else {
      messageEl.style.backgroundColor = '#2196F3';
      messageEl.style.color = 'white';
    }

    messageEl.textContent = message;
    document.body.appendChild(messageEl);

    setTimeout(() => {
      if (messageEl.parentNode) {
        messageEl.remove();
      }
    }, 2000);
  }
}

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});