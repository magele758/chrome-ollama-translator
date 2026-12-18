// 后台脚本 - 处理插件的核心逻辑
try {
  importScripts('lib/batch-translator.js');
} catch (error) {
  // 非 Service Worker（例如页面脚本重复加载）下忽略
}

class TranslationService {
  constructor() {
    this.defaultSettings = {
      // 基本设置
      isEnabled: false,
      targetLanguage: 'zh-CN',
      activeModelId: '',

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
      models: {},

      // 术语表，最多 50 条 source => target
      glossary: []
    };
  }

  async getSettings() {
    const result = await chrome.storage.sync.get(this.defaultSettings);
    return { ...this.defaultSettings, ...result };
  }

  async saveSettings(settings) {
    await chrome.storage.sync.set(settings);
  }

  // 获取当前活动模型配置
  getActiveModel(settings) {
    if (!settings.activeModelId || !settings.models) {
      throw new Error('未配置活动模型，请在设置中选择一个模型');
    }

    const activeModel = settings.models[settings.activeModelId];
    if (!activeModel) {
      throw new Error(`活动模型 "${settings.activeModelId}" 不存在，请重新配置`);
    }

    return activeModel;
  }

  // 获取支持Vision的模型（用于图片分析）
  getVisionModel(settings) {
    if (!settings.models) {
      throw new Error('未配置任何模型');
    }

    // 优先使用当前活动模型（如果支持vision）
    const activeModel = settings.models[settings.activeModelId];
    if (activeModel && activeModel.supportsVision) {
      return activeModel;
    }

    // 查找第一个支持vision的模型
    const visionModel = Object.values(settings.models).find(model => model.supportsVision);
    if (!visionModel) {
      throw new Error('未配置支持图片理解的模型，请添加支持Vision的模型');
    }

    return visionModel;
  }

  async translateText(text, settings) {
    try {
      console.log('🔄 开始翻译请求...');
      console.log('📝 文本:', text.substring(0, 100) + '...');

      // 获取当前活动模型
      const model = this.getActiveModel(settings);
      console.log('🤖 使用模型:', {
        name: model.name,
        displayName: model.displayName,
        provider: model.provider,
        supportsThinking: model.supportsThinking,
        supportsVision: model.supportsVision
      });

      // 构建请求
      const requestData = this.buildTranslationRequest(text, model, settings);

      // 发送请求
      const response = await this.sendApiRequest(model, requestData, settings);

      // 解析响应
      const result = this.parseTranslationResponse(response, model, settings);

      console.log('✅ 翻译完成');
      return result;

    } catch (error) {
      console.error('❌ 翻译错误:', error);
      throw error;
    }
  }

  buildTranslationRequest(text, model, settings) {
    const bt = globalThis.BatchTranslator;
    let requestBody;
    if (bt?.buildSingleTranslationRequest) {
      requestBody = bt.buildSingleTranslationRequest(text, {
        targetLanguage: settings.targetLanguage,
        glossary: settings.glossary,
        model: model.name
      });
    } else {
      requestBody = {
        model: model.name,
        messages: [
          {
            role: 'system',
            content: `You are a professional translator. Translate the following text to ${settings.targetLanguage}. Only return the translated text, no explanations or additional content.`
          },
          {
            role: 'user',
            content: text
          }
        ],
        stream: false
      };
    }

    if (!requestBody.model) requestBody.model = model.name;
    if (model.temperature !== undefined) {
      requestBody.temperature = parseFloat(model.temperature);
    }
    if (model.maxTokens && model.maxTokens > 0) {
      requestBody.max_tokens = parseInt(model.maxTokens);
    }

    return requestBody;
  }

  async translateBatch(items, settings) {
    const bt = globalThis.BatchTranslator;
    if (!bt?.buildBatchTranslationRequest || !bt?.parseBatchTranslationResponse) {
      throw new Error('批量翻译模块未加载');
    }

    const model = this.getActiveModel(settings);
    const glossary = settings.glossary || [];
    const chunks = bt.chunkTranslationItems(items || []);
    const translations = {};
    const failedIds = [];

    for (const chunk of chunks) {
      const requestBody = bt.buildBatchTranslationRequest(chunk, {
        targetLanguage: settings.targetLanguage,
        glossary,
        model: model.name
      });
      if (model.temperature !== undefined) {
        requestBody.temperature = parseFloat(model.temperature);
      }
      if (model.maxTokens && model.maxTokens > 0) {
        requestBody.max_tokens = parseInt(model.maxTokens);
      }

      try {
        const response = await this.sendApiRequest(model, requestBody, settings);
        const parsed = bt.parseBatchTranslationResponse(response, chunk.map((item) => item.id));
        if (!parsed.ok) {
          failedIds.push(...chunk.map((item) => String(item.id)));
          continue;
        }
        Object.assign(translations, parsed.translations);
      } catch (error) {
        console.error('批量翻译失败，该批回退逐节点:', error);
        failedIds.push(...chunk.map((item) => String(item.id)));
      }
    }

    return {
      ok: failedIds.length === 0,
      translations,
      failedIds
    };
  }

  async sendApiRequest(model, requestBody, settings) {
    const headers = {
      'Content-Type': 'application/json'
    };

    // 根据提供商设置认证头
    if (model.provider !== 'ollama' && model.apiKey) {
      if (model.provider === 'anthropic') {
        headers['x-api-key'] = model.apiKey;
        headers['anthropic-version'] = '2023-06-01';
      } else {
        headers['Authorization'] = `Bearer ${model.apiKey}`;
      }
    }

    console.log('📤 发送请求到:', model.apiUrl);
    console.log('📦 请求体:', JSON.stringify(requestBody, null, 2));

    const timeoutMs = (settings.timeout || 30) * 1000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(model.apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      console.log('📥 响应状态:', response.status, response.statusText);

      if (!response.ok) {
        await this.handleApiError(response, model);
      }

      const responseText = await response.text();
      console.log('📄 响应内容:', responseText);

      if (!responseText || responseText.trim() === '') {
        throw new Error(`${model.provider} API返回空响应`);
      }

      return JSON.parse(responseText);

    } catch (fetchError) {
      clearTimeout(timeoutId);
      console.error('❌ 网络请求失败:', fetchError);

      if (fetchError.name === 'AbortError') {
        throw new Error(`请求超时 (${settings.timeout || 30}秒)`);
      }

      if (model.provider === 'ollama') {
        throw new Error(`无法连接到Ollama服务 (${model.apiUrl})\n\n💡 解决建议:\n1. 确认Ollama服务已启动: ollama serve\n2. 检查模型是否已安装: ollama pull ${model.name}\n3. 验证API地址是否正确\n\n错误: ${fetchError.message}`);
      } else {
        throw new Error(`网络连接失败: ${fetchError.message}`);
      }
    }
  }

  async handleApiError(response, model) {
    let errorMessage = `API请求失败: ${response.status} ${response.statusText}`;

    try {
      const responseText = await response.text();
      console.log('📄 错误响应内容:', responseText);

      if (responseText) {
        try {
          const errorData = JSON.parse(responseText);
          console.error('❌ 错误详情:', errorData);

          if (response.status === 403) {
            errorMessage = `API访问被拒绝`;
            if (errorData.error?.message) {
              errorMessage += `: ${errorData.error.message}`;
            }
            errorMessage += `\n\n💡 请检查API密钥和权限配置`;
          } else if (response.status === 401) {
            errorMessage = 'API密钥无效或已过期';
          } else if (response.status === 404) {
            if (model.provider === 'ollama') {
              errorMessage = `Ollama模型未找到: ${model.name}\n\n💡 解决建议:\n1. 检查模型是否已安装: ollama list\n2. 下载模型: ollama pull ${model.name}`;
            } else {
              errorMessage = `API端点未找到，请检查API地址: ${model.apiUrl}`;
            }
          } else if (response.status === 429) {
            errorMessage = 'API请求频率超限，请稍后重试';
          } else if (response.status >= 500) {
            errorMessage = `${model.provider} 服务器内部错误，请稍后重试`;
          }

          if (errorData.error?.message) {
            errorMessage += `\n\n服务器消息: ${errorData.error.message}`;
          }
        } catch (jsonError) {
          errorMessage += `\n\n响应内容: ${responseText.substring(0, 200)}...`;
        }
      }
    } catch (parseError) {
      console.error('❌ 无法读取错误响应:', parseError);
    }

    throw new Error(errorMessage);
  }

  parseTranslationResponse(data, model, settings) {
    console.log('✅ JSON解析成功:', data);

    // 检查响应格式
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      if (model.provider === 'anthropic' && data.content) {
        // Anthropic API格式
        const content = data.content[0]?.text || '';
        return this.extractThinkingContent(content, model, settings);
      } else {
        console.error('❌ 响应格式异常:', data);
        throw new Error(`${model.provider} API响应格式不正确\n\n实际响应: ${JSON.stringify(data, null, 2)}`);
      }
    }

    // 标准OpenAI格式
    const content = data.choices[0].message.content.trim();
    return this.extractThinkingContent(content, model, settings);
  }

  extractThinkingContent(content, model, settings) {
    let translatedText = content;
    let thinkingProcess = '';

    // 如果模型支持thinking，尝试提取思考过程
    if (model.supportsThinking) {
      const thinkTagMatch = content.match(/<think>([\s\S]*?)<\/think>/i);
      if (thinkTagMatch) {
        thinkingProcess = thinkTagMatch[1].trim();
        translatedText = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
        console.log('🧠 检测到思考过程:', thinkingProcess.substring(0, 100) + '...');
      }
    }

    console.log('✅ 最终翻译结果:', translatedText);

    return {
      translatedText: translatedText,
      thinkingProcess: thinkingProcess
    };
  }

  // 图片理解功能
  async analyzeImage(imageData, settings) {
    try {
      console.log('🖼️ 开始图片分析...');

      if (!settings.enableImageUnderstanding) {
        throw new Error('图片理解功能未启用');
      }

      // 获取支持vision的模型
      const model = this.getVisionModel(settings);
      console.log('👁️ 使用视觉模型:', model.name);

      const targetLanguage = settings.imageLanguage === 'same' ?
        settings.targetLanguage : settings.imageLanguage;

      const requestBody = {
        model: model.name,
        messages: [
          {
            role: 'system',
            content: `You are a helpful AI that can analyze images. Please describe what you see in the image in ${targetLanguage}. If there is any text in the image, please also translate it to ${targetLanguage}.`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Please analyze this image and provide:
1. A description of what you see
2. Any text content in the image (if any)
3. Translation of any text to ${targetLanguage}
Please respond in ${targetLanguage}.`
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageData
                }
              }
            ]
          }
        ],
        stream: false,
        max_tokens: model.maxTokens || 500
      };

      console.log('📤 发送图片分析请求到:', model.apiUrl);

      const response = await this.sendApiRequest(model, requestBody, settings);
      const result = this.parseTranslationResponse(response, model, settings);

      console.log('✅ 图片分析完成');
      return {
        analysisResult: result.translatedText,
        thinkingProcess: result.thinkingProcess
      };

    } catch (error) {
      console.error('❌ 图片分析错误:', error);
      throw error;
    }
  }

  // 图片转Base64
  async imageToBase64(imageUrl, maxSize = 1024) {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`无法加载图片: ${response.status}`);
      }

      const blob = await response.blob();

      // 检查文件大小
      if (blob.size > maxSize * 1024) {
        console.log(`🔄 图片过大 (${blob.size} bytes)，开始压缩...`);
        throw new Error(`图片文件过大: ${(blob.size / 1024).toFixed(1)}KB，最大支持: ${maxSize}KB`);
      }

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('❌ 图片转换失败:', error);
      throw error;
    }
  }
}

const translationService = new TranslationService();

function applyRequestOverrides(settings, request) {
  const next = { ...settings };
  if (request.glossary) next.glossary = request.glossary;
  if (request.targetLanguage) next.targetLanguage = request.targetLanguage;
  return next;
}

// 处理来自内容脚本的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request.action);

  if (request.action === 'getSettings') {
    translationService.getSettings().then(sendResponse);
    return true;
  } else if (request.action === 'saveSettings') {
    translationService.saveSettings(request.settings).then(sendResponse);
    return true;
  } else if (request.action === 'translate') {
    // 处理翻译请求
    const processTranslation = async () => {
      try {
        let settings;

        if (request.testMode && request.testSettings) {
          // 测试模式：使用提供的测试设置
          console.log('🧪 测试模式，使用临时设置');
          settings = {
            ...await translationService.getSettings(),
            targetLanguage: request.testSettings.targetLanguage || 'zh-CN',
            timeout: request.testSettings.timeout || 30,
            activeModelId: 'test-model',
            models: {
              'test-model': {
                name: request.testSettings.model,
                provider: request.testSettings.provider || 'ollama',
                apiUrl: request.testSettings.apiUrl || request.testSettings.ollamaUrl,
                apiKey: request.testSettings.apiKey || '',
                temperature: request.testSettings.temperature || 0.1,
                maxTokens: request.testSettings.maxTokens || 500,
                supportsThinking: false,
                supportsVision: false
              }
            }
          };
        } else {
          // 正常模式：使用保存的设置
          settings = await translationService.getSettings();
        }

        settings = applyRequestOverrides(settings, request);
        const result = await translationService.translateText(request.text, settings);
        sendResponse(result);
      } catch (error) {
        console.error('Translation error:', error);
        sendResponse({ error: error.message || 'Translation failed' });
      }
    };

    processTranslation();
    return true;
  } else if (request.action === 'translateBatch') {
    (async () => {
      try {
        let settings = await translationService.getSettings();
        settings = applyRequestOverrides(settings, request);
        const result = await translationService.translateBatch(request.items || [], settings);
        sendResponse(result);
      } catch (error) {
        console.error('Batch translation error:', error);
        sendResponse({
          ok: false,
          translations: {},
          failedIds: (request.items || []).map((item) => String(item.id)),
          error: error.message || 'Batch translation failed'
        });
      }
    })();
    return true;
  } else if (request.action === 'analyzeImage') {
    // 处理图片分析请求
    translationService.getSettings().then(settings => {
      return translationService.analyzeImage(request.imageData, settings);
    }).then(result => {
      sendResponse(result);
    }).catch(error => {
      console.error('Image analysis error:', error);
      sendResponse({ error: error.message || 'Image analysis failed' });
    });
    return true;
  } else if (request.action === 'convertImageToBase64') {
    // 处理图片转换请求
    translationService.getSettings().then(settings => {
      return translationService.imageToBase64(request.imageUrl, settings.imageMaxSize);
    }).then(result => {
      sendResponse({ imageData: result });
    }).catch(error => {
      console.error('Image conversion error:', error);
      sendResponse({ error: error.message || 'Image conversion failed' });
    });
    return true;
  } else if (request.action === 'openOptionsPage') {
    // 处理打开设置页面的请求
    try {
      chrome.runtime.openOptionsPage();
      sendResponse({ success: true });
    } catch (error) {
      console.error('Failed to open options page:', error);
      sendResponse({ error: error.message });
    }
    return true;
  }
});

// 插件安装时初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Web Translator v2.2.0 installed');
});