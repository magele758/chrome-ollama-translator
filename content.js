// 增强版内容脚本 - 智能翻译系统
class SmartWebTranslator {
  constructor() {
    console.log('🏗️ SmartWebTranslator constructor called');

    try {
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

      // 标记实例状态
      this.isInitialized = false;
      this.initializationPromise = null;

      console.log('✅ SmartWebTranslator属性初始化完成');
      console.log('🚀 开始异步初始化...');

      // 开始异步初始化
      this.initializationPromise = this.init().then(() => {
        this.isInitialized = true;
        console.log('🎉 SmartWebTranslator异步初始化完成');

        // 确保全局变量被正确设置
        if (!window.smartTranslator) {
          window.smartTranslator = this;
          console.log('🔧 异步初始化后设置全局变量');
        }
        return this;
      }).catch(error => {
        console.error('💥 异步初始化失败:', error);
        console.error('错误详情:', error.stack);
        // 不要抛出错误，让构造函数正常完成
        this.isInitialized = false;
        return this;
      });

      console.log('✅ SmartWebTranslator构造函数完成');

    } catch (error) {
      console.error('💥 构造函数执行错误:', error);
      console.error('错误堆栈:', error.stack);
      // 即使出错也要确保实例基本可用
      this.isInitialized = false;
      this.initializationPromise = Promise.resolve(this);
    }
  }

  async init() {
    console.log('SmartWebTranslator initializing...');

    try {
      this.settings = await this.getSettings();
      console.log('Settings loaded:', this.settings);
    } catch (error) {
      console.error('Error loading settings:', error);
      // 使用默认设置
      this.settings = {
        isEnabled: true,
        model: 'qwen3:latest',
        targetLanguage: 'zh-CN',
        maxTextLength: 300,
        concurrentLimit: 3,
        batchSize: 5
      };
    }

    try {
      this.loadButtonPosition(); // 加载保存的位置
      console.log('Button position loaded:', this.buttonPosition);
    } catch (error) {
      console.error('Error loading button position:', error);
    }

    try {
      this.createFloatingButton();
      console.log('Floating button created successfully');
    } catch (error) {
      console.error('Error creating floating button:', error);
    }

    try {
      this.initSelectionTranslation();
      this.initKeyboardShortcuts();
      console.log('Selection translation and keyboard shortcuts initialized');
    } catch (error) {
      console.error('Error initializing additional features:', error);
    }

    console.log('SmartWebTranslator initialized successfully');

    // 监听设置变化
    try {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'toggleTranslation') {
          this.togglePageTranslation();
        }
      });
    } catch (error) {
      console.error('Error setting up message listener:', error);
    }
  }

  async getSettings() {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
          if (chrome.runtime.lastError) {
            console.warn('Error getting settings:', chrome.runtime.lastError);
            // 返回默认设置
            resolve({
              isEnabled: true,
              model: 'qwen3:latest',
              targetLanguage: 'zh-CN',
              maxTextLength: 300,
              concurrentLimit: 3,
              batchSize: 5
            });
          } else {
            resolve(response || {
              isEnabled: true,
              model: 'qwen3:latest',
              targetLanguage: 'zh-CN',
              maxTextLength: 300,
              concurrentLimit: 3,
              batchSize: 5
            });
          }
        });
      } catch (error) {
        console.error('Error in getSettings:', error);
        // 返回默认设置
        resolve({
          isEnabled: true,
          model: 'qwen3:latest',
          targetLanguage: 'zh-CN',
          maxTextLength: 300,
          concurrentLimit: 3,
          batchSize: 5
        });
      }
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
    console.log('Creating floating button...');

    const button = document.createElement('div');
    button.id = 'smart-translator-btn';

    // 直接设置按钮的内联样式
    button.style.cssText = `
      position: fixed !important;
      left: ${this.buttonPosition.x}px !important;
      top: ${this.buttonPosition.y}px !important;
      z-index: 10000 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      user-select: none !important;
      pointer-events: auto !important;
    `;

    button.innerHTML = `
      <div class="translator-icon" id="translator-icon" style="
        width: 50px !important;
        height: 50px !important;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
        border-radius: 50% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 20px !important;
        cursor: pointer !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
        transition: all 0.3s ease !important;
        position: relative !important;
        overflow: hidden !important;
      ">
        <span class="icon-text" style="
          z-index: 2 !important;
          pointer-events: none !important;
          color: white !important;
        ">🌐</span>
        <div class="drag-handle" title="拖拽移动" style="
          position: absolute !important;
          top: 2px !important;
          right: 2px !important;
          font-size: 10px !important;
          line-height: 1 !important;
          color: rgba(255,255,255,0.8) !important;
          cursor: grab !important;
          padding: 4px !important;
          border-radius: 3px !important;
          transition: all 0.2s ease !important;
          pointer-events: auto !important;
          z-index: 999 !important;
          width: 16px !important;
          height: 16px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          background: rgba(0,0,0,0.1) !important;
          border: 1px solid rgba(255,255,255,0.3) !important;
          user-select: none !important;
        ">⋮⋮</div>
      </div>
      <div class="translator-menu menu-left-bottom" id="translator-menu" style="
        display: none !important;
        position: fixed !important;
        background: white !important;
        border-radius: 12px !important;
        box-shadow: 0 8px 32px rgba(0,0,0,0.25) !important;
        padding: 8px !important;
        min-width: 160px !important;
        border: 2px solid #667eea !important;
        z-index: 10001 !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      ">
        <div class="menu-item" id="translate-page" style="
          display: flex !important;
          align-items: center !important;
          padding: 10px 12px !important;
          cursor: pointer !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
          font-size: 13px !important;
          color: #333 !important;
          margin: 2px 0 !important;
        ">
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">📄</span>
          <span>翻译页面</span>
        </div>
        <div class="menu-item" id="stop-translation" style="
          display: none !important;
          align-items: center !important;
          padding: 10px 12px !important;
          cursor: pointer !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
          font-size: 13px !important;
          color: #333 !important;
          margin: 2px 0 !important;
        ">
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">⏹️</span>
          <span>停止翻译</span>
        </div>
        <div class="menu-item" id="toggle-display" style="
          display: flex !important;
          align-items: center !important;
          padding: 10px 12px !important;
          cursor: pointer !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
          font-size: 13px !important;
          color: #333 !important;
          margin: 2px 0 !important;
        ">
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">👁️</span>
          <span>切换显示</span>
        </div>
        <div class="menu-item" id="clear-translations" style="
          display: flex !important;
          align-items: center !important;
          padding: 10px 12px !important;
          cursor: pointer !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
          font-size: 13px !important;
          color: #333 !important;
          margin: 2px 0 !important;
        ">
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">🧹</span>
          <span>清除翻译</span>
        </div>
        <div class="menu-item" id="open-settings" style="
          display: flex !important;
          align-items: center !important;
          padding: 10px 12px !important;
          cursor: pointer !important;
          border-radius: 8px !important;
          transition: all 0.2s ease !important;
          font-size: 13px !important;
          color: #333 !important;
          margin: 2px 0 !important;
        ">
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">⚙️</span>
          <span>设置</span>
        </div>
      </div>
      <div class="translation-progress" id="translation-progress" style="
        display: none !important;
        position: absolute !important;
        bottom: -40px !important;
        right: 0 !important;
        background: rgba(255,255,255,0.95) !important;
        border-radius: 8px !important;
        padding: 8px 12px !important;
        min-width: 120px !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
        border: 1px solid #667eea !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      ">
        <div class="progress-bar" style="
          width: 100% !important;
          height: 4px !important;
          background: #f0f0f0 !important;
          border-radius: 2px !important;
          overflow: hidden !important;
          margin-bottom: 4px !important;
        ">
          <div class="progress-fill" style="
            height: 100% !important;
            background: linear-gradient(90deg, #667eea, #764ba2) !important;
            transition: width 0.3s ease !important;
            width: 0% !important;
          "></div>
        </div>
        <div class="progress-text" style="
          font-size: 11px !important;
          color: #666 !important;
          text-align: center !important;
        ">翻译中... 0/0</div>
      </div>
    `;

    console.log('Button HTML created with inline styles');

    // 添加基础的CSS动画支持
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3) !important; }
        50% { box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6) !important; }
        100% { box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3) !important; }
      }

      .translator-icon:hover {
        transform: scale(1.05) !important;
        box-shadow: 0 6px 20px rgba(0,0,0,0.2) !important;
      }

      .translator-icon.translating {
        animation: pulse 2s infinite !important;
      }

      .translator-icon.dragging {
        transform: scale(1.1) !important;
        box-shadow: 0 8px 25px rgba(0,0,0,0.3) !important;
        cursor: grabbing !important;
      }

      .drag-handle:hover {
        background: rgba(255,255,255,0.3) !important;
        color: rgba(255,255,255,1) !important;
        transform: scale(1.2) !important;
      }

      .drag-handle:active {
        cursor: grabbing !important;
        background: rgba(255,255,255,0.4) !important;
      }

      .menu-item:hover {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
        color: white !important;
        transform: translateX(2px) !important;
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(button);

    console.log('Button added to DOM with inline styles');

    // 添加事件监听
    try {
      this.attachButtonEvents(button);
      this.attachDragEvents(button);
      console.log('Events attached successfully');
    } catch (error) {
      console.error('Error attaching events:', error);
    }
  }

  attachButtonEvents(button) {
    const icon = button.querySelector('.translator-icon');
    const menu = button.querySelector('.translator-menu');

    // 注意：主图标的点击事件现在在 attachDragEvents 中处理
    // 这里只处理菜单项的点击事件

    button.querySelector('#translate-page').addEventListener('click', (e) => {
      e.stopPropagation();
      this.translatePage();
      menu.style.display = 'none';
    });

    button.querySelector('#stop-translation').addEventListener('click', (e) => {
      e.stopPropagation();
      this.stopTranslation();
      menu.style.display = 'none';
    });

    button.querySelector('#toggle-display').addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleTranslationDisplay();
      menu.style.display = 'none';
    });

    button.querySelector('#clear-translations').addEventListener('click', (e) => {
      e.stopPropagation();
      this.clearAllTranslations();
      menu.style.display = 'none';
    });

    button.querySelector('#open-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      try {
        // 通过background script打开设置页面
        chrome.runtime.sendMessage({ action: 'openOptionsPage' });
      } catch (error) {
        console.warn('无法打开设置页面:', error);
        this.showNotification('设置功能暂不可用', 'warning');
      }
      menu.style.display = 'none';
    });

    // 点击页面其他地方关闭菜单
    document.addEventListener('click', (e) => {
      if (!button.contains(e.target)) {
        menu.style.display = 'none';
      }
    });
  }

  // 添加拖拽功能 - 解决事件冲突版本
  attachDragEvents(button) {
    const dragHandle = button.querySelector('.drag-handle');
    const menu = button.querySelector('.translator-menu');
    const icon = button.querySelector('.translator-icon');

    if (!dragHandle) {
      console.error('❌ 拖拽手柄未找到！');
      return;
    }

    console.log('✅ 开始配置无冲突拖拽系统');

    // 拖拽状态管理
    let dragState = {
      isDragging: false,
      isMouseDown: false,
      startX: 0,
      startY: 0,
      startLeft: 0,
      startTop: 0,
      hasMoved: false,
      downTime: 0
    };

    // 1. 拖拽手柄 - 只处理拖拽，不处理点击
    dragHandle.addEventListener('mousedown', function(e) {
      console.log('🎯 拖拽手柄 mousedown - 开始拖拽序列');

      // 立即阻止事件传播，避免冲突
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      startDrag(e);
    }, { capture: true }); // 使用捕获阶段，优先处理

    // 2. 主图标 - 只处理点击，延迟执行避免与拖拽冲突
    icon.addEventListener('click', function(e) {
      console.log('🖱️ 主图标点击检测');

      // 如果刚刚完成拖拽，忽略点击
      if (dragState.hasMoved) {
        console.log('🚫 忽略点击：刚完成拖拽');
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // 延迟执行，确保不与拖拽冲突
      setTimeout(() => {
        if (!dragState.isDragging && !dragState.hasMoved) {
          console.log('✅ 执行菜单切换');
          toggleMenu();
        }
      }, 50);
    });

    // 拖拽开始函数
    function startDrag(e) {
      console.log('🚀 启动拖拽模式');

      dragState = {
        isDragging: false, // 还未开始真正拖拽
        isMouseDown: true,
        startX: e.clientX,
        startY: e.clientY,
        startLeft: button.getBoundingClientRect().left,
        startTop: button.getBoundingClientRect().top,
        hasMoved: false,
        downTime: Date.now()
      };

      // 关闭菜单
      if (menu) {
        menu.style.display = 'none';
      }

      // 添加拖拽预备样式
      dragHandle.style.cursor = 'grabbing';
      dragHandle.style.background = 'rgba(255,255,255,0.4)';

      // 绑定全局事件
      document.addEventListener('mousemove', handleMouseMove, { passive: false, capture: true });
      document.addEventListener('mouseup', handleMouseUp, { passive: false, capture: true });

      console.log('📊 拖拽初始数据:', dragState);
    }

    // 鼠标移动处理
    function handleMouseMove(e) {
      if (!dragState.isMouseDown) return;

      const deltaX = e.clientX - dragState.startX;
      const deltaY = e.clientY - dragState.startY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // 移动阈值判断（避免微小移动被认为是拖拽）
      if (distance > 5 && !dragState.isDragging) {
        dragState.isDragging = true;
        dragState.hasMoved = true;
        console.log('🔄 开始真正拖拽');

        // 添加拖拽样式
        icon.classList.add('dragging');
      }

      if (dragState.isDragging) {
        e.preventDefault();
        e.stopPropagation();

        // 计算新位置
        const newLeft = dragState.startLeft + deltaX;
        const newTop = dragState.startTop + deltaY;

        // 边界限制
        const maxLeft = window.innerWidth - 60;
        const maxTop = window.innerHeight - 60;
        const finalLeft = Math.max(10, Math.min(newLeft, maxLeft));
        const finalTop = Math.max(10, Math.min(newTop, maxTop));

        // 更新位置
        button.style.left = finalLeft + 'px';
        button.style.top = finalTop + 'px';
        this.buttonPosition = { x: finalLeft, y: finalTop };

        // 偶尔输出位置信息
        if (Math.random() < 0.1) {
          console.log('🔄 拖拽中:', { left: finalLeft, top: finalTop });
        }
      }
    }

    // 鼠标释放处理
    function handleMouseUp(e) {
      console.log('🏁 鼠标释放 - 结束拖拽序列');

      const wasDragging = dragState.isDragging;

      // 清理全局事件
      document.removeEventListener('mousemove', handleMouseMove, { capture: true });
      document.removeEventListener('mouseup', handleMouseUp, { capture: true });

      // 恢复样式
      icon.classList.remove('dragging');
      dragHandle.style.cursor = 'grab';
      dragHandle.style.background = 'rgba(0,0,0,0.1)';

      // 保存位置（如果有拖拽）
      if (wasDragging) {
        this.saveButtonPosition();
        console.log('💾 拖拽位置已保存');
      }

      // 重置状态（延迟重置hasMoved，避免影响点击检测）
      dragState.isMouseDown = false;
      dragState.isDragging = false;

      setTimeout(() => {
        dragState.hasMoved = false;
        console.log('🔄 拖拽状态已重置');
      }, 100);
    }

    // 菜单切换函数
    function toggleMenu() {
      console.log('📱 切换菜单显示状态');
      const isVisible = menu.style.display === 'block';

      if (!isVisible) {
        // 重新计算菜单位置
        this.positionMenuLeftBottom(menu);
        menu.style.display = 'block';
        console.log('📱 菜单已显示');
      } else {
        menu.style.display = 'none';
        console.log('📱 菜单已隐藏');
      }
    }

    // 绑定函数到实例
    handleMouseMove = handleMouseMove.bind(this);
    handleMouseUp = handleMouseUp.bind(this);
    toggleMenu = toggleMenu.bind(this);

    // 手柄hover效果（简化，避免冲突）
    dragHandle.addEventListener('mouseenter', () => {
      if (!dragState.isDragging) {
        dragHandle.style.background = 'rgba(255,255,255,0.3)';
        dragHandle.style.transform = 'scale(1.1)';
      }
    });

    dragHandle.addEventListener('mouseleave', () => {
      if (!dragState.isDragging) {
        dragHandle.style.background = 'rgba(0,0,0,0.1)';
        dragHandle.style.transform = 'scale(1)';
      }
    });

    console.log('🎉 无冲突拖拽系统配置完成');
  }

  // 定位菜单到左下角
  positionMenuLeftBottom(menu) {
    const button = document.getElementById('smart-translator-btn');
    if (!button) return;

    const buttonRect = button.getBoundingClientRect();

    // 计算菜单的绝对位置
    const menuLeft = buttonRect.left - 10; // 稍微左偏一点
    const menuTop = buttonRect.bottom + 5; // 在按钮下方

    // 确保菜单不会超出视窗
    const maxLeft = window.innerWidth - 180; // 菜单宽度约160px + 20px边距
    const maxTop = window.innerHeight - 200; // 菜单高度约180px + 20px边距

    const finalLeft = Math.max(10, Math.min(menuLeft, maxLeft));
    const finalTop = Math.max(10, Math.min(menuTop, maxTop));

    // 使用fixed定位，设置计算出的绝对位置
    menu.style.position = 'fixed';
    menu.style.left = finalLeft + 'px';
    menu.style.top = finalTop + 'px';
    menu.style.bottom = 'auto';
    menu.style.transform = 'none';

    console.log('菜单定位到:', { left: finalLeft, top: finalTop });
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

    if (stopButton) {
      stopButton.style.display = isTranslating ? 'block' : 'none';
    }

    if (translateButton) {
      translateButton.style.display = isTranslating ? 'none' : 'block';
    }

    if (progressElement) {
      if (isTranslating && progress) {
        progressElement.style.display = 'block';
        const progressBar = progressElement.querySelector('.progress-fill');
        const progressText = progressElement.querySelector('.progress-text');

        const percentage = Math.round((progress.completed / progress.total) * 100);
        if (progressBar) {
          progressBar.style.width = percentage + '%';
        }
        if (progressText) {
          progressText.textContent = `翻译中... ${progress.completed}/${progress.total}`;
        }
      } else {
        progressElement.style.display = 'none';
      }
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
      wrapper.dataset.displayMode = 'inline'; // 'original', 'inline', 'translated'

      // 创建原文和翻译的结构：原文 [翻译]
      wrapper.innerHTML = `
        <span class="original-text">${originalText}</span>
        <span class="translation-inline">[${translatedText}]</span>
      `;

      // 替换原文本节点
      parent.replaceChild(wrapper, textNode);

      // 添加点击切换功能
      wrapper.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleTextNodeDisplay(wrapper);
      });

      // 添加提示
      wrapper.title = '点击切换显示模式';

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
      case 'inline':
        // 切换到只显示原文
        wrapper.innerHTML = `<span class="original-text">${originalText}</span>`;
        wrapper.dataset.displayMode = 'original';
        wrapper.title = '点击查看翻译';
        break;
      case 'original':
        // 切换到只显示翻译
        wrapper.innerHTML = `<span class="translated-text">${translatedText}</span>`;
        wrapper.dataset.displayMode = 'translated';
        wrapper.title = '点击查看原文和翻译';
        break;
      case 'translated':
        // 切换回内联显示（原文 [翻译]）
        wrapper.innerHTML = `
          <span class="original-text">${originalText}</span>
          <span class="translation-inline">[${translatedText}]</span>
        `;
        wrapper.dataset.displayMode = 'inline';
        wrapper.title = '点击切换显示模式';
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

  // 获取实例状态信息
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      isTranslating: this.isTranslating,
      hasButton: !!document.getElementById('smart-translator-btn'),
      translatedCount: this.translatedElements.size,
      version: '2.1.7-event-conflict-fix'
    };
  }

  // 等待初始化完成
  async waitForInitialization() {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
    return this.isInitialized;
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
  console.log('=== Smart Web Translator v2.1.7-event-conflict-fix ===');
  console.log('加载时间:', new Date().toLocaleTimeString());
  console.log('PDF检查通过，开始创建实例...');

  let translator = null;

  try {
    console.log('step 1: 创建SmartWebTranslator实例...');
    translator = new SmartWebTranslator();
    console.log('step 2: 实例创建成功，类型:', typeof translator);
    console.log('step 3: 实例方法检查:', {
      hasInit: typeof translator.init === 'function',
      hasCreateButton: typeof translator.createFloatingButton === 'function',
      hasGetStatus: typeof translator.getStatus === 'function'
    });

    console.log('step 4: 设置全局变量...');
    window.smartTranslator = translator;

    console.log('step 5: 验证全局变量设置...');
    console.log('全局变量类型:', typeof window.smartTranslator);
    console.log('全局变量是否为同一实例:', window.smartTranslator === translator);

    console.log('step 6: 检查实例状态...');
    if (window.smartTranslator && typeof window.smartTranslator.getStatus === 'function') {
      console.log('实例状态:', window.smartTranslator.getStatus());
    }

    console.log('✅ SmartWebTranslator实例创建并设置成功');

    // 验证实例是否正确创建
    if (window.smartTranslator && typeof window.smartTranslator.init === 'function') {
      console.log('✅ SmartWebTranslator实例验证通过');
    } else {
      console.warn('⚠️ SmartWebTranslator实例验证失败');
    }

  } catch (error) {
    console.error('❌ 创建SmartWebTranslator实例时出错:', error);
    console.error('错误堆栈:', error.stack);
    console.log('错误发生时translator值:', translator);

    // 尝试创建一个简化版本
    try {
      console.log('尝试创建简化版本...');

      // 创建一个最简单的悬浮按钮
      const button = document.createElement('div');
      button.id = 'smart-translator-btn-fallback';
      button.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        width: 50px;
        height: 50px;
        background: #667eea;
        border-radius: 50%;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      `;
      button.innerHTML = '🌐';
      button.title = '翻译器 (简化版)';

      document.body.appendChild(button);
      console.log('Fallback按钮创建成功');

      // 创建简化的全局对象
      window.smartTranslator = {
        isSimplified: true,
        version: 'fallback',
        element: button,
        error: error.message
      };

      console.log('简化版全局对象创建成功');

    } catch (fallbackError) {
      console.error('❌ 连简化版本都创建失败:', fallbackError);
    }
  }

  // 最终验证
  setTimeout(() => {
    console.log('=== 最终验证 ===');
    console.log('window.smartTranslator存在:', !!window.smartTranslator);
    console.log('window.smartTranslator类型:', typeof window.smartTranslator);
    if (window.smartTranslator) {
      console.log('是否简化版:', !!window.smartTranslator.isSimplified);
      if (!window.smartTranslator.isSimplified && window.smartTranslator.getStatus) {
        console.log('最终状态:', window.smartTranslator.getStatus());
      }
    }
  }, 1000);

} else {
  console.log('PDF页面检测到，跳过翻译器初始化');
}