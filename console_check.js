// 控制台检查脚本 - 直接在浏览器控制台运行
console.log('=== SmartWebTranslator 状态检查 ===');

// 检查按钮
const button = document.getElementById('smart-translator-btn');
const fallbackButton = document.getElementById('smart-translator-btn-fallback');

if (button) {
    console.log('✅ 主按钮已找到');
    console.log('按钮位置:', button.style.left, button.style.top);
    console.log('按钮可见性:', window.getComputedStyle(button).display);
    console.log('按钮z-index:', window.getComputedStyle(button).zIndex);
    console.log('按钮HTML:', button.outerHTML.substring(0, 200) + '...');
} else if (fallbackButton) {
    console.log('⚠️ 只找到fallback按钮');
    console.log('Fallback按钮:', fallbackButton);
} else {
    console.log('❌ 未找到任何按钮');
}

// 检查全局变量
if (window.smartTranslator) {
    console.log('✅ window.smartTranslator 已创建');
    console.log('实例类型:', typeof window.smartTranslator);
    console.log('是否简化版:', window.smartTranslator.isSimplified);

    if (!window.smartTranslator.isSimplified) {
        console.log('实例状态:', window.smartTranslator.getStatus());
        console.log('初始化状态:', window.smartTranslator.isInitialized);

        // 测试方法
        const methods = ['init', 'createFloatingButton', 'translatePage', 'getStatus'];
        methods.forEach(method => {
            console.log(`方法 ${method}:`, typeof window.smartTranslator[method]);
        });
    }
} else {
    console.log('❌ window.smartTranslator 未找到');
}

// 检查所有相关元素
const allElements = document.querySelectorAll('[id*="translator"], [class*="translator"]');
console.log(`找到 ${allElements.length} 个相关元素:`);
allElements.forEach((el, index) => {
    console.log(`${index + 1}. ${el.tagName}#${el.id}.${el.className}`);
});

// 检查错误
if (window.chrome && chrome.runtime) {
    if (chrome.runtime.lastError) {
        console.log('Chrome runtime错误:', chrome.runtime.lastError);
    } else {
        console.log('✅ Chrome runtime正常');
    }
} else {
    console.log('❌ Chrome runtime不可用');
}

console.log('=== 检查完成 ===');

// 如果有初始化Promise，等待完成
if (window.smartTranslator && window.smartTranslator.waitForInitialization) {
    console.log('等待初始化完成...');
    window.smartTranslator.waitForInitialization().then(() => {
        console.log('🎉 初始化已完成！');
        console.log('最终状态:', window.smartTranslator.getStatus());
    }).catch(err => {
        console.error('❌ 初始化失败:', err);
    });
}