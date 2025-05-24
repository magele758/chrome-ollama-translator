// 增强版内容脚本 - 智能翻译系统
class SmartWebTranslator {
  constructor() {
    this.isTranslating = false;
    this.settings = null;
    this.translationCache = new Map(); // 翻译缓存
    this.translatedElements = new Map(); // 已翻译元素映射
    this.originalTexts = new Map(); // 存储原始文本
    this.selectedText = '';
    this.selectionPopup = null;
    this.init();
  }

  async init() {
    this.settings = await this.getSettings();
    this.createFloatingButton();
    this.initSelectionTranslation();
    this.initKeyboardShortcuts();

    // 监听设置变化
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'toggleTranslation') {
        this.togglePageTranslation();
      }
    });
  }

  async getSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
        resolve(response);
      });
    });
  }

  // 创建浮动按钮
  createFloatingButton() {
    const button = document.createElement('div');
    button.id = 'smart-translator-btn';
    button.innerHTML = `
      <div class="translator-icon">🌐</div>
      <div class="translator-menu" style="display: none;">
        <div class="menu-item" id="translate-page">
          <span class="menu-icon">📄</span>
          <span>翻译页面</span>
        </div>
        <div class="menu-item" id="toggle-display">
          <span class="menu-icon">👁️</span>
          <span>切换显示</span>
        </div>
        <div class="menu-item" id="clear-translations">
          <span class="menu-icon">🧹</span>
          <span>清除翻译</span>
        </div>
        <div class="menu-item" id="open-settings">
          <span class="menu-icon">⚙️</span>
          <span>设置</span>
        </div>
      </div>
    `;

    // 添加CSS样式
    const style = document.createElement('style');
    style.textContent = `
      #smart-translator-btn {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .translator-icon {
        width: 50px;
        height: 50px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        transition: all 0.3s ease;
      }

      .translator-icon:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 20px rgba(0,0,0,0.2);
      }

      .translator-menu {
        position: absolute;
        bottom: 60px;
        right: 0;
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.12);
        padding: 8px;
        min-width: 150px;
        border: 1px solid #e0e0e0;
      }

      .menu-item {
        display: flex;
        align-items: center;
        padding: 12px;
        cursor: pointer;
        border-radius: 8px;
        transition: background-color 0.2s;
        font-size: 14px;
        color: #333;
      }

      .menu-item:hover {
        background-color: #f5f5f5;
      }

      .menu-icon {
        margin-right: 8px;
        font-size: 16px;
      }

      .translated-element {
        background: linear-gradient(90deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
        border-left: 3px solid #667eea;
        padding: 2px 6px;
        border-radius: 3px;
        transition: all 0.3s ease;
        position: relative;
      }

      .translated-element:hover {
        background: linear-gradient(90deg, rgba(102, 126, 234, 0.2) 0%, rgba(118, 75, 162, 0.2) 100%);
        box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
      }

      .translated-element::after {
        content: "🔄";
        position: absolute;
        top: -8px;
        right: -8px;
        background: #667eea;
        color: white;
        border-radius: 50%;
        width: 16px;
        height: 16px;
        font-size: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      .translated-element:hover::after {
        opacity: 1;
      }

      .selection-popup {
        position: absolute;
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        z-index: 10001;
        max-width: 300px;
        font-size: 14px;
        line-height: 1.4;
      }

      .selection-popup .original-text {
        color: #333;
        margin-bottom: 8px;
        padding-bottom: 8px;
        border-bottom: 1px solid #eee;
      }

      .selection-popup .translated-text {
        color: #666;
      }

      .loading-spinner {
        display: inline-block;
        width: 12px;
        height: 12px;
        border: 2px solid #f3f3f3;
        border-top: 2px solid #3498db;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(button);

    // 添加事件监听
    this.attachButtonEvents(button);
  }

  attachButtonEvents(button) {
    const icon = button.querySelector('.translator-icon');
    const menu = button.querySelector('.translator-menu');

    icon.addEventListener('click', () => {
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    });

    button.querySelector('#translate-page').addEventListener('click', () => {
      this.translatePage();
      menu.style.display = 'none';
    });

    button.querySelector('#toggle-display').addEventListener('click', () => {
      this.toggleTranslationDisplay();
      menu.style.display = 'none';
    });

    button.querySelector('#clear-translations').addEventListener('click', () => {
      this.clearAllTranslations();
      menu.style.display = 'none';
    });

    button.querySelector('#open-settings').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      menu.style.display = 'none';
    });

    // 点击页面其他地方关闭菜单
    document.addEventListener('click', (e) => {
      if (!button.contains(e.target)) {
        menu.style.display = 'none';
      }
    });
  }

  // 智能文本节点筛选
  getTranslatableTextNodes() {
    const textNodes = [];

    try {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: (node) => {
            try {
              const parent = node.parentElement;
              if (!parent) return NodeFilter.FILTER_REJECT;

              // 排除的标签
              const excludeTags = [
                'SCRIPT', 'STYLE', 'SVG', 'PATH', 'NOSCRIPT', 'IFRAME',
                'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'CODE', 'PRE'
              ];

              if (excludeTags.includes(parent.tagName)) {
                return NodeFilter.FILTER_REJECT;
              }

              // 排除导航和菜单元素
              const excludeClasses = [
                'nav', 'menu', 'header', 'footer', 'sidebar', 'breadcrumb',
                'pagination', 'toolbar', 'tab', 'dropdown', 'tooltip'
              ];

              // 安全地获取className字符串
              const className = (typeof parent.className === 'string' ?
                parent.className :
                parent.className?.baseVal ||
                parent.getAttribute('class') ||
                '').toLowerCase();

              if (excludeClasses.some(cls => className.includes(cls))) {
                return NodeFilter.FILTER_REJECT;
              }

              // 文本内容筛选
              const text = node.textContent?.trim() || '';

              // 排除空白和特殊字符
              if (text.length === 0 || /^[^\p{L}\p{N}]+$/u.test(text)) {
                return NodeFilter.FILTER_REJECT;
              }

              // 排除太短的文本（但保留重要的短文本如标题）
              if (text.length < 3) {
                return NodeFilter.FILTER_REJECT;
              }

              // 排除纯数字、日期、URL等
              if (/^[\d\s\-\/\.:]+$/.test(text) || /^https?:\/\//.test(text)) {
                return NodeFilter.FILTER_REJECT;
              }

              // 优先处理主要内容区域
              const contentTags = ['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'DIV', 'SPAN', 'TD', 'TH'];
              if (!contentTags.includes(parent.tagName)) {
                // 如果不是主要内容标签，且文本较短，则跳过
                if (text.length < 10) {
                  return NodeFilter.FILTER_REJECT;
                }
              }

              return NodeFilter.FILTER_ACCEPT;
            } catch (error) {
              console.warn('Error filtering node:', error);
              return NodeFilter.FILTER_REJECT;
            }
          }
        }
      );

      let node;
      while (node = walker.nextNode()) {
        textNodes.push(node);
      }
    } catch (error) {
      console.error('Error walking DOM tree:', error);
      return [];
    }

    // 按重要性排序
    return textNodes.sort((a, b) => {
      try {
        const aParent = a.parentElement?.tagName || '';
        const bParent = b.parentElement?.tagName || '';

        // 标题优先
        const titlePriority = { H1: 6, H2: 5, H3: 4, H4: 3, H5: 2, H6: 1 };
        if (titlePriority[aParent] && titlePriority[bParent]) {
          return titlePriority[bParent] - titlePriority[aParent];
        }
        if (titlePriority[aParent]) return -1;
        if (titlePriority[bParent]) return 1;

        // 段落次之
        if (aParent === 'P' && bParent !== 'P') return -1;
        if (bParent === 'P' && aParent !== 'P') return 1;

        // 按文本长度
        return (b.textContent?.length || 0) - (a.textContent?.length || 0);
      } catch (error) {
        console.warn('Error sorting nodes:', error);
        return 0;
      }
    });
  }

  // 页面翻译
  async translatePage() {
    if (this.isTranslating) {
      this.showNotification('翻译正在进行中...', 'warning');
      return;
    }

    this.settings = await this.getSettings();
    if (!this.settings.isEnabled) {
      this.showNotification('请先在设置中启用翻译功能', 'warning');
      return;
    }

    if (!this.settings.apiKey && this.settings.provider !== 'ollama') {
      this.showNotification('请先在设置中配置API密钥', 'warning');
      return;
    }

    this.isTranslating = true;
    this.showNotification('正在分析页面内容...', 'info');

    try {
      const textNodes = this.getTranslatableTextNodes();
      console.log(`找到 ${textNodes.length} 个可翻译文本节点`);

      if (textNodes.length === 0) {
        this.showNotification('未找到可翻译的内容', 'warning');
        return;
      }

      // 批量翻译处理
      await this.batchTranslateNodes(textNodes);

      this.showNotification(`翻译完成！处理了 ${textNodes.length} 个文本片段`, 'success');
    } catch (error) {
      console.error('Translation error:', error);
      this.showNotification('翻译失败: ' + error.message, 'error');
    } finally {
      this.isTranslating = false;
    }
  }

  // 批量翻译处理
  async batchTranslateNodes(textNodes) {
    const concurrentLimit = this.settings.concurrentLimit || 3;
    const batches = [];

    // 按照并发限制分组
    for (let i = 0; i < textNodes.length; i += concurrentLimit) {
      batches.push(textNodes.slice(i, i + concurrentLimit));
    }

    let processed = 0;

    for (const batch of batches) {
      // 并发处理每个批次
      const promises = batch.map(async (node) => {
        try {
          await this.translateNode(node);
          processed++;

          // 更新进度
          const progress = Math.round((processed / textNodes.length) * 100);
          this.showNotification(`翻译进度: ${progress}% (${processed}/${textNodes.length})`, 'info');
        } catch (error) {
          console.error('Failed to translate node:', error);
        }
      });

      await Promise.all(promises);

      // 批次间短暂延迟，避免API限流
      if (batches.indexOf(batch) < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }

  // 翻译单个节点
  async translateNode(node) {
    try {
      const originalText = node.textContent?.trim() || '';

      if (!originalText) {
        return; // 跳过空文本
      }

      // 检查缓存
      if (this.translationCache.has(originalText)) {
        this.addTranslationOverlay(node, originalText, this.translationCache.get(originalText));
        return;
      }

      const translatedText = await this.translateText(originalText);

      // 缓存结果
      this.translationCache.set(originalText, translatedText);

      // 添加翻译覆盖层
      this.addTranslationOverlay(node, originalText, translatedText);

    } catch (error) {
      console.error('Translation failed for node:', error);
    }
  }

  // 添加内联翻译显示
  addTranslationOverlay(textNode, originalText, translatedText) {
    if (!textNode || !textNode.parentElement) return;

    // 避免重复翻译
    if (this.translatedElements.has(textNode)) return;

    // 保存原始文本
    this.originalTexts.set(textNode, originalText);

    // 创建内联翻译文本：原文 [译文]
    const inlineTranslation = `${originalText} [${translatedText}]`;

    // 直接修改文本节点内容
    textNode.textContent = inlineTranslation;

    // 标记该节点已翻译
    this.translatedElements.set(textNode, {
      originalText,
      translatedText,
      inlineText: inlineTranslation
    });

    // 为父元素添加翻译样式
    const parent = textNode.parentElement;
    if (parent && !parent.classList.contains('translated-element')) {
      parent.classList.add('translated-element');

      // 添加点击切换功能
      if (!parent.hasAttribute('data-translation-toggle')) {
        parent.setAttribute('data-translation-toggle', 'true');
        parent.style.cursor = 'pointer';
        parent.title = '点击切换显示模式';

        parent.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleTextNodeDisplay(textNode);
        });
      }
    }
  }

  // 切换文本节点显示模式
  toggleTextNodeDisplay(textNode) {
    const translationData = this.translatedElements.get(textNode);
    if (!translationData) return;

    const currentText = textNode.textContent;

    if (currentText === translationData.originalText) {
      // 当前显示原文，切换到译文
      textNode.textContent = translationData.translatedText;
    } else if (currentText === translationData.translatedText) {
      // 当前显示译文，切换到内联模式
      textNode.textContent = translationData.inlineText;
    } else {
      // 当前显示内联模式，切换到原文
      textNode.textContent = translationData.originalText;
    }
  }

  // 划词翻译功能
  initSelectionTranslation() {
    let selectionTimeout;

    document.addEventListener('mouseup', (e) => {
      clearTimeout(selectionTimeout);
      selectionTimeout = setTimeout(() => {
        this.handleTextSelection(e);
      }, 200);
    });

    document.addEventListener('keyup', (e) => {
      if (e.key === 'Escape') {
        this.hideSelectionPopup();
      }
    });
  }

  async handleTextSelection(event) {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (selectedText.length < 2 || selectedText.length > 500) {
      this.hideSelectionPopup();
      return;
    }

    // 检查是否为有效的可翻译文本
    if (/^[^\p{L}\p{N}]+$/u.test(selectedText)) {
      return;
    }

    this.selectedText = selectedText;
    await this.showSelectionPopup(event.pageX, event.pageY);
  }

  async showSelectionPopup(x, y) {
    this.hideSelectionPopup();

    const popup = document.createElement('div');
    popup.className = 'selection-popup';
    popup.innerHTML = `
      <div class="original-text">"${this.selectedText}"</div>
      <div class="translated-text">
        <span class="loading-spinner"></span> 翻译中...
      </div>
    `;

    // 调整位置避免超出视窗
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    popup.style.left = Math.min(x, viewportWidth - 320) + 'px';
    popup.style.top = (y - 80 > 0 ? y - 80 : y + 20) + 'px';

    document.body.appendChild(popup);
    this.selectionPopup = popup;

    // 翻译选中的文本
    try {
      const translatedText = await this.translateText(this.selectedText);
      const translatedDiv = popup.querySelector('.translated-text');
      translatedDiv.textContent = translatedText;
    } catch (error) {
      const translatedDiv = popup.querySelector('.translated-text');
      translatedDiv.textContent = '翻译失败: ' + error.message;
      translatedDiv.style.color = '#e74c3c';
    }

    // 3秒后自动隐藏
    setTimeout(() => {
      this.hideSelectionPopup();
    }, 3000);
  }

  hideSelectionPopup() {
    if (this.selectionPopup) {
      this.selectionPopup.remove();
      this.selectionPopup = null;
    }
  }

  // 翻译文本
  async translateText(text) {
    // 检查缓存
    if (this.translationCache.has(text)) {
      return this.translationCache.get(text);
    }

    try {
      let translatedText;

      // 优先使用直接API调用（特别是Ollama）
      if (this.settings.provider === 'ollama') {
        try {
          translatedText = await this.translateTextDirect(text);
        } catch (directError) {
          console.log('Direct call failed, trying background script:', directError);
          const response = await chrome.runtime.sendMessage({
            action: 'translate',
            text: text
          });

          if (response.error) {
            throw new Error(response.error);
          }
          translatedText = response.translatedText;
        }
      } else {
        const response = await chrome.runtime.sendMessage({
          action: 'translate',
          text: text
        });

        if (response.error) {
          throw new Error(response.error);
        }
        translatedText = response.translatedText;
      }

      // 缓存结果
      this.translationCache.set(text, translatedText);
      return translatedText;
    } catch (error) {
      console.error('Translation failed:', error);
      throw error;
    }
  }

  // 直接API调用
  async translateTextDirect(text) {
    const apiUrl = this.settings.provider === 'ollama' ?
      this.settings.ollamaUrl : this.settings.apiUrl;

    const headers = { 'Content-Type': 'application/json' };

    if (this.settings.provider !== 'ollama' && this.settings.apiKey) {
      headers['Authorization'] = `Bearer ${this.settings.apiKey}`;
    }

    let modelName = this.settings.model;
    if (this.settings.provider === 'ollama') {
      modelName = modelName.replace(':latest', '');
    }

    const requestBody = {
      model: modelName,
      messages: [
        {
          role: 'system',
          content: `You are a professional translator. Translate the following text to ${this.settings.targetLanguage}. Only return the translated text, no explanations or additional content.`
        },
        {
          role: 'user',
          content: text
        }
      ],
      stream: false
    };

    // 添加AI参数
    if (this.settings.temperature !== undefined) {
      requestBody.temperature = parseFloat(this.settings.temperature);
    }

    if (this.settings.maxTokens && this.settings.maxTokens > 0) {
      requestBody.max_tokens = parseInt(this.settings.maxTokens);
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid API response format');
    }

    let translatedText = data.choices[0].message.content.trim();
    translatedText = translatedText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

    return translatedText;
  }

  // 键盘快捷键
  initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + Shift + T 翻译页面
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        this.translatePage();
      }

      // Ctrl/Cmd + Shift + C 清除翻译
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        this.clearAllTranslations();
      }
    });
  }

  // 切换翻译显示
  toggleTranslationDisplay() {
    const translatedElements = document.querySelectorAll('.translated-element');

    if (translatedElements.length === 0) {
      this.showNotification('没有找到翻译内容', 'warning');
      return;
    }

    // 检查当前状态
    let hasTranslations = false;
    for (const [textNode, translationData] of this.translatedElements.entries()) {
      if (textNode.textContent.includes('[') && textNode.textContent.includes(']')) {
        hasTranslations = true;
        break;
      }
    }

    // 切换显示模式
    for (const [textNode, translationData] of this.translatedElements.entries()) {
      if (hasTranslations) {
        // 当前显示翻译，切换到只显示原文
        textNode.textContent = translationData.originalText;
      } else {
        // 当前显示原文，切换到内联显示
        textNode.textContent = translationData.inlineText;
      }
    }

    this.showNotification(hasTranslations ? '已隐藏翻译' : '已显示翻译', 'info');
  }

  // 清除所有翻译
  clearAllTranslations() {
    // 恢复所有文本节点的原始内容
    for (const [textNode, translationData] of this.translatedElements.entries()) {
      if (textNode && textNode.parentElement) {
        textNode.textContent = translationData.originalText;

        // 移除父元素的翻译样式
        const parent = textNode.parentElement;
        parent.classList.remove('translated-element');
        parent.removeAttribute('data-translation-toggle');
        parent.style.cursor = '';
        parent.title = '';
      }
    }

    // 移除所有翻译相关的DOM元素
    document.querySelectorAll('.translation-overlay').forEach(overlay => {
      overlay.remove();
    });

    // 清空映射
    this.translatedElements.clear();
    this.originalTexts.clear();

    this.showNotification('已清除所有翻译', 'success');
  }

  // 显示通知
  showNotification(message, type = 'info') {
    const existingNotification = document.getElementById('smart-translator-notification');
    if (existingNotification) {
      existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.id = 'smart-translator-notification';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10002;
      padding: 12px 16px;
      border-radius: 8px;
      color: white;
      font-size: 14px;
      max-width: 300px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease;
      background: ${type === 'success' ? '#27ae60' :
                 type === 'error' ? '#e74c3c' :
                 type === 'warning' ? '#f39c12' : '#3498db'};
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
      }
    }, 3000);

    // 添加动画样式
    if (!document.getElementById('notification-styles')) {
      const style = document.createElement('style');
      style.id = 'notification-styles';
      style.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  // 页面翻译状态切换
  togglePageTranslation() {
    const overlays = document.querySelectorAll('.translation-overlay');
    if (overlays.length > 0) {
      this.clearAllTranslations();
    } else {
      this.translatePage();
    }
  }
}

// 检查是否为PDF页面
function isPDFPage() {
  return document.contentType === 'application/pdf' ||
         window.location.href.includes('.pdf') ||
         document.querySelector('embed[type="application/pdf"]') !== null;
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (!isPDFPage()) {
      new SmartWebTranslator();
    }
  });
} else {
  if (!isPDFPage()) {
    new SmartWebTranslator();
  }
}