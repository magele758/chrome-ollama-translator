// 增强版内容脚本 - 智能翻译系统
class SmartWebTranslator {
  constructor() {
    this.isTranslating = false;
    this.abortController = null; // 用于中止翻译
    this.translationQueue = []; // 翻译队列
    this.settings = null;
    this.translationCache = new Map(); // 翻译缓存
    this.translatedElements = new Map(); // 已翻译元素映射
    this.originalTexts = new Map(); // 存储原始文本
    this.selectedText = '';
    this.selectionPopup = null;

    // 拖拽相关属性
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.buttonPosition = { x: window.innerWidth - 70, y: window.innerHeight - 70 }; // 默认位置

    this.init();
  }

  async init() {
    this.settings = await this.getSettings();
    this.loadButtonPosition(); // 加载保存的位置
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

  // 加载按钮位置
  loadButtonPosition() {
    const saved = localStorage.getItem('smart-translator-position');
    if (saved) {
      const position = JSON.parse(saved);
      // 确保位置在可视区域内，留出足够的菜单显示空间
      this.buttonPosition.x = Math.max(10, Math.min(position.x, window.innerWidth - 60));
      this.buttonPosition.y = Math.max(60, Math.min(position.y, window.innerHeight - 60));
    } else {
      // 默认位置：右下角，但留出菜单空间
      this.buttonPosition.x = window.innerWidth - 70;
      this.buttonPosition.y = window.innerHeight - 200; // 留出菜单显示空间
    }
  }

  // 保存按钮位置
  saveButtonPosition() {
    localStorage.setItem('smart-translator-position', JSON.stringify(this.buttonPosition));
  }

  // 创建浮动按钮
  createFloatingButton() {
    const button = document.createElement('div');
    button.id = 'smart-translator-btn';
    button.style.left = this.buttonPosition.x + 'px';
    button.style.top = this.buttonPosition.y + 'px';

    button.innerHTML = `
      <div class="translator-icon" id="translator-icon">
        <span class="icon-text">🌐</span>
        <div class="drag-handle" title="拖拽移动">⋮⋮</div>
      </div>
      <div class="translator-menu menu-bottom" style="display: none;">
        <div class="menu-item" id="translate-page">
          <span class="menu-icon">📄</span>
          <span>翻译页面</span>
        </div>
        <div class="menu-item" id="stop-translation" style="display: none;">
          <span class="menu-icon">⏹️</span>
          <span>停止翻译</span>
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
      <div class="translation-progress" id="translation-progress" style="display: none;">
        <div class="progress-bar">
          <div class="progress-fill"></div>
        </div>
        <div class="progress-text">翻译中... 0/0</div>
      </div>
    `;

    // 添加CSS样式
    const style = document.createElement('style');
    style.textContent = `
      #smart-translator-btn {
        position: fixed;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        user-select: none;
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
        position: relative;
        overflow: hidden;
      }

      .translator-icon:hover {
        transform: scale(1.05);
        box-shadow: 0 6px 20px rgba(0,0,0,0.2);
      }

      .translator-icon.dragging {
        transform: scale(1.1);
        box-shadow: 0 8px 25px rgba(0,0,0,0.3);
        cursor: grabbing !important;
      }

      .icon-text {
        z-index: 2;
        pointer-events: none;
      }

      .drag-handle {
        position: absolute;
        top: 2px;
        right: 2px;
        font-size: 8px;
        line-height: 1;
        color: rgba(255,255,255,0.6);
        cursor: grab;
        padding: 2px;
        border-radius: 2px;
        transition: all 0.2s ease;
      }

      .drag-handle:hover {
        background: rgba(255,255,255,0.2);
        color: rgba(255,255,255,0.9);
      }

      .drag-handle:active {
        cursor: grabbing;
      }

      .translator-menu {
        position: absolute;
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.25);
        padding: 8px;
        min-width: 160px;
        border: 2px solid #667eea;
        transform-origin: bottom right;
        z-index: 10001;
        opacity: 1;
      }

      .translator-menu.menu-bottom {
        bottom: 60px;
        right: 0;
        transform-origin: bottom right;
      }

      .translator-menu.menu-top {
        top: 60px;
        right: 0;
        transform-origin: top right;
      }

      @keyframes menuSlideIn {
        from {
          opacity: 0;
          transform: scale(0.8) translateY(10px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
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

      .translation-progress {
        position: absolute;
        top: -45px;
        left: -25px;
        right: -25px;
        background: white;
        border-radius: 20px;
        padding: 8px 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        border: 1px solid #e0e0e0;
      }

      .progress-bar {
        width: 100%;
        height: 4px;
        background: #f0f0f0;
        border-radius: 2px;
        overflow: hidden;
        margin-bottom: 6px;
      }

      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #667eea, #764ba2);
        border-radius: 2px;
        transition: width 0.3s ease;
        width: 0%;
      }

      .progress-text {
        font-size: 12px;
        color: #666;
        text-align: center;
        line-height: 1;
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

      /* 拖拽时的辅助样式 */
      body.dragging-translator {
        user-select: none;
      }

      .translator-icon.translating {
        animation: pulse 2s infinite;
      }

      @keyframes pulse {
        0% { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
        50% { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); }
        100% { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(button);

    // 添加事件监听
    this.attachButtonEvents(button);
    this.attachDragEvents(button);
  }

  attachButtonEvents(button) {
    const icon = button.querySelector('.translator-icon');
    const menu = button.querySelector('.translator-menu');

    // 注意：点击事件由拖拽处理逻辑统一管理，这里不再单独处理

    button.querySelector('#translate-page').addEventListener('click', () => {
      this.translatePage();
      menu.style.display = 'none';
    });

    button.querySelector('#stop-translation').addEventListener('click', () => {
      this.stopTranslation();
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

  // 添加拖拽功能
  attachDragEvents(button) {
    const icon = button.querySelector('.translator-icon');
    const dragHandle = button.querySelector('.drag-handle');
    const menu = button.querySelector('.translator-menu');

    let startPosition = { x: 0, y: 0 };
    let startTime = 0;

    // 在拖拽手柄和图标上都可以开始拖拽
    [dragHandle, icon].forEach(element => {
      element.addEventListener('mousedown', (e) => {
        // 防止文本选择
        e.preventDefault();

        // 记录起始信息
        startPosition = { x: e.clientX, y: e.clientY };
        startTime = Date.now();

        // 先关闭菜单
        menu.style.display = 'none';

        this.isDragging = false; // 初始状态不是拖拽
        document.body.classList.add('dragging-translator');

        // 计算鼠标相对于按钮的偏移
        const rect = button.getBoundingClientRect();
        this.dragOffset = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };

        // 添加全局移动和释放事件
        document.addEventListener('mousemove', this.handleMouseMove);
        document.addEventListener('mouseup', this.handleMouseUp);
      });
    });

    // 存储起始位置和菜单引用，供其他方法使用
    this.startPosition = startPosition;
    this.startTime = startTime;
  }

  handleMouseMove = (e) => {
    // 如果鼠标移动超过阈值，才认为是拖拽
    const distance = Math.sqrt(
      Math.pow(e.clientX - this.startPosition.x, 2) +
      Math.pow(e.clientY - this.startPosition.y, 2)
    );

    if (distance > 5 && !this.isDragging) {
      this.isDragging = true;
      const icon = document.querySelector('.translator-icon');
      if (icon) {
        icon.classList.add('dragging');
      }
    }

    if (!this.isDragging) return;

    e.preventDefault();

    // 计算新位置
    let newX = e.clientX - this.dragOffset.x;
    let newY = e.clientY - this.dragOffset.y;

    // 限制在视窗范围内
    newX = Math.max(10, Math.min(newX, window.innerWidth - 60));
    newY = Math.max(60, Math.min(newY, window.innerHeight - 60));

    // 更新位置
    this.buttonPosition = { x: newX, y: newY };
    const button = document.getElementById('smart-translator-btn');
    if (button) {
      button.style.left = newX + 'px';
      button.style.top = newY + 'px';
    }
  }

  handleMouseUp = (e) => {
    document.body.classList.remove('dragging-translator');

    const icon = document.querySelector('.translator-icon');
    if (icon) {
      icon.classList.remove('dragging');
    }

    // 移除全局事件监听器
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);

    // 如果是拖拽，保存位置
    if (this.isDragging) {
      this.saveButtonPosition();
      this.isDragging = false;
      return;
    }

    // 如果不是拖拽（鼠标移动距离小），则认为是点击
    const dragDistance = Math.sqrt(
      Math.pow(e.clientX - this.startPosition.x, 2) +
      Math.pow(e.clientY - this.startPosition.y, 2)
    );

    const timeDiff = Date.now() - this.startTime;

    // 判断为点击：移动距离小于5px且时间短于300ms
    if (dragDistance < 5 && timeDiff < 300) {
      const menu = document.querySelector('.translator-menu');
      if (menu) {
        const isVisible = menu.style.display === 'block';

        if (!isVisible) {
          // 计算菜单应该显示在上方还是下方
          this.positionMenu(menu);
        }

        menu.style.display = isVisible ? 'none' : 'block';
      }
    }

    this.isDragging = false;
  }

  // 停止翻译
  stopTranslation() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    this.isTranslating = false;
    this.translationQueue = [];

    // 更新UI
    this.updateTranslationUI(false);
    this.showNotification('翻译已停止', 'info');
  }

  // 更新翻译UI状态
  updateTranslationUI(isTranslating, progress = null) {
    const icon = document.querySelector('.translator-icon');
    const progressElement = document.getElementById('translation-progress');
    const stopButton = document.getElementById('stop-translation');
    const translateButton = document.getElementById('translate-page');

    if (icon) {
      if (isTranslating) {
        icon.classList.add('translating');
      } else {
        icon.classList.remove('translating');
      }
    }

    if (progressElement) {
      progressElement.style.display = isTranslating ? 'block' : 'none';

      if (progress) {
        const progressFill = progressElement.querySelector('.progress-fill');
        const progressText = progressElement.querySelector('.progress-text');

        if (progressFill) {
          progressFill.style.width = `${progress.percentage}%`;
        }

        if (progressText) {
          progressText.textContent = `翻译中... ${progress.completed}/${progress.total}`;
        }
      }
    }

    if (stopButton) {
      stopButton.style.display = isTranslating ? 'block' : 'none';
    }

    if (translateButton) {
      translateButton.style.display = isTranslating ? 'none' : 'block';
    }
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

              // 排除我们的翻译器元素
              if (parent.closest('#smart-translator-btn')) {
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

    if (!this.settings.model || this.settings.model.trim() === '') {
      this.showNotification('请先在设置中配置模型名称', 'warning');
      return;
    }

    this.isTranslating = true;
    this.abortController = new AbortController(); // 创建中止控制器
    this.updateTranslationUI(true);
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

      if (!this.abortController.signal.aborted) {
        this.showNotification(`翻译完成！处理了 ${textNodes.length} 个文本片段`, 'success');
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        this.showNotification('翻译已被中止', 'info');
      } else {
        console.error('Translation error:', error);
        this.showNotification('翻译失败: ' + error.message, 'error');
      }
    } finally {
      this.isTranslating = false;
      this.abortController = null;
      this.updateTranslationUI(false);
    }
  }

  // 批量翻译处理
  async batchTranslateNodes(textNodes) {
    const settings = this.settings;
    const concurrentLimit = Math.min(settings.concurrentLimit || 3, 10); // 限制最大并发数
    const batchSize = settings.batchSize || 5;

    let completed = 0;
    const total = textNodes.length;

    // 将节点分批处理
    for (let i = 0; i < textNodes.length; i += batchSize) {
      if (this.abortController.signal.aborted) {
        throw new Error('Translation aborted');
      }

      const batch = textNodes.slice(i, i + batchSize);
      const translatePromises = [];

      // 为每个批次创建并发翻译任务
      for (let j = 0; j < batch.length; j += concurrentLimit) {
        if (this.abortController.signal.aborted) {
          throw new Error('Translation aborted');
        }

        const concurrentBatch = batch.slice(j, j + concurrentLimit);

        const concurrentPromises = concurrentBatch.map(async (node) => {
          if (this.abortController.signal.aborted) {
            throw new Error('Translation aborted');
          }

          try {
            await this.translateNode(node);
            completed++;

            // 更新进度
            this.updateTranslationUI(true, {
              completed,
              total,
              percentage: Math.round((completed / total) * 100)
            });
          } catch (error) {
            if (error.name !== 'AbortError') {
              console.warn('Failed to translate node:', error);
            }
            throw error;
          }
        });

        translatePromises.push(...concurrentPromises);
      }

      // 等待当前批次完成
      try {
        await Promise.all(translatePromises);
      } catch (error) {
        if (error.message === 'Translation aborted') {
          throw new AbortError('Translation aborted');
        }
        throw error;
      }

      // 批次间短暂延迟，避免过载
      if (i + batchSize < textNodes.length && !this.abortController.signal.aborted) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }

  async translateNode(node) {
    if (this.abortController.signal.aborted) {
      throw new Error('Translation aborted');
    }

    const text = node.textContent?.trim();
    if (!text) return;

    // 检查是否已翻译过
    if (this.translatedElements.has(node)) {
      return;
    }

    // 文本长度限制
    const maxLength = this.settings.maxTextLength || 300;
    if (text.length > maxLength) {
      // 对于过长的文本，分段处理
      await this.translateLongText(node, text, maxLength);
      return;
    }

    try {
      const translatedText = await this.translateTextDirect(text);
      if (translatedText && !this.abortController.signal.aborted) {
        this.addTranslationOverlay(node, text, translatedText);
      }
    } catch (error) {
      if (error.name === 'AbortError' || this.abortController.signal.aborted) {
        throw error;
      }
      console.warn('Translation failed for text:', text, error);
    }
  }

  async translateLongText(node, text, maxLength) {
    // 简单的分句处理
    const sentences = text.split(/[.!?。！？]+/).filter(s => s.trim());
    let translatedSentences = [];

    for (const sentence of sentences) {
      if (this.abortController.signal.aborted) {
        throw new Error('Translation aborted');
      }

      if (sentence.trim().length > maxLength) {
        // 如果单句还是太长，按字符分割
        const chunks = this.chunkText(sentence, maxLength);
        for (const chunk of chunks) {
          try {
            const translated = await this.translateTextDirect(chunk);
            if (translated) {
              translatedSentences.push(translated);
            }
          } catch (error) {
            if (error.name === 'AbortError') throw error;
            translatedSentences.push(chunk); // 翻译失败时保留原文
          }
        }
      } else {
        try {
          const translated = await this.translateTextDirect(sentence.trim());
          if (translated) {
            translatedSentences.push(translated);
          }
        } catch (error) {
          if (error.name === 'AbortError') throw error;
          translatedSentences.push(sentence.trim()); // 翻译失败时保留原文
        }
      }
    }

    if (!this.abortController.signal.aborted) {
      const fullTranslation = translatedSentences.join('');
      this.addTranslationOverlay(node, text, fullTranslation);
    }
  }

  chunkText(text, maxLength) {
    const chunks = [];
    for (let i = 0; i < text.length; i += maxLength) {
      chunks.push(text.slice(i, i + maxLength));
    }
    return chunks;
  }

  addTranslationOverlay(textNode, originalText, translatedText) {
    if (this.translatedElements.has(textNode)) {
      return; // 已经翻译过了
    }

    try {
      const parent = textNode.parentElement;
      if (!parent) return;

      // 创建包装容器
      const wrapper = document.createElement('span');
      wrapper.className = 'translated-element';
      wrapper.dataset.originalText = originalText;
      wrapper.dataset.translatedText = translatedText;
      wrapper.dataset.displayMode = 'translated'; // 'original', 'translated', 'both'

      // 设置初始内容为翻译文本
      wrapper.textContent = translatedText;

      // 替换原文本节点
      parent.replaceChild(wrapper, textNode);

      // 添加点击切换功能
      wrapper.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleTextNodeDisplay(wrapper);
      });

      // 记录翻译
      this.translatedElements.set(wrapper, {
        originalNode: textNode,
        originalText,
        translatedText
      });

      this.originalTexts.set(wrapper, originalText);

    } catch (error) {
      console.warn('Error adding translation overlay:', error);
    }
  }

  toggleTextNodeDisplay(wrapper) {
    const originalText = wrapper.dataset.originalText;
    const translatedText = wrapper.dataset.translatedText;
    const currentMode = wrapper.dataset.displayMode;

    switch (currentMode) {
      case 'translated':
        wrapper.textContent = originalText;
        wrapper.dataset.displayMode = 'original';
        wrapper.title = '点击查看翻译';
        break;
      case 'original':
        wrapper.textContent = `${originalText} [${translatedText}]`;
        wrapper.dataset.displayMode = 'both';
        wrapper.title = '点击切换显示模式';
        break;
      case 'both':
        wrapper.textContent = translatedText;
        wrapper.dataset.displayMode = 'translated';
        wrapper.title = '点击查看原文';
        break;
    }
  }

  // 初始化选择翻译
  initSelectionTranslation() {
    document.addEventListener('mouseup', this.handleTextSelection.bind(this));
    document.addEventListener('keyup', this.handleTextSelection.bind(this));
  }

  async handleTextSelection(event) {
    // 如果正在拖拽，不处理选择
    if (this.isDragging) return;

    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (selectedText && selectedText.length > 0 && selectedText.length < 500) {
      this.selectedText = selectedText;

      // 获取选择区域的位置
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      // 显示翻译弹窗
      await this.showSelectionPopup(rect.left + rect.width / 2, rect.top);
    } else {
      this.hideSelectionPopup();
    }
  }

  async showSelectionPopup(x, y) {
    this.hideSelectionPopup();

    const popup = document.createElement('div');
    popup.className = 'selection-popup';
    popup.innerHTML = `
      <div class="original-text">${this.selectedText}</div>
      <div class="translated-text">
        <span class="loading-spinner"></span> 翻译中...
      </div>
    `;

    // 定位弹窗
    popup.style.left = Math.min(x, window.innerWidth - 300) + 'px';
    popup.style.top = Math.max(10, y - 60) + 'px';

    document.body.appendChild(popup);
    this.selectionPopup = popup;

    // 翻译选中的文本
    try {
      const translatedText = await this.translateTextDirect(this.selectedText);
      if (this.selectionPopup === popup) { // 确保弹窗没有被替换
        const translatedDiv = popup.querySelector('.translated-text');
        if (translatedDiv) {
          translatedDiv.textContent = translatedText;
        }
      }
    } catch (error) {
      if (this.selectionPopup === popup) {
        const translatedDiv = popup.querySelector('.translated-text');
        if (translatedDiv) {
          translatedDiv.textContent = '翻译失败: ' + error.message;
        }
      }
    }

    // 3秒后自动隐藏
    setTimeout(() => {
      if (this.selectionPopup === popup) {
        this.hideSelectionPopup();
      }
    }, 3000);
  }

  hideSelectionPopup() {
    if (this.selectionPopup) {
      this.selectionPopup.remove();
      this.selectionPopup = null;
    }
  }

  async translateText(text) {
    // 检查缓存
    if (this.translationCache.has(text)) {
      return this.translationCache.get(text);
    }

    try {
      const translatedText = await this.translateTextDirect(text);

      // 缓存结果
      if (translatedText) {
        this.translationCache.set(text, translatedText);
      }

      return translatedText;
    } catch (error) {
      console.error('Translation error:', error);
      throw error;
    }
  }

  async translateTextDirect(text) {
    if (this.abortController?.signal.aborted) {
      throw new AbortError('Translation aborted');
    }

    return new Promise((resolve, reject) => {
      // 如果已经中止，直接拒绝
      if (this.abortController?.signal.aborted) {
        reject(new AbortError('Translation aborted'));
        return;
      }

      const messageHandler = (response) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response.translatedText);
        }
      };

      // 监听中止信号
      if (this.abortController) {
        this.abortController.signal.addEventListener('abort', () => {
          reject(new AbortError('Translation aborted'));
        });
      }

      chrome.runtime.sendMessage(
        { action: 'translate', text: text },
        messageHandler
      );
    });
  }

  // 初始化键盘快捷键
  initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Shift+T: 翻译选中文本或切换页面翻译
      if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();

        if (selectedText) {
          this.selectedText = selectedText;
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          this.showSelectionPopup(rect.left + rect.width / 2, rect.top);
        } else {
          this.togglePageTranslation();
        }
      }

      // Ctrl+Shift+C: 清除所有翻译
      if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        this.clearAllTranslations();
      }

      // Esc: 停止翻译
      if (e.key === 'Escape' && this.isTranslating) {
        e.preventDefault();
        this.stopTranslation();
      }
    });
  }

  // 切换翻译显示模式
  toggleTranslationDisplay() {
    this.translatedElements.forEach((data, wrapper) => {
      this.toggleTextNodeDisplay(wrapper);
    });

    const count = this.translatedElements.size;
    if (count > 0) {
      this.showNotification(`已切换 ${count} 个翻译的显示模式`, 'info');
    } else {
      this.showNotification('当前页面没有翻译内容', 'warning');
    }
  }

  // 清除所有翻译
  clearAllTranslations() {
    let count = 0;

    this.translatedElements.forEach((data, wrapper) => {
      try {
        const parent = wrapper.parentElement;
        if (parent && data.originalNode) {
          parent.replaceChild(data.originalNode, wrapper);
          count++;
        }
      } catch (error) {
        console.warn('Error restoring original text:', error);
      }
    });

    // 清理数据
    this.translatedElements.clear();
    this.originalTexts.clear();
    this.translationCache.clear();

    this.showNotification(`已清除 ${count} 个翻译`, 'success');
  }

  // 显示通知
  showNotification(message, type = 'info') {
    // 移除现有通知
    const existingNotification = document.querySelector('.translator-notification');
    if (existingNotification) {
      existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `translator-notification translator-notification-${type}`;
    notification.textContent = message;

    // 样式
    const style = {
      position: 'fixed',
      top: '20px',
      right: '20px',
      zIndex: '10002',
      padding: '12px 16px',
      borderRadius: '8px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      fontSize: '14px',
      fontWeight: '500',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      maxWidth: '300px',
      wordWrap: 'break-word'
    };

    Object.assign(notification.style, style);

    // 根据类型设置颜色
    switch (type) {
      case 'success':
        notification.style.backgroundColor = '#4CAF50';
        notification.style.color = 'white';
        break;
      case 'error':
        notification.style.backgroundColor = '#f44336';
        notification.style.color = 'white';
        break;
      case 'warning':
        notification.style.backgroundColor = '#ff9800';
        notification.style.color = 'white';
        break;
      default:
        notification.style.backgroundColor = '#2196F3';
        notification.style.color = 'white';
    }

    document.body.appendChild(notification);

    // 自动移除
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 3000);
  }

  // 切换页面翻译状态
  togglePageTranslation() {
    if (this.isTranslating) {
      this.stopTranslation();
    } else {
      this.translatePage();
    }
  }

  // 智能定位菜单位置
  positionMenu(menu) {
    const button = document.getElementById('smart-translator-btn');
    if (!button) return;

    const buttonRect = button.getBoundingClientRect();
    const windowHeight = window.innerHeight;

    // 预估菜单高度（5个菜单项 * 48px 左右）
    const estimatedMenuHeight = 240;

    // 如果按钮在屏幕上半部分，或者下方空间不足，显示在下方
    if (buttonRect.top < windowHeight / 2 || buttonRect.bottom + estimatedMenuHeight > windowHeight) {
      menu.classList.remove('menu-bottom');
      menu.classList.add('menu-top');
    } else {
      menu.classList.remove('menu-top');
      menu.classList.add('menu-bottom');
    }
  }
}

// 自定义AbortError类
class AbortError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AbortError';
  }
}

// 检查是否为PDF页面
function isPDFPage() {
  return window.location.pathname.toLowerCase().endsWith('.pdf') ||
         document.querySelector('embed[type="application/pdf"]') ||
         document.title.includes('PDF');
}

// 初始化翻译器
if (!isPDFPage()) {
  const translator = new SmartWebTranslator();

  // 导出到全局以便调试
  window.smartTranslator = translator;
}