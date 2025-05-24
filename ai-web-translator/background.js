// 后台脚本 - 处理插件的核心逻辑
class TranslationService {
  constructor() {
    this.defaultSettings = {
      apiUrl: 'https://api.openai.com/v1/chat/completions',
      apiKey: '',
      model: 'gpt-3.5-turbo',
      targetLanguage: 'zh-CN',
      isEnabled: false,
      provider: 'openai', // openai, ollama, custom
      ollamaUrl: 'http://localhost:11434/v1/chat/completions',
      concurrentLimit: 3, // 并发翻译数量，1-100
      batchSize: 5, // 批处理大小
      maxTextLength: 500, // 最大文本长度
      temperature: 0.3, // AI创造性参数
      maxTokens: 1000, // 最大输出长度
      timeout: 30 // 请求超时时间
    };
  }

  async getSettings() {
    const result = await chrome.storage.sync.get(this.defaultSettings);
    return { ...this.defaultSettings, ...result };
  }

  async saveSettings(settings) {
    await chrome.storage.sync.set(settings);
  }

  async translateText(text, settings) {
    try {
      console.log('🔄 开始翻译请求...');
      console.log('📝 文本:', text.substring(0, 100) + '...');
      console.log('⚙️ 设置:', {
        provider: settings.provider,
        model: settings.model,
        apiUrl: settings.provider === 'ollama' ? settings.ollamaUrl : settings.apiUrl,
        hasApiKey: !!settings.apiKey,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens
      });

      const apiUrl = settings.provider === 'ollama' ? settings.ollamaUrl : settings.apiUrl;
      const headers = {
        'Content-Type': 'application/json'
      };

      // 只有在非ollama模式下才添加Authorization头
      if (settings.provider !== 'ollama' && settings.apiKey) {
        headers['Authorization'] = `Bearer ${settings.apiKey}`;
      }

      // 处理模型名称，特别是Ollama的情况
      let modelName = settings.model;
      if (settings.provider === 'ollama') {
        // 确保Ollama模型名称格式正确，移除可能的:latest后缀，因为API调用时不需要
        modelName = modelName.replace(':latest', '');
      }

      const requestBody = {
        model: modelName,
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

      // 添加AI参数（对所有提供商）
      if (settings.temperature !== undefined) {
        requestBody.temperature = parseFloat(settings.temperature);
      }

      if (settings.maxTokens && settings.maxTokens > 0) {
        requestBody.max_tokens = parseInt(settings.maxTokens);
      }

      console.log('📤 发送请求到:', apiUrl);
      console.log('📋 请求头:', { ...headers, Authorization: headers.Authorization ? 'Bearer [HIDDEN]' : undefined });
      console.log('📦 请求体:', JSON.stringify(requestBody, null, 2));

      let response;
      try {
        // 添加超时控制
        const timeoutMs = (settings.timeout || 30) * 1000;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        response = await fetch(apiUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);
      } catch (fetchError) {
        console.error('❌ 网络请求失败:', fetchError);

        if (fetchError.name === 'AbortError') {
          throw new Error(`请求超时 (${settings.timeout || 30}秒)\n\n💡 解决建议:\n1. 增加超时时间设置\n2. 检查网络连接\n3. 确认API服务可用性`);
        }

        if (settings.provider === 'ollama') {
          throw new Error(`无法连接到Ollama服务 (${apiUrl})\n\n💡 解决建议:\n1. 确认Ollama服务已启动: ollama serve\n2. 检查端口是否正确 (默认11434)\n3. 验证URL格式: http://localhost:11434/v1/chat/completions\n\n网络错误: ${fetchError.message}`);
        } else {
          throw new Error(`网络连接失败: ${fetchError.message}`);
        }
      }

      console.log('📥 响应状态:', response.status, response.statusText);
      console.log('📋 响应头:', Object.fromEntries(response.headers.entries()));

      // 检查响应状态
      if (!response.ok) {
        let errorMessage = `API请求失败: ${response.status} ${response.statusText}`;

        try {
          // 尝试读取响应文本
          const responseText = await response.text();
          console.log('📄 响应内容:', responseText);

          if (responseText) {
            try {
              const errorData = JSON.parse(responseText);
              console.error('❌ 错误详情:', errorData);

              // 根据不同错误状态提供具体解决建议
              if (response.status === 403) {
                if (errorData.error?.message) {
                  errorMessage = `API访问被拒绝: ${errorData.error.message}`;
                }

                if (settings.provider === 'openai') {
                  errorMessage += '\n\n💡 解决建议:\n';
                  errorMessage += '1. 检查API密钥是否正确\n';
                  errorMessage += '2. 确认账户余额是否充足\n';
                  errorMessage += '3. 验证API密钥权限\n';
                  errorMessage += '4. 检查是否有地区访问限制';
                } else if (settings.provider === 'custom') {
                  errorMessage += '\n\n💡 解决建议:\n';
                  errorMessage += '1. 联系API提供商确认密钥状态\n';
                  errorMessage += '2. 检查API URL是否正确\n';
                  errorMessage += '3. 验证认证方式是否正确';
                }
              } else if (response.status === 401) {
                errorMessage = 'API密钥无效或已过期';
              } else if (response.status === 404) {
                if (settings.provider === 'ollama') {
                  errorMessage = `Ollama模型未找到: ${settings.model}\n\n💡 解决建议:\n1. 检查模型是否已安装: ollama list\n2. 下载模型: ollama pull ${settings.model}\n3. 确认模型名称正确`;
                } else {
                  errorMessage = `API端点未找到 (404)\n检查API URL是否正确: ${apiUrl}`;
                }
              } else if (response.status === 429) {
                errorMessage = 'API请求频率超限，请稍后重试';
              } else if (response.status === 500) {
                if (settings.provider === 'ollama') {
                  errorMessage = 'Ollama服务内部错误\n\n💡 解决建议:\n1. 重启Ollama服务\n2. 检查模型是否正常加载\n3. 查看Ollama日志';
                } else {
                  errorMessage = 'API服务器内部错误，请稍后重试';
                }
              }

              if (errorData.error?.message) {
                errorMessage += `\n\n服务器消息: ${errorData.error.message}`;
              }
            } catch (jsonError) {
              // 不是JSON格式的错误响应
              if (settings.provider === 'ollama') {
                errorMessage = `Ollama服务响应异常\n\n响应内容: ${responseText.substring(0, 200)}...\n\n💡 可能原因:\n1. Ollama服务未正确启动\n2. API URL错误\n3. 服务版本不兼容`;
              } else {
                errorMessage += `\n\n响应内容: ${responseText.substring(0, 200)}...`;
              }
            }
          } else {
            // 空响应
            if (settings.provider === 'ollama') {
              errorMessage = `Ollama服务返回空响应\n\n💡 解决建议:\n1. 确认Ollama服务运行状态\n2. 检查API URL: ${apiUrl}\n3. 重启Ollama服务: ollama serve`;
            } else {
              errorMessage += '\n服务器返回空响应';
            }
          }
        } catch (parseError) {
          console.error('❌ 无法读取错误响应:', parseError);
          if (settings.provider === 'ollama') {
            errorMessage = `Ollama连接错误 (${response.status})\n\n💡 检查清单:\n1. Ollama是否已启动: ollama serve\n2. 端口是否可访问: curl ${apiUrl.replace('/v1/chat/completions', '')}\n3. 防火墙设置`;
          }
        }

        throw new Error(errorMessage);
      }

      // 尝试解析响应JSON
      let responseText;
      try {
        responseText = await response.text();
        console.log('📄 响应内容:', responseText);
      } catch (textError) {
        console.error('❌ 无法读取响应文本:', textError);
        throw new Error(`无法读取API响应: ${textError.message}`);
      }

      if (!responseText || responseText.trim() === '') {
        throw new Error(`API返回空响应\n\n💡 ${settings.provider === 'ollama' ? 'Ollama' : 'API'}服务可能未正确处理请求`);
      }

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (jsonError) {
        console.error('❌ JSON解析失败:', jsonError);
        console.error('📄 原始响应:', responseText);

        if (settings.provider === 'ollama') {
          throw new Error(`Ollama响应格式错误\n\n💡 解决建议:\n1. 确认Ollama版本支持ChatCompletion API\n2. 尝试更新Ollama: curl -fsSL https://ollama.ai/install.sh | sh\n3. 检查模型是否正确加载\n\n响应内容: ${responseText.substring(0, 200)}...`);
        } else {
          throw new Error(`API响应不是有效的JSON格式\n\n响应内容: ${responseText.substring(0, 200)}...`);
        }
      }

      console.log('✅ JSON解析成功:', data);

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        console.error('❌ 响应格式异常:', data);

        if (settings.provider === 'ollama') {
          throw new Error(`Ollama响应格式不正确\n\n💡 可能原因:\n1. 模型不支持ChatCompletion格式\n2. Ollama版本过旧\n3. 请求格式不兼容\n\n实际响应: ${JSON.stringify(data, null, 2)}`);
        } else {
          throw new Error(`API响应格式异常\n\n期望包含choices数组，实际收到: ${JSON.stringify(data, null, 2)}`);
        }
      }

      // 获取翻译结果并清理可能的思考标签
      let translatedText = data.choices[0].message.content.trim();

      // 移除<think>...</think>标签内容（一些模型会返回思考过程）
      translatedText = translatedText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

      console.log('✅ 最终翻译结果:', translatedText);

      return translatedText;
    } catch (error) {
      console.error('❌ 翻译错误:', error);
      throw error;
    }
  }
}

const translationService = new TranslationService();

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    translationService.getSettings().then(settings => {
      if (!settings.isEnabled) {
        sendResponse({ error: 'Translation is disabled' });
        return;
      }

      // 如果是测试模式，使用测试设置
      const useSettings = request.testMode ? request.testSettings : settings;

      translationService.translateText(request.text, useSettings)
        .then(translatedText => {
          sendResponse({ translatedText });
        })
        .catch(error => {
          sendResponse({ error: error.message });
        });
    });
    return true; // 异步响应
  }

  if (request.action === 'getSettings') {
    translationService.getSettings().then(settings => {
      sendResponse(settings);
    });
    return true;
  }

  if (request.action === 'saveSettings') {
    translationService.saveSettings(request.settings).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// 插件安装时初始化
chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Web Translator installed');
});