// AI Web Translator v2.2.0 - 增强版设置控制器
class EnhancedOptionsController {
  constructor() {
    this.settings = null;
    this.models = new Map(); // 存储所有配置的模型
    this.editingModelId = null; // 当前编辑的模型ID

    // 默认设置
    this.defaultSettings = {
      // 基本设置
      isEnabled: false,
      targetLanguage: 'zh-CN',
      glossary: [],
      activeModelId: '', // 当前使用的模型ID

      // 性能设置
      concurrentLimit: 3,
      batchSize: 5,
      maxTextLength: 300,
      timeout: 30,

      // 高级功能
      showThinkingProcess: false,
      enableImageUnderstanding: false,
      imageProcessingMode: 'hover',
      imageMaxSize: 1024,
      imageLanguage: 'same',

      // 模型配置
      models: {} // 存储所有模型配置
    };

    // 预设模型模板
    this.modelTemplates = {
      'qwen2.5:7b': {
        name: 'qwen2.5:7b',
        displayName: '千问2.5 7B',
        provider: 'ollama',
        apiUrl: 'http://localhost:11434/v1/chat/completions',
        apiKey: '',
        supportsThinking: false,
        supportsVision: false,
        temperature: 0.1,
        maxTokens: 500
      },
      'qwen2.5:14b': {
        name: 'qwen2.5:14b',
        displayName: '千问2.5 14B',
        provider: 'ollama',
        apiUrl: 'http://localhost:11434/v1/chat/completions',
        apiKey: '',
        supportsThinking: false,
        supportsVision: false,
        temperature: 0.1,
        maxTokens: 500
      },
      'llava:7b': {
        name: 'llava:7b',
        displayName: 'LLaVA 7B (多模态)',
        provider: 'ollama',
        apiUrl: 'http://localhost:11434/v1/chat/completions',
        apiKey: '',
        supportsThinking: false,
        supportsVision: true,
        temperature: 0.1,
        maxTokens: 500
      },
      'gpt-4': {
        name: 'gpt-4',
        displayName: 'GPT-4',
        provider: 'openai',
        apiUrl: 'https://api.openai.com/v1/chat/completions',
        apiKey: '',
        supportsThinking: false,
        supportsVision: false,
        temperature: 0.1,
        maxTokens: 500
      },
      'gpt-4-vision-preview': {
        name: 'gpt-4-vision-preview',
        displayName: 'GPT-4 Vision',
        provider: 'openai',
        apiUrl: 'https://api.openai.com/v1/chat/completions',
        apiKey: '',
        supportsThinking: false,
        supportsVision: true,
        temperature: 0.1,
        maxTokens: 500
      },
      'claude-3-5-sonnet-20241022': {
        name: 'claude-3-5-sonnet-20241022',
        displayName: 'Claude-3.5 Sonnet (Thinking)',
        provider: 'anthropic',
        apiUrl: 'https://api.anthropic.com/v1/messages',
        apiKey: '',
        supportsThinking: true,
        supportsVision: true,
        temperature: 0.1,
        maxTokens: 500
      },
      'o1-preview': {
        name: 'o1-preview',
        displayName: 'OpenAI o1-preview (Thinking)',
        provider: 'openai',
        apiUrl: 'https://api.openai.com/v1/chat/completions',
        apiKey: '',
        supportsThinking: true,
        supportsVision: false,
        temperature: 0.1,
        maxTokens: 500
      }
    };

    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      this.initializeUI();
      this.bindEvents();
      this.loadModels();
      this.updateActiveModelSelect();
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
      console.log('已加载设置:', this.settings);

      // 加载模型配置
      if (this.settings.models) {
        Object.entries(this.settings.models).forEach(([id, modelConfig]) => {
          this.models.set(id, modelConfig);
        });
      }

      // 如果没有任何模型，添加一个默认的Ollama模型
      if (this.models.size === 0) {
        this.addDefaultModel();
      }
    } catch (error) {
      console.error('加载设置失败:', error);
      this.settings = this.defaultSettings;
      this.addDefaultModel();
    }
  }

  addDefaultModel() {
    const defaultModelId = 'default-qwen';
    const defaultModel = {
      ...this.modelTemplates['qwen2.5:7b'],
      id: defaultModelId
    };
    this.models.set(defaultModelId, defaultModel);
    this.settings.activeModelId = defaultModelId;
  }

  initializeUI() {
    try {
      // 基本设置
      document.getElementById('isEnabled').checked = this.settings.isEnabled || false;
      document.getElementById('targetLanguage').value = this.settings.targetLanguage || 'zh-CN';
      const glossaryEl = document.getElementById('glossary');
      if (glossaryEl) glossaryEl.value = this.formatGlossary(this.settings.glossary);

      // 性能设置
      this.setRangeValue('concurrentLimit', this.settings.concurrentLimit || 3);
      document.getElementById('batchSize').value = this.settings.batchSize || 5;
      document.getElementById('maxTextLength').value = this.settings.maxTextLength || 300;
      document.getElementById('timeout').value = this.settings.timeout || 30;

      // 高级功能
      document.getElementById('showThinkingProcess').checked = this.settings.showThinkingProcess || false;
      document.getElementById('enableImageUnderstanding').checked = this.settings.enableImageUnderstanding || false;
      document.getElementById('imageProcessingMode').value = this.settings.imageProcessingMode || 'hover';
      document.getElementById('imageMaxSize').value = this.settings.imageMaxSize || 1024;
      document.getElementById('imageLanguage').value = this.settings.imageLanguage || 'same';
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
      this.testCurrentModel();
    });

    // 重置设置
    document.getElementById('reset-settings').addEventListener('click', () => {
      this.resetSettings();
    });

    // 导出/导入设置
    document.getElementById('export-settings').addEventListener('click', (e) => {
      e.preventDefault();
      this.exportSettings();
    });

    document.getElementById('import-settings').addEventListener('click', (e) => {
      e.preventDefault();
      this.importSettings();
    });

    // 添加模型
    document.getElementById('add-model').addEventListener('click', () => {
      this.showModelModal();
    });

    // 当前模型选择
    document.getElementById('activeModel').addEventListener('change', (e) => {
      this.settings.activeModelId = e.target.value;
    });

    // 模型配置弹窗事件
    this.bindModalEvents();

    // 滑块事件
    this.bindRangeSlider('concurrentLimit');
    this.bindRangeSlider('modelTemperature');
  }

  bindModalEvents() {
    const modal = document.getElementById('model-config-modal');
    const closeBtn = document.getElementById('close-modal');
    const cancelBtn = document.getElementById('cancel-model');
    const saveBtn = document.getElementById('save-model');

    // 关闭弹窗
    [closeBtn, cancelBtn].forEach(btn => {
      btn.addEventListener('click', () => {
        this.hideModelModal();
      });
    });

    // 点击背景关闭
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        this.hideModelModal();
      }
    });

    // 保存模型
    saveBtn.addEventListener('click', () => {
      this.saveModel();
    });

    // 服务商选择变化时更新默认API地址
    document.getElementById('modelProvider').addEventListener('change', (e) => {
      this.updateApiUrlByProvider(e.target.value);
    });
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

  // 加载并显示模型列表
  loadModels() {
    const modelsList = document.getElementById('models-list');

    if (this.models.size === 0) {
      modelsList.innerHTML = '<div class="empty-models">暂无配置的模型，点击"添加模型"开始配置</div>';
      return;
    }

    modelsList.innerHTML = '';

    this.models.forEach((model, id) => {
      const modelElement = this.createModelElement(id, model);
      modelsList.appendChild(modelElement);
    });
  }

  createModelElement(id, model) {
    const div = document.createElement('div');
    div.className = 'model-item';
    div.dataset.modelId = id;

    const capabilities = [];
    if (model.supportsThinking) capabilities.push('<span class="capability-badge thinking">🧠 Thinking</span>');
    if (model.supportsVision) capabilities.push('<span class="capability-badge vision">👁️ Vision</span>');

    const providerEmoji = {
      'ollama': '🦙',
      'openai': '🤖',
      'anthropic': '🎭',
      'custom': '⚙️'
    };

    div.innerHTML = `
      <div class="model-item-header">
        <div>
          <div class="model-name">${model.name}</div>
          <div class="model-display-name">${model.displayName || model.name}</div>
          <div class="model-capabilities">${capabilities.join('')}</div>
          <div class="model-provider">
            ${providerEmoji[model.provider] || '⚙️'} ${model.provider.toUpperCase()}
          </div>
        </div>
        <div class="model-actions">
          <button type="button" class="btn btn-secondary btn-xs" onclick="optionsController.editModel('${id}')">
            编辑
          </button>
          <button type="button" class="btn btn-danger btn-xs" onclick="optionsController.deleteModel('${id}')">
            删除
          </button>
        </div>
      </div>
    `;

    return div;
  }

  // 更新当前模型选择器
  updateActiveModelSelect() {
    const select = document.getElementById('activeModel');
    select.innerHTML = '<option value="">请选择模型</option>';

    this.models.forEach((model, id) => {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = `${model.displayName || model.name} (${model.provider})`;
      if (id === this.settings.activeModelId) {
        option.selected = true;
      }
      select.appendChild(option);
    });
  }

  // 显示模型配置弹窗
  showModelModal(modelId = null) {
    this.editingModelId = modelId;
    const modal = document.getElementById('model-config-modal');
    const title = document.getElementById('modal-title');

    if (modelId) {
      title.textContent = '编辑模型配置';
      this.fillModelForm(this.models.get(modelId));
    } else {
      title.textContent = '添加新模型';
      this.clearModelForm();
    }

    modal.style.display = 'flex';
  }

  hideModelModal() {
    document.getElementById('model-config-modal').style.display = 'none';
    this.editingModelId = null;
  }

  fillModelForm(model) {
    document.getElementById('modelName').value = model.name || '';
    document.getElementById('modelDisplayName').value = model.displayName || '';
    document.getElementById('modelProvider').value = model.provider || 'ollama';
    document.getElementById('modelApiUrl').value = model.apiUrl || '';
    document.getElementById('modelApiKey').value = model.apiKey || '';
    document.getElementById('modelSupportsThinking').checked = model.supportsThinking || false;
    document.getElementById('modelSupportsVision').checked = model.supportsVision || false;
    this.setRangeValue('modelTemperature', model.temperature || 0.1);
    document.getElementById('modelMaxTokens').value = model.maxTokens || 500;
  }

  clearModelForm() {
    document.getElementById('modelName').value = '';
    document.getElementById('modelDisplayName').value = '';
    document.getElementById('modelProvider').value = 'ollama';
    document.getElementById('modelApiUrl').value = 'http://localhost:11434/v1/chat/completions';
    document.getElementById('modelApiKey').value = '';
    document.getElementById('modelSupportsThinking').checked = false;
    document.getElementById('modelSupportsVision').checked = false;
    this.setRangeValue('modelTemperature', 0.1);
    document.getElementById('modelMaxTokens').value = 500;
  }

  updateApiUrlByProvider(provider) {
    const apiUrlField = document.getElementById('modelApiUrl');
    const defaultUrls = {
      'ollama': 'http://localhost:11434/v1/chat/completions',
      'openai': 'https://api.openai.com/v1/chat/completions',
      'anthropic': 'https://api.anthropic.com/v1/messages',
      'custom': ''
    };

    if (!apiUrlField.value || Object.values(defaultUrls).includes(apiUrlField.value)) {
      apiUrlField.value = defaultUrls[provider] || '';
    }
  }

  // 保存模型配置
  saveModel() {
    const modelData = {
      name: document.getElementById('modelName').value.trim(),
      displayName: document.getElementById('modelDisplayName').value.trim(),
      provider: document.getElementById('modelProvider').value,
      apiUrl: document.getElementById('modelApiUrl').value.trim(),
      apiKey: document.getElementById('modelApiKey').value.trim(),
      supportsThinking: document.getElementById('modelSupportsThinking').checked,
      supportsVision: document.getElementById('modelSupportsVision').checked,
      temperature: parseFloat(document.getElementById('modelTemperature').value),
      maxTokens: parseInt(document.getElementById('modelMaxTokens').value)
    };

    // 验证必填字段
    if (!modelData.name) {
      this.showMessage('请输入模型名称', 'warning');
      return;
    }

    if (!modelData.apiUrl) {
      this.showMessage('请输入API地址', 'warning');
      return;
    }

    // 生成模型ID
    const modelId = this.editingModelId || this.generateModelId(modelData.name);

    // 保存模型
    this.models.set(modelId, { ...modelData, id: modelId });

    // 如果是第一个模型或当前没有活动模型，设为活动模型
    if (!this.settings.activeModelId || this.models.size === 1) {
      this.settings.activeModelId = modelId;
    }

    // 更新界面
    this.loadModels();
    this.updateActiveModelSelect();
    this.hideModelModal();

    this.showMessage('模型配置已保存', 'success');
  }

  generateModelId(modelName) {
    const base = modelName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    let id = base;
    let counter = 1;

    while (this.models.has(id)) {
      id = `${base}-${counter}`;
      counter++;
    }

    return id;
  }

  // 编辑模型
  editModel(modelId) {
    this.showModelModal(modelId);
  }

  // 删除模型
  deleteModel(modelId) {
    const model = this.models.get(modelId);
    if (!model) return;

    if (confirm(`确定要删除模型 "${model.displayName || model.name}" 吗？`)) {
      this.models.delete(modelId);

      // 如果删除的是当前活动模型，清空选择
      if (this.settings.activeModelId === modelId) {
        this.settings.activeModelId = '';
      }

      this.loadModels();
      this.updateActiveModelSelect();
      this.showMessage('模型已删除', 'info');
    }
  }

  formatGlossary(glossary) {
    const entries = globalThis.BatchTranslator?.normalizeGlossary
      ? globalThis.BatchTranslator.normalizeGlossary(glossary)
      : (Array.isArray(glossary) ? glossary : []);
    return entries
      .filter((entry) => entry && entry.source && entry.target)
      .slice(0, 50)
      .map((entry) => `${entry.source} => ${entry.target}`)
      .join('\n');
  }

  readGlossary() {
    const raw = document.getElementById('glossary')?.value || '';
    if (globalThis.BatchTranslator?.normalizeGlossary) {
      return globalThis.BatchTranslator.normalizeGlossary(raw);
    }
    return this.formatGlossary(raw).split('\n').filter(Boolean).map((line) => {
      const arrow = line.indexOf('=>');
      return {
        source: line.slice(0, arrow).trim(),
        target: line.slice(arrow + 2).trim()
      };
    }).filter((entry) => entry.source && entry.target).slice(0, 50);
  }

  // 收集表单数据
  collectFormData() {
    const modelsData = {};
    this.models.forEach((model, id) => {
      modelsData[id] = model;
    });

    return {
      // 基本设置
      isEnabled: document.getElementById('isEnabled').checked,
      targetLanguage: document.getElementById('targetLanguage').value,
      glossary: this.readGlossary(),
      activeModelId: document.getElementById('activeModel').value,

      // 性能设置
      concurrentLimit: parseInt(document.getElementById('concurrentLimit').value),
      batchSize: parseInt(document.getElementById('batchSize').value),
      maxTextLength: parseInt(document.getElementById('maxTextLength').value),
      timeout: parseInt(document.getElementById('timeout').value),

      // 高级功能
      showThinkingProcess: document.getElementById('showThinkingProcess').checked,
      enableImageUnderstanding: document.getElementById('enableImageUnderstanding').checked,
      imageProcessingMode: document.getElementById('imageProcessingMode').value,
      imageMaxSize: parseInt(document.getElementById('imageMaxSize').value),
      imageLanguage: document.getElementById('imageLanguage').value,

      // 模型配置
      models: modelsData
    };
  }

  // 保存设置
  async saveSettings() {
    try {
      const settings = this.collectFormData();

      // 验证
      if (settings.isEnabled && !settings.activeModelId) {
        this.showMessage('启用翻译功能时必须选择一个活动模型', 'warning');
        return;
      }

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
    } catch (error) {
      console.error('保存设置失败:', error);
      this.showMessage('保存设置失败: ' + error.message, 'error');
    }
  }

  // 测试当前模型
  async testCurrentModel() {
    const activeModelId = document.getElementById('activeModel').value;
    if (!activeModelId) {
      this.showMessage('请先选择要测试的模型', 'warning');
      return;
    }

    const model = this.models.get(activeModelId);
    if (!model) {
      this.showMessage('选择的模型配置不存在', 'error');
      return;
    }

    const testBtn = document.getElementById('test-connection');
    const originalText = testBtn.textContent;

    try {
      testBtn.classList.add('loading');
      testBtn.disabled = true;
      testBtn.textContent = '测试中...';

      // 构造测试设置
      const testSettings = this.buildTestSettings(model);

      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          {
            action: 'translate',
            text: 'Hello, this is a test message.',
            testMode: true,
            testSettings: testSettings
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

      this.showMessage(`✅ 模型测试成功！\n模型：${model.displayName || model.name}\n翻译结果：${response.translatedText || response}`, 'success');
    } catch (error) {
      this.showMessage(`❌ 模型测试失败：${error.message}\n\n💡 请检查模型配置是否正确`, 'error');
    } finally {
      testBtn.classList.remove('loading');
      testBtn.disabled = false;
      testBtn.textContent = originalText;
    }
  }

  buildTestSettings(model) {
    return {
      provider: model.provider,
      model: model.name,
      apiUrl: model.apiUrl,
      apiKey: model.apiKey,
      temperature: model.temperature,
      maxTokens: model.maxTokens,
      targetLanguage: document.getElementById('targetLanguage').value,
      timeout: parseInt(document.getElementById('timeout').value)
    };
  }

  // 重置设置
  async resetSettings() {
    if (!confirm('确定要重置所有设置吗？此操作不可撤销。')) {
      return;
    }

    try {
      await new Promise((resolve) => {
        chrome.storage.sync.clear(() => {
          resolve();
        });
      });

      this.showMessage('设置已重置', 'success');

      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      this.showMessage('重置失败: ' + error.message, 'error');
    }
  }

  // 导出设置
  exportSettings() {
    const settings = this.collectFormData();
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'ai-translator-enhanced-settings.json';
    link.click();

    this.showMessage('设置已导出', 'info');
  }

  // 导入设置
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

          if (typeof settings !== 'object') {
            throw new Error('无效的设置文件格式');
          }

          this.applyImportedSettings(settings);
          this.showMessage('设置已导入，请检查后点击保存', 'info');
        } catch (error) {
          this.showMessage('导入失败: ' + error.message, 'error');
        }
      };
      reader.readAsText(file);
    };

    input.click();
  }

  applyImportedSettings(settings) {
    try {
      // 清空现有模型
      this.models.clear();

      // 导入模型配置
      if (settings.models) {
        Object.entries(settings.models).forEach(([id, model]) => {
          this.models.set(id, model);
        });
      }

      // 更新界面
      this.loadModels();
      this.updateActiveModelSelect();

      // 应用其他设置
      if (settings.isEnabled !== undefined) {
        document.getElementById('isEnabled').checked = settings.isEnabled;
      }
      if (settings.targetLanguage) {
        document.getElementById('targetLanguage').value = settings.targetLanguage;
      }
      if (settings.glossary && document.getElementById('glossary')) {
        document.getElementById('glossary').value = this.formatGlossary(settings.glossary);
      }
      if (settings.activeModelId) {
        document.getElementById('activeModel').value = settings.activeModelId;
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
      if (settings.timeout) {
        document.getElementById('timeout').value = settings.timeout;
      }

      // 高级功能
      if (settings.showThinkingProcess !== undefined) {
        document.getElementById('showThinkingProcess').checked = settings.showThinkingProcess;
      }
      if (settings.enableImageUnderstanding !== undefined) {
        document.getElementById('enableImageUnderstanding').checked = settings.enableImageUnderstanding;
      }
      if (settings.imageProcessingMode) {
        document.getElementById('imageProcessingMode').value = settings.imageProcessingMode;
      }
      if (settings.imageMaxSize) {
        document.getElementById('imageMaxSize').value = settings.imageMaxSize;
      }
      if (settings.imageLanguage) {
        document.getElementById('imageLanguage').value = settings.imageLanguage;
      }
    } catch (error) {
      console.error('应用导入设置失败:', error);
      this.showMessage('应用部分设置失败: ' + error.message, 'warning');
    }
  }

  // 显示消息
  showMessage(message, type = 'info') {
    const statusEl = document.getElementById('status-message');
    statusEl.innerHTML = message.replace(/\n/g, '<br>');
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';

    setTimeout(() => {
      statusEl.style.display = 'none';
    }, type === 'error' ? 8000 : 5000);

    statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

// 全局实例
let optionsController;

// DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
  optionsController = new EnhancedOptionsController();
});