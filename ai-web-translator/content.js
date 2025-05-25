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
        targetLanguage: 'zh-CN',
        activeModelId: '',
        maxTextLength: 300,
        concurrentLimit: 3,
        batchSize: 5,
        timeout: 30,
        showThinkingProcess: false,
        enableImageUnderstanding: false,
        models: {}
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

    // 初始化图片理解功能
    if (this.settings?.enableImageUnderstanding) {
      this.initImageUnderstanding();
    }
  }

  async getSettings() {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
          if (chrome.runtime.lastError) {
            console.warn('Error getting settings:', chrome.runtime.lastError);
            // 返回默认设置（新格式）
            resolve({
              isEnabled: true,
              targetLanguage: 'zh-CN',
              activeModelId: '',
              maxTextLength: 300,
              concurrentLimit: 3,
              batchSize: 5,
              timeout: 30,
              showThinkingProcess: false,
              enableImageUnderstanding: false,
              models: {}
            });
          } else {
            resolve(response || {
              isEnabled: true,
              targetLanguage: 'zh-CN',
              activeModelId: '',
              maxTextLength: 300,
              concurrentLimit: 3,
              batchSize: 5,
              timeout: 30,
              showThinkingProcess: false,
              enableImageUnderstanding: false,
              models: {}
            });
          }
        });
      } catch (error) {
        console.error('Error in getSettings:', error);
        // 返回默认设置（新格式）
        resolve({
          isEnabled: true,
          targetLanguage: 'zh-CN',
          activeModelId: '',
          maxTextLength: 300,
          concurrentLimit: 3,
          batchSize: 5,
          timeout: 30,
          showThinkingProcess: false,
          enableImageUnderstanding: false,
          models: {}
        });
      }
    });
  }

  // 加载按钮位置
  loadButtonPosition() {
    try {
      const saved = localStorage.getItem('smart-translator-position');
      if (saved) {
        const position = JSON.parse(saved);
        console.log('📍 加载保存的位置:', position);

        // 验证位置是否合理
        if (this.isValidPosition(position)) {
          this.buttonPosition.x = position.x;
          this.buttonPosition.y = position.y;
          console.log('✅ 位置验证通过');
        } else {
          console.log('❌ 保存的位置无效，使用默认位置');
          this.setDefaultPosition();
        }
      } else {
        console.log('📍 没有保存的位置，使用默认位置');
        this.setDefaultPosition();
      }
    } catch (error) {
      console.error('❌ 加载位置时出错:', error);
      this.setDefaultPosition();
    }

    console.log('📍 最终按钮位置:', this.buttonPosition);
  }

  // 验证位置是否合理
  isValidPosition(position) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const buttonSize = 50;
    const margin = 10;

    // 检查位置是否在合理范围内
    return position &&
           typeof position.x === 'number' &&
           typeof position.y === 'number' &&
           position.x >= margin &&
           position.x <= viewportWidth - buttonSize - margin &&
           position.y >= margin &&
           position.y <= viewportHeight - buttonSize - margin;
  }

  // 设置默认位置
  setDefaultPosition() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    this.buttonPosition = {
      x: viewportWidth - 70,
      y: viewportHeight - 200
    };

    console.log('📍 设置默认位置:', this.buttonPosition);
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
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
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
        cursor: grab !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        position: relative !important;
        overflow: hidden !important;
      ">
        <span class="icon-text" style="
          z-index: 2 !important;
          pointer-events: none !important;
          color: white !important;
          transition: transform 0.3s ease !important;
        ">🌐</span>
        <div class="ripple-effect" style="
          position: absolute !important;
          top: 50% !important;
          left: 50% !important;
          width: 0 !important;
          height: 0 !important;
          border-radius: 50% !important;
          background: rgba(255,255,255,0.3) !important;
          transform: translate(-50%, -50%) !important;
          transition: all 0.6s ease !important;
          pointer-events: none !important;
        "></div>
      </div>
      <div class="translator-menu" id="translator-menu" style="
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
        backdrop-filter: blur(10px) !important;
        transform: scale(0.9) translateY(-10px) !important;
        opacity: 0 !important;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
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
        <div class="menu-divider" style="
          height: 1px !important;
          background: #eee !important;
          margin: 4px 0 !important;
        "></div>
        <div class="menu-item" id="reset-position" style="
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
          <span class="menu-icon" style="margin-right: 8px !important; font-size: 14px !important;">📍</span>
          <span>重置位置</span>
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

    console.log('Button HTML created with enhanced styles');

    // 添加增强的CSS动画支持
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3) !important; }
        50% { box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6) !important; }
        100% { box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3) !important; }
      }

      @keyframes ripple {
        from {
          width: 0 !important;
          height: 0 !important;
          opacity: 1 !important;
        }
        to {
          width: 100px !important;
          height: 100px !important;
          opacity: 0 !important;
        }
      }

      @keyframes menuSlideIn {
        from {
          opacity: 0 !important;
          transform: scale(0.9) translateY(-10px) !important;
        }
        to {
          opacity: 1 !important;
          transform: scale(1) translateY(0) !important;
        }
      }

      @keyframes buttonBounce {
        0%, 100% { transform: scale(1) !important; }
        50% { transform: scale(1.1) !important; }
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

      .translator-icon.snapping {
        animation: buttonBounce 0.4s ease !important;
      }

      .translator-menu.show {
        display: block !important;
        animation: menuSlideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        opacity: 1 !important;
        transform: scale(1) translateY(0) !important;
      }

      .menu-item:hover {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
        color: white !important;
        transform: translateX(2px) !important;
      }

      .ripple-effect.animate {
        animation: ripple 0.6s ease-out !important;
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(button);

    console.log('Enhanced button added to DOM');

    // 添加事件监听
    try {
      this.attachEnhancedEvents(button);
      console.log('Enhanced events attached successfully');
    } catch (error) {
      console.error('Error attaching events:', error);
    }
  }

  attachEnhancedEvents(button) {
    const icon = button.querySelector('.translator-icon');
    const menu = button.querySelector('.translator-menu');
    const rippleEffect = button.querySelector('.ripple-effect');

    console.log('🎯 配置增强交互系统...');

    // 状态管理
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

    let hoverState = {
      isHovering: false,
      hoverTimeout: null,
      leaveTimeout: null
    };

    // 边缘吸附配置
    const SNAP_THRESHOLD = 30; // 吸附阈值
    const EDGE_MARGIN = 10; // 边缘边距
    const SAFE_ZONE = 60; // 安全区域

    // 1. 鼠标按下事件 - 整个按钮都可拖拽
    icon.addEventListener('mousedown', function(e) {
      console.log('🖱️ 按钮按下，准备拖拽');

      e.preventDefault();
      e.stopPropagation();

      // 触发涟漪效果
      triggerRippleEffect(e);

      // 隐藏菜单
      hideMenu();

      startDrag(e);
    }, { capture: true });

    // 2. Hover事件 - 显示/隐藏菜单
    icon.addEventListener('mouseenter', function(e) {
      if (dragState.isDragging) return;

      console.log('🎯 鼠标进入按钮区域');
      hoverState.isHovering = true;

      // 清除离开延时
      if (hoverState.leaveTimeout) {
        clearTimeout(hoverState.leaveTimeout);
        hoverState.leaveTimeout = null;
      }

      // 延迟显示菜单，避免误触
      hoverState.hoverTimeout = setTimeout(() => {
        if (hoverState.isHovering && !dragState.isDragging) {
          showMenu();
        }
      }, 300);
    });

    icon.addEventListener('mouseleave', function(e) {
      console.log('🎯 鼠标离开按钮区域');
      hoverState.isHovering = false;

      // 清除显示延时
      if (hoverState.hoverTimeout) {
        clearTimeout(hoverState.hoverTimeout);
        hoverState.hoverTimeout = null;
      }

      // 延迟隐藏菜单，给用户时间移动到菜单
      hoverState.leaveTimeout = setTimeout(() => {
        if (!hoverState.isHovering) {
          hideMenu();
        }
      }, 200);
    });

    // 3. 菜单hover事件 - 保持菜单显示
    menu.addEventListener('mouseenter', function(e) {
      console.log('🎯 鼠标进入菜单区域');
      hoverState.isHovering = true;

      if (hoverState.leaveTimeout) {
        clearTimeout(hoverState.leaveTimeout);
        hoverState.leaveTimeout = null;
      }
    });

    menu.addEventListener('mouseleave', function(e) {
      console.log('🎯 鼠标离开菜单区域');
      hoverState.isHovering = false;

      hoverState.leaveTimeout = setTimeout(() => {
        hideMenu();
      }, 200);
    });

    // 4. 菜单项点击事件
    setupMenuEvents(menu);

    // 5. 全局点击事件 - 隐藏菜单
    document.addEventListener('click', function(e) {
      if (!button.contains(e.target)) {
        hideMenu();
      }
    });

    // 6. 窗口大小变化事件 - 位置保护
    window.addEventListener('resize', function() {
      console.log('🔄 窗口大小变化，检查按钮位置');
      protectButtonPosition();
    });

    // === 内部函数 ===

    // 开始拖拽
    function startDrag(e) {
      console.log('🚀 开始拖拽序列');

      dragState = {
        isDragging: false,
        isMouseDown: true,
        startX: e.clientX,
        startY: e.clientY,
        startLeft: this.buttonPosition.x,
        startTop: this.buttonPosition.y,
        hasMoved: false,
        downTime: Date.now()
      };

      // 添加拖拽样式
      icon.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';

      // 绑定全局事件
      document.addEventListener('mousemove', handleMouseMove, { passive: false, capture: true });
      document.addEventListener('mouseup', handleMouseUp, { passive: false, capture: true });

      console.log('🎯 拖拽初始位置:', this.buttonPosition);
    }

    // 处理鼠标移动
    function handleMouseMove(e) {
      if (!dragState.isMouseDown) return;

      const deltaX = e.clientX - dragState.startX;
      const deltaY = e.clientY - dragState.startY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // 开始真正拖拽的阈值
      if (distance > 5 && !dragState.isDragging) {
        dragState.isDragging = true;
        dragState.hasMoved = true;

        console.log('🔄 进入拖拽状态');
        icon.classList.add('dragging');

        // 隐藏菜单
        hideMenu();
      }

      if (dragState.isDragging) {
        e.preventDefault();
        e.stopPropagation();

        // 计算新位置 - 基于初始位置和鼠标偏移
        let newLeft = dragState.startLeft + deltaX;
        let newTop = dragState.startTop + deltaY;

        // 边界限制和边缘吸附
        const result = calculateSnappedPosition(newLeft, newTop);

        // 更新按钮位置
        button.style.left = result.x + 'px';
        button.style.top = result.y + 'px';

        // 显示吸附提示
        if (result.snapped) {
          showSnapIndicator(result.snapType);
        }

        // 调试日志（偶尔输出）
        if (Math.random() < 0.05) {
          console.log('🖱️ 拖拽位置:', {
            mouse: { x: e.clientX, y: e.clientY },
            delta: { x: deltaX, y: deltaY },
            newPos: { x: result.x, y: result.y }
          });
        }
      }
    }

    // 处理鼠标释放
    function handleMouseUp(e) {
      console.log('🏁 结束拖拽序列');

      const wasDragging = dragState.isDragging;

      // 清理全局事件
      document.removeEventListener('mousemove', handleMouseMove, { capture: true });
      document.removeEventListener('mouseup', handleMouseUp, { capture: true });

      // 恢复样式
      icon.classList.remove('dragging');
      icon.style.cursor = 'grab';
      document.body.style.userSelect = '';

      // 如果有拖拽，保存最终位置并显示吸附动画
      if (wasDragging) {
        // 获取按钮当前的实际位置
        const currentRect = button.getBoundingClientRect();
        const finalPosition = {
          x: currentRect.left,
          y: currentRect.top
        };

        // 应用边界保护和吸附
        const result = calculateSnappedPosition(finalPosition.x, finalPosition.y);

        // 更新到最终位置
        button.style.left = result.x + 'px';
        button.style.top = result.y + 'px';
        this.buttonPosition = { x: result.x, y: result.y };

        // 保存位置
        this.saveButtonPosition();

        // 显示吸附动画
        icon.classList.add('snapping');

        setTimeout(() => {
          icon.classList.remove('snapping');
        }, 400);

        console.log('💾 位置已保存:', this.buttonPosition);
      }

      // 重置拖拽状态
      dragState.isMouseDown = false;
      dragState.isDragging = false;

      // 延迟重置移动标记，避免影响后续交互
      setTimeout(() => {
        dragState.hasMoved = false;
      }, 100);
    }

    // 计算边缘吸附位置
    function calculateSnappedPosition(x, y) {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const buttonWidth = 50;
      const buttonHeight = 50;

      let finalX = x;
      let finalY = y;
      let snapped = false;
      let snapType = '';

      // 边界保护 - 确保按钮不会完全超出视窗
      const minX = EDGE_MARGIN;
      const maxX = viewportWidth - buttonWidth - EDGE_MARGIN;
      const minY = EDGE_MARGIN;
      const maxY = viewportHeight - buttonHeight - EDGE_MARGIN;

      finalX = Math.max(minX, Math.min(finalX, maxX));
      finalY = Math.max(minY, Math.min(finalY, maxY));

      // 左右边缘吸附
      if (finalX <= SNAP_THRESHOLD) {
        finalX = EDGE_MARGIN;
        snapped = true;
        snapType = 'left';
      } else if (finalX >= viewportWidth - buttonWidth - SNAP_THRESHOLD) {
        finalX = viewportWidth - buttonWidth - EDGE_MARGIN;
        snapped = true;
        snapType = 'right';
      }

      // 上下边缘吸附
      if (finalY <= SNAP_THRESHOLD) {
        finalY = EDGE_MARGIN;
        snapped = true;
        snapType = snapType ? `${snapType}-top` : 'top';
      } else if (finalY >= viewportHeight - buttonHeight - SNAP_THRESHOLD) {
        finalY = viewportHeight - buttonHeight - EDGE_MARGIN;
        snapped = true;
        snapType = snapType ? `${snapType}-bottom` : 'bottom';
      }

      // 调试日志
      if (snapped) {
        console.log('🧲 位置吸附:', {
          original: { x, y },
          final: { x: finalX, y: finalY },
          snapType,
          viewport: { width: viewportWidth, height: viewportHeight }
        });
      }

      return { x: finalX, y: finalY, snapped, snapType };
    }

    // 显示菜单
    function showMenu() {
      console.log('📱 显示菜单');

      // 计算菜单位置
      const menuPosition = calculateMenuPosition();

      // 设置菜单位置
      menu.style.left = menuPosition.x + 'px';
      menu.style.top = menuPosition.y + 'px';

      // 显示菜单
      menu.style.display = 'block';
      menu.classList.add('show');

      // 重新计算位置，确保完全可见
      setTimeout(() => {
        adjustMenuPosition();
      }, 50);
    }

    // 隐藏菜单
    function hideMenu() {
      console.log('📱 隐藏菜单');
      menu.classList.remove('show');

      setTimeout(() => {
        if (!menu.classList.contains('show')) {
          menu.style.display = 'none';
        }
      }, 300);
    }

    // 计算菜单位置
    function calculateMenuPosition() {
      const buttonRect = button.getBoundingClientRect();
      const menuWidth = 180; // 预估菜单宽度
      const menuHeight = 200; // 预估菜单高度
      const gap = 10;

      let x = buttonRect.left;
      let y = buttonRect.bottom + gap;

      // 水平位置调整
      if (x + menuWidth > window.innerWidth - 20) {
        x = buttonRect.right - menuWidth;
      }
      if (x < 20) {
        x = 20;
      }

      // 垂直位置调整
      if (y + menuHeight > window.innerHeight - 20) {
        y = buttonRect.top - menuHeight - gap;
      }
      if (y < 20) {
        y = 20;
      }

      return { x, y };
    }

    // 微调菜单位置，确保完全可见
    function adjustMenuPosition() {
      const menuRect = menu.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let adjustX = 0;
      let adjustY = 0;

      // 水平溢出检查
      if (menuRect.right > viewportWidth - 10) {
        adjustX = viewportWidth - menuRect.right - 10;
      }
      if (menuRect.left < 10) {
        adjustX = 10 - menuRect.left;
      }

      // 垂直溢出检查
      if (menuRect.bottom > viewportHeight - 10) {
        adjustY = viewportHeight - menuRect.bottom - 10;
      }
      if (menuRect.top < 10) {
        adjustY = 10 - menuRect.top;
      }

      // 应用调整
      if (adjustX !== 0 || adjustY !== 0) {
        const currentLeft = parseInt(menu.style.left);
        const currentTop = parseInt(menu.style.top);

        menu.style.left = (currentLeft + adjustX) + 'px';
        menu.style.top = (currentTop + adjustY) + 'px';

        console.log('📱 菜单位置已微调:', { adjustX, adjustY });
      }
    }

    // 位置保护 - 防止按钮跑到屏幕外
    function protectButtonPosition() {
      const result = calculateSnappedPosition(this.buttonPosition.x, this.buttonPosition.y);

      if (result.x !== this.buttonPosition.x || result.y !== this.buttonPosition.y) {
        console.log('🛡️ 执行位置保护');

        this.buttonPosition = { x: result.x, y: result.y };
        button.style.left = result.x + 'px';
        button.style.top = result.y + 'px';
        this.saveButtonPosition();
      }
    }

    // 显示吸附指示器
    function showSnapIndicator(snapType) {
      // 这里可以添加视觉反馈，比如震动或闪烁效果
      console.log('🧲 边缘吸附:', snapType);
    }

    // 涟漪效果
    function triggerRippleEffect(e) {
      if (!rippleEffect) return;

      const rect = icon.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);

      rippleEffect.style.width = size + 'px';
      rippleEffect.style.height = size + 'px';
      rippleEffect.classList.remove('animate');

      // 强制重绘
      rippleEffect.offsetHeight;

      rippleEffect.classList.add('animate');

      setTimeout(() => {
        rippleEffect.classList.remove('animate');
      }, 600);
    }

    // 设置菜单事件
    setupMenuEvents(menu);

    // 绑定this到函数
    handleMouseMove = handleMouseMove.bind(this);
    handleMouseUp = handleMouseUp.bind(this);
    protectButtonPosition = protectButtonPosition.bind(this);

    console.log('✅ 增强交互系统配置完成');
  }

  // 设置菜单事件
  setupMenuEvents(menu) {
    // 翻译页面
    menu.querySelector('#translate-page').addEventListener('click', (e) => {
      e.stopPropagation();
      this.translatePage();
      this.hideMenuImmediate();
    });

    // 停止翻译
    menu.querySelector('#stop-translation').addEventListener('click', (e) => {
      e.stopPropagation();
      this.stopTranslation();
      this.hideMenuImmediate();
    });

    // 切换显示
    menu.querySelector('#toggle-display').addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleTranslationDisplay();
      this.hideMenuImmediate();
    });

    // 清除翻译
    menu.querySelector('#clear-translations').addEventListener('click', (e) => {
      e.stopPropagation();
      this.clearAllTranslations();
      this.hideMenuImmediate();
    });

    // 重置位置
    menu.querySelector('#reset-position').addEventListener('click', (e) => {
      e.stopPropagation();
      this.resetButtonPosition();
      this.hideMenuImmediate();
    });

    // 打开设置
    menu.querySelector('#open-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      try {
        chrome.runtime.sendMessage({ action: 'openOptionsPage' });
      } catch (error) {
        console.warn('无法打开设置页面:', error);
        this.showNotification('设置功能暂不可用', 'warning');
      }
      this.hideMenuImmediate();
    });
  }

  // 立即隐藏菜单
  hideMenuImmediate() {
    const menu = document.querySelector('#translator-menu');
    if (menu) {
      menu.classList.remove('show');
      menu.style.display = 'none';
    }
  }

  // 重置按钮位置
  resetButtonPosition() {
    console.log('📍 重置按钮位置');

    const button = document.getElementById('smart-translator-btn');
    if (!button) return;

    // 计算默认位置（右下角，留出安全边距）
    const defaultX = window.innerWidth - 70;
    const defaultY = window.innerHeight - 200;

    this.buttonPosition = { x: defaultX, y: defaultY };

    // 应用位置
    button.style.left = defaultX + 'px';
    button.style.top = defaultY + 'px';

    // 添加动画效果
    const icon = button.querySelector('.translator-icon');
    if (icon) {
      icon.classList.add('snapping');
      setTimeout(() => {
        icon.classList.remove('snapping');
      }, 400);
    }

    // 保存位置
    this.saveButtonPosition();

    this.showNotification('位置已重置到右下角', 'success');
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

    // 检查新的模型配置格式
    if (!this.settings.activeModelId || !this.settings.models || !this.settings.models[this.settings.activeModelId]) {
      this.showNotification('请先在设置中配置并选择翻译模型', 'warning');
      return;
    }

    const activeModel = this.settings.models[this.settings.activeModelId];
    console.log('使用翻译模型:', activeModel.displayName || activeModel.name);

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

  addTranslationOverlay(textNode, originalText, translationResult) {
    if (this.translatedElements.has(textNode)) {
      return; // 已经翻译过了
    }

    try {
      const parent = textNode.parentElement;
      if (!parent) return;

      // 提取翻译结果和思考过程
      const translatedText = translationResult.translatedText || translationResult;
      const thinkingProcess = translationResult.thinkingProcess || '';

      // 创建包装容器
      const wrapper = document.createElement('span');
      wrapper.className = 'translated-element';
      wrapper.dataset.originalText = originalText;
      wrapper.dataset.translatedText = translatedText;
      wrapper.dataset.thinkingProcess = thinkingProcess;
      wrapper.dataset.displayMode = 'inline'; // 'original', 'inline', 'translated', 'thinking'

      // 创建原文和翻译的结构：原文 [翻译]
      let content = `
        <span class="original-text">${originalText}</span>
        <span class="translation-inline">[${translatedText}]</span>
      `;

      // 如果有思考过程且设置为显示，添加思考标记
      if (thinkingProcess && this.settings?.showThinkingProcess) {
        content += `<span class="thinking-indicator" title="点击查看AI思考过程">🧠</span>`;
      }

      wrapper.innerHTML = content;

      // 替换原文本节点
      parent.replaceChild(wrapper, textNode);

      // 添加点击切换功能
      wrapper.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleTextNodeDisplay(wrapper);
      });

      // 添加提示
      let tooltip = '点击切换显示模式';
      if (thinkingProcess) {
        tooltip += ' | 包含AI思考过程';
      }
      wrapper.title = tooltip;

      // 记录翻译
      this.translatedElements.set(wrapper, {
        originalNode: textNode,
        originalText,
        translatedText,
        thinkingProcess
      });

      this.originalTexts.set(wrapper, originalText);

    } catch (error) {
      console.warn('Error adding translation overlay:', error);
    }
  }

  toggleTextNodeDisplay(wrapper) {
    const originalText = wrapper.dataset.originalText;
    const translatedText = wrapper.dataset.translatedText;
    const thinkingProcess = wrapper.dataset.thinkingProcess;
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
        wrapper.title = thinkingProcess ? '点击查看思考过程' : '点击查看原文和翻译';
        break;
      case 'translated':
        // 如果有思考过程，显示思考过程；否则返回内联显示
        if (thinkingProcess && this.settings?.showThinkingProcess) {
          wrapper.innerHTML = `
            <div class="thinking-content" style="
              background: #f0f8ff;
              border-left: 4px solid #2196F3;
              padding: 8px;
              margin: 4px 0;
              border-radius: 4px;
              font-size: 12px;
              color: #666;
            ">
              <div class="thinking-label" style="font-weight: bold; color: #2196F3; margin-bottom: 4px;">
                🧠 AI思考过程:
              </div>
              <div class="thinking-text">${thinkingProcess}</div>
            </div>
          `;
          wrapper.dataset.displayMode = 'thinking';
          wrapper.title = '点击返回内联显示';
        } else {
          // 切换回内联显示（原文 [翻译]）
          let content = `
            <span class="original-text">${originalText}</span>
            <span class="translation-inline">[${translatedText}]</span>
          `;
          if (thinkingProcess && this.settings?.showThinkingProcess) {
            content += `<span class="thinking-indicator" title="点击查看AI思考过程">🧠</span>`;
          }
          wrapper.innerHTML = content;
          wrapper.dataset.displayMode = 'inline';
          wrapper.title = '点击切换显示模式';
        }
        break;
      case 'thinking':
        // 从思考过程切换回内联显示
        let content = `
          <span class="original-text">${originalText}</span>
          <span class="translation-inline">[${translatedText}]</span>
        `;
        if (thinkingProcess && this.settings?.showThinkingProcess) {
          content += `<span class="thinking-indicator" title="点击查看AI思考过程">🧠</span>`;
        }
        wrapper.innerHTML = content;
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
          // 处理新的响应格式，兼容旧格式
          if (response.translatedText !== undefined) {
            // 新格式：包含thinking process
            resolve(response);
          } else {
            // 旧格式：只有翻译文本
            resolve({ translatedText: response });
          }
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
      version: '2.2.0-thinking-multimodal'
    };
  }

  // 等待初始化完成
  async waitForInitialization() {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
    return this.isInitialized;
  }

  // 初始化图片理解功能
  initImageUnderstanding() {
    console.log('🖼️ 初始化图片理解功能...');

    // 查找页面中的图片
    this.observeImages();
  }

  // 观察页面中的图片元素
  observeImages() {
    // 处理现有图片
    this.processExistingImages();

    // 监听新加载的图片
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // 处理新添加的图片
            if (node.tagName === 'IMG') {
              this.setupImageInteraction(node);
            }
            // 处理包含图片的容器
            const images = node.querySelectorAll?.('img');
            if (images) {
              images.forEach(img => this.setupImageInteraction(img));
            }
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // 处理现有图片
  processExistingImages() {
    const images = document.querySelectorAll('img');
    console.log(`🖼️ 找到 ${images.length} 个图片元素`);

    images.forEach(img => this.setupImageInteraction(img));
  }

  // 为图片设置交互
  setupImageInteraction(img) {
    // 避免重复处理
    if (img.dataset.translatorProcessed) {
      return;
    }
    img.dataset.translatorProcessed = 'true';

    // 检查图片是否有效
    if (!this.isValidImage(img)) {
      return;
    }

    const mode = this.settings?.imageProcessingMode || 'hover';

    switch (mode) {
      case 'hover':
        this.setupImageHover(img);
        break;
      case 'click':
        this.setupImageClick(img);
        break;
      case 'auto':
        this.setupImageAuto(img);
        break;
      case 'manual':
        this.setupImageManual(img);
        break;
    }
  }

  // 检查图片是否有效
  isValidImage(img) {
    // 检查图片大小
    if (img.naturalWidth < 50 || img.naturalHeight < 50) {
      return false;
    }

    // 检查是否是装饰性图片
    const decorativeClasses = ['icon', 'logo', 'avatar', 'emoji', 'decoration'];
    const className = img.className?.toLowerCase() || '';
    if (decorativeClasses.some(cls => className.includes(cls))) {
      return false;
    }

    // 检查alt文本
    const alt = img.alt?.toLowerCase() || '';
    if (alt.includes('decoration') || alt.includes('icon')) {
      return false;
    }

    return true;
  }

  // 悬停模式
  setupImageHover(img) {
    let hoverTimeout;
    let popup = null;

    img.addEventListener('mouseenter', (e) => {
      hoverTimeout = setTimeout(() => {
        this.showImageAnalysisPopup(img, e.clientX, e.clientY);
      }, 1000); // 1秒后显示
    });

    img.addEventListener('mouseleave', () => {
      clearTimeout(hoverTimeout);
      this.hideImagePopup();
    });
  }

  // 点击模式
  setupImageClick(img) {
    img.style.cursor = 'pointer';
    img.title = '点击分析图片内容';

    img.addEventListener('click', (e) => {
      e.preventDefault();
      this.showImageAnalysisPopup(img, e.clientX, e.clientY);
    });
  }

  // 自动模式
  setupImageAuto(img) {
    // 图片加载完成后自动分析
    if (img.complete) {
      this.analyzeImageContent(img);
    } else {
      img.addEventListener('load', () => {
        this.analyzeImageContent(img);
      });
    }
  }

  // 手动模式
  setupImageManual(img) {
    // 添加分析按钮
    const button = document.createElement('div');
    button.className = 'image-analysis-btn';
    button.innerHTML = '🔍';
    button.style.cssText = `
      position: absolute;
      top: 5px;
      right: 5px;
      background: rgba(0,0,0,0.7);
      color: white;
      border-radius: 50%;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 14px;
      z-index: 1000;
      opacity: 0;
      transition: opacity 0.3s;
    `;

    // 创建容器
    const container = document.createElement('div');
    container.style.position = 'relative';
    container.style.display = 'inline-block';

    img.parentNode.insertBefore(container, img);
    container.appendChild(img);
    container.appendChild(button);

    // 悬停显示按钮
    container.addEventListener('mouseenter', () => {
      button.style.opacity = '1';
    });

    container.addEventListener('mouseleave', () => {
      button.style.opacity = '0';
    });

    // 点击分析
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.analyzeImageContent(img);
    });
  }

  // 显示图片分析弹窗
  async showImageAnalysisPopup(img, x, y) {
    this.hideImagePopup(); // 先隐藏现有弹窗

    const popup = document.createElement('div');
    popup.className = 'image-analysis-popup';
    popup.style.cssText = `
      position: fixed;
      left: ${Math.min(x, window.innerWidth - 320)}px;
      top: ${Math.max(10, y - 100)}px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.25);
      padding: 16px;
      max-width: 300px;
      z-index: 10002;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      border: 2px solid #667eea;
    `;

    popup.innerHTML = `
      <div style="display: flex; align-items: center; margin-bottom: 12px;">
        <span style="font-size: 18px; margin-right: 8px;">🖼️</span>
        <span style="font-weight: bold;">图片内容分析</span>
      </div>
      <div class="analysis-content">
        <div style="display: flex; align-items: center; color: #666;">
          <span class="loading-spinner" style="margin-right: 8px;">🔄</span>
          <span>AI正在分析图片...</span>
        </div>
      </div>
    `;

    document.body.appendChild(popup);
    this.currentImagePopup = popup;

    // 开始分析
    try {
      const result = await this.analyzeImageContent(img);
      if (this.currentImagePopup === popup) {
        this.updateImagePopupContent(popup, result);
      }
    } catch (error) {
      if (this.currentImagePopup === popup) {
        this.updateImagePopupContent(popup, { error: error.message });
      }
    }

    // 5秒后自动隐藏
    setTimeout(() => {
      if (this.currentImagePopup === popup) {
        this.hideImagePopup();
      }
    }, 5000);
  }

  // 更新弹窗内容
  updateImagePopupContent(popup, result) {
    const contentDiv = popup.querySelector('.analysis-content');

    if (result.error) {
      contentDiv.innerHTML = `
        <div style="color: #f44336;">
          <span style="margin-right: 8px;">❌</span>
          <span>分析失败: ${result.error}</span>
        </div>
      `;
    } else {
      let content = `
        <div style="margin-bottom: 8px;">
          <strong>🔍 图片描述:</strong>
        </div>
        <div style="margin-bottom: 12px; color: #333; line-height: 1.4;">
          ${result.analysisResult}
        </div>
      `;

      if (result.thinkingProcess && this.settings?.showThinkingProcess) {
        content += `
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #eee;">
            <div style="font-size: 12px; color: #666; margin-bottom: 4px;">
              <strong>🧠 AI思考过程:</strong>
            </div>
            <div style="font-size: 11px; color: #888; line-height: 1.3;">
              ${result.thinkingProcess.substring(0, 200)}...
            </div>
          </div>
        `;
      }

      contentDiv.innerHTML = content;
    }
  }

  // 隐藏图片弹窗
  hideImagePopup() {
    if (this.currentImagePopup) {
      this.currentImagePopup.remove();
      this.currentImagePopup = null;
    }
  }

  // 分析图片内容
  async analyzeImageContent(img) {
    try {
      console.log('🖼️ 开始分析图片:', img.src);

      // 转换图片为base64
      const imageDataResponse = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'convertImageToBase64',
          imageUrl: img.src
        }, (response) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response);
          }
        });
      });

      // 发送分析请求
      const analysisResponse = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'analyzeImage',
          imageData: imageDataResponse.imageData
        }, (response) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response);
          }
        });
      });

      console.log('✅ 图片分析完成:', analysisResponse);
      return analysisResponse;

    } catch (error) {
      console.error('❌ 图片分析失败:', error);
      throw error;
    }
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
      stopButton.style.display = isTranslating ? 'flex' : 'none';
    }

    if (translateButton) {
      translateButton.style.display = isTranslating ? 'none' : 'flex';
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
  console.log('=== Smart Web Translator v2.2.0-thinking-multimodal ===');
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