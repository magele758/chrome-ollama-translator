// Pure batch-translation helpers. Classic script (MV3) + CommonJS (node:test).
(function (root) {
  'use strict';

  var BATCH_MAX_ITEMS = 8;
  var BATCH_MAX_CHARS = 1500;
  var GLOSSARY_MAX_ENTRIES = 50;

  function normalizeGlossary(glossary) {
    var entries = [];
    if (!glossary) return entries;

    function push(source, target) {
      var s = String(source == null ? '' : source).trim();
      var t = String(target == null ? '' : target).trim();
      if (!s || !t) return;
      if (entries.length >= GLOSSARY_MAX_ENTRIES) return;
      entries.push({ source: s, target: t });
    }

    if (typeof glossary === 'string') {
      var lines = glossary.split(/\r?\n/);
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line || line.charAt(0) === '#') continue;
        var arrow = line.indexOf('=>');
        if (arrow === -1) continue;
        push(line.slice(0, arrow), line.slice(arrow + 2));
      }
      return entries;
    }

    if (Array.isArray(glossary)) {
      for (var j = 0; j < glossary.length; j++) {
        var item = glossary[j];
        if (!item) continue;
        if (typeof item === 'string') {
          var idx = item.indexOf('=>');
          if (idx === -1) continue;
          push(item.slice(0, idx), item.slice(idx + 2));
        } else {
          push(item.source || item.from || item.src, item.target || item.to || item.dst);
        }
      }
      return entries;
    }

    if (typeof glossary === 'object') {
      var keys = Object.keys(glossary);
      for (var k = 0; k < keys.length; k++) {
        push(keys[k], glossary[keys[k]]);
      }
    }
    return entries;
  }

  function hashGlossary(glossary) {
    var canonical = normalizeGlossary(glossary).map(function (entry) {
      return entry.source + '=>' + entry.target;
    }).join('\n');
    var hash = 5381;
    for (var i = 0; i < canonical.length; i++) {
      hash = Math.imul(hash, 33) ^ canonical.charCodeAt(i);
    }
    return (hash >>> 0).toString(16);
  }

  function buildCacheKey(targetLanguage, glossaryOrHash, text) {
    var glossaryHash = typeof glossaryOrHash === 'string'
      ? glossaryOrHash
      : hashGlossary(glossaryOrHash);
    return String(targetLanguage || '') + glossaryHash + String(text == null ? '' : text);
  }

  function chunkTranslationItems(items, limits) {
    var maxItems = (limits && limits.maxItems) || BATCH_MAX_ITEMS;
    var maxChars = (limits && limits.maxChars) || BATCH_MAX_CHARS;
    var batches = [];
    var current = [];
    var chars = 0;
    var list = items || [];

    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      var text = String(item.text == null ? '' : item.text);
      var len = text.length;
      var overflow = current.length > 0 && (current.length >= maxItems || chars + len > maxChars);
      if (overflow) {
        batches.push(current);
        current = [];
        chars = 0;
      }
      current.push({ id: item.id, text: text });
      chars += len;
    }
    if (current.length) batches.push(current);
    return batches;
  }

  function glossaryPromptLines(glossary) {
    var entries = normalizeGlossary(glossary);
    if (!entries.length) return '';
    var lines = entries.map(function (entry) {
      return '- ' + entry.source + ' => ' + entry.target;
    }).join('\n');
    return '\n禁止改译以下锁定术语（source => target）。必须按映射原样使用，不得改写或另译：\n' + lines + '\n';
  }

  function buildBatchTranslationRequest(items, options) {
    var opts = options || {};
    var targetLanguage = opts.targetLanguage || 'zh-CN';
    var payload = (items || []).map(function (item) {
      return { id: String(item.id), text: String(item.text == null ? '' : item.text) };
    });
    var system = [
      'You are a professional translator.',
      'Translate every item into ' + targetLanguage + '.',
      '仅返回严格 JSON 数组，格式必须是 [{"id":"<id>","text":"<translation>"}]。',
      'Return ONLY a strict JSON array of objects [{"id":"...","text":"..."}].',
      'Do not wrap the JSON in markdown. Do not add explanations.',
      'Every input id must appear exactly once. Each "text" must be a non-empty translation.',
      glossaryPromptLines(opts.glossary)
    ].join('\n');

    var body = {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: JSON.stringify(payload) }
      ],
      stream: false
    };
    if (opts.model) body.model = opts.model;
    return body;
  }

  function buildSingleTranslationRequest(text, options) {
    var opts = options || {};
    var targetLanguage = opts.targetLanguage || 'zh-CN';
    var system = [
      'You are a professional translator.',
      'Translate the user text into ' + targetLanguage + '.',
      'Return ONLY the translated plain text.',
      'Do not return JSON. Do not add explanations, quotes, or notes.',
      glossaryPromptLines(opts.glossary)
    ].join('\n');
    var body = {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: String(text == null ? '' : text) }
      ],
      stream: false
    };
    if (opts.model) body.model = opts.model;
    return body;
  }

  function extractModelContent(raw) {
    if (raw == null) return '';
    if (typeof raw === 'string') return raw;
    if (typeof raw.translatedText === 'string') return raw.translatedText;
    var choice = raw.choices && raw.choices[0] && raw.choices[0].message;
    if (choice && typeof choice.content === 'string') return choice.content;
    if (Array.isArray(raw.content) && raw.content[0] && typeof raw.content[0].text === 'string') {
      return raw.content[0].text;
    }
    if (typeof raw.content === 'string') return raw.content;
    return '';
  }

  function stripWrappers(text) {
    var value = String(text == null ? '' : text).trim();
    value = value.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    var fence = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) value = fence[1].trim();
    return value;
  }

  function tryParseArray(content) {
    if (Array.isArray(content)) return content;
    var text = String(content || '').trim();
    if (!text) return null;
    try {
      var direct = JSON.parse(text);
      if (Array.isArray(direct)) return direct;
    } catch (error) {
      /* try slice */
    }
    var start = text.indexOf('[');
    var end = text.lastIndexOf(']');
    if (start === -1 || end <= start) return null;
    try {
      var sliced = JSON.parse(text.slice(start, end + 1));
      return Array.isArray(sliced) ? sliced : null;
    } catch (error) {
      return null;
    }
  }

  function parseBatchTranslationResponse(raw, expectedIds) {
    var ids = (expectedIds || []).map(function (id) { return String(id); });
    function fail(reason, missingIds, translations) {
      return {
        ok: false,
        reason: reason,
        missingIds: missingIds || ids.slice(),
        translations: translations || {}
      };
    }

    var parsed = null;
    if (Array.isArray(raw)) {
      parsed = raw;
    } else {
      parsed = tryParseArray(stripWrappers(extractModelContent(raw)));
    }
    if (!parsed) return fail('parse_error');

    var translations = {};
    for (var i = 0; i < parsed.length; i++) {
      var row = parsed[i];
      if (!row || row.id == null) continue;
      var id = String(row.id);
      var text = row.text == null ? '' : String(row.text).trim();
      if (!text) continue;
      translations[id] = text;
    }
    var missingIds = ids.filter(function (id) { return !translations[id]; });
    if (missingIds.length) {
      return fail('missing_id', missingIds, translations);
    }
    return { ok: true, reason: null, missingIds: [], translations: translations };
  }

  function extractPlainTranslation(raw) {
    return stripWrappers(extractModelContent(raw)).trim();
  }

  function requestLooksLikeBatch(body) {
    var system = body && body.messages && body.messages[0] && body.messages[0].content || '';
    return system.indexOf('strict JSON') !== -1 || system.indexOf('严格 JSON') !== -1;
  }

  async function runBatchTranslation(items, options) {
    var opts = options || {};
    var targetLanguage = opts.targetLanguage || 'zh-CN';
    var glossary = opts.glossary;
    var glossaryHash = hashGlossary(glossary);
    var cache = opts.cache || new Map();
    var httpPost = opts.httpPost;
    var model = opts.model;
    var httpCalls = 0;
    var results = [];
    var cacheKeys = [];
    var pending = [];
    var seenInRun = new Map();
    var list = items || [];

    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var id = String(item.id);
      var text = String(item.text == null ? '' : item.text);
      var cacheKey = buildCacheKey(targetLanguage, glossaryHash, text);
      cacheKeys.push(cacheKey);
      if (cache.has(cacheKey)) {
        results.push({
          id: id,
          source: text,
          translated: cache.get(cacheKey),
          fromCache: true,
          usedFallback: false,
          cacheKey: cacheKey,
          glossaryHash: glossaryHash
        });
        continue;
      }
      if (seenInRun.has(cacheKey)) {
        seenInRun.get(cacheKey).aliasIds.push(id);
        continue;
      }
      var slot = { id: id, text: text, cacheKey: cacheKey, aliasIds: [] };
      seenInRun.set(cacheKey, slot);
      pending.push(slot);
    }

    var chunks = chunkTranslationItems(pending.map(function (slot) {
      return { id: slot.id, text: slot.text };
    }));
    var byId = new Map(pending.map(function (slot) { return [slot.id, slot]; }));
    var translatedByKey = new Map();

    for (var c = 0; c < chunks.length; c++) {
      var chunk = chunks[c];
      var request = buildBatchTranslationRequest(chunk, {
        targetLanguage: targetLanguage,
        glossary: glossary,
        model: model
      });
      var parsed = {
        ok: false,
        reason: 'http_error',
        missingIds: chunk.map(function (row) { return String(row.id); }),
        translations: {}
      };
      try {
        httpCalls += 1;
        var raw = await httpPost(request);
        parsed = parseBatchTranslationResponse(raw, chunk.map(function (row) { return row.id; }));
      } catch (error) {
        parsed = {
          ok: false,
          reason: 'http_error',
          missingIds: chunk.map(function (row) { return String(row.id); }),
          translations: {}
        };
      }

      if (parsed.ok) {
        for (var s = 0; s < chunk.length; s++) {
          var okItem = chunk[s];
          var okSlot = byId.get(String(okItem.id));
          var translated = parsed.translations[String(okItem.id)];
          cache.set(okSlot.cacheKey, translated);
          translatedByKey.set(okSlot.cacheKey, { translated: translated, usedFallback: false });
        }
        continue;
      }

      for (var f = 0; f < chunk.length; f++) {
        var failItem = chunk[f];
        var failSlot = byId.get(String(failItem.id));
        var singleReq = buildSingleTranslationRequest(failItem.text, {
          targetLanguage: targetLanguage,
          glossary: glossary,
          model: model
        });
        var fallbackText = failItem.text;
        var stored = false;
        try {
          httpCalls += 1;
          var singleRaw = await httpPost(singleReq);
          var plain = extractPlainTranslation(singleRaw).trim();
          if (plain) {
            fallbackText = plain;
            stored = true;
          }
        } catch (error) {
          fallbackText = failItem.text;
        }
        if (stored) cache.set(failSlot.cacheKey, fallbackText);
        translatedByKey.set(failSlot.cacheKey, { translated: fallbackText, usedFallback: true });
      }
    }

    for (var p = 0; p < pending.length; p++) {
      var pendingSlot = pending[p];
      var found = translatedByKey.get(pendingSlot.cacheKey);
      var row = {
        id: pendingSlot.id,
        source: pendingSlot.text,
        translated: found ? found.translated : pendingSlot.text,
        fromCache: false,
        usedFallback: found ? found.usedFallback : false,
        cacheKey: pendingSlot.cacheKey,
        glossaryHash: glossaryHash
      };
      results.push(row);
      for (var a = 0; a < pendingSlot.aliasIds.length; a++) {
        results.push({
          id: pendingSlot.aliasIds[a],
          source: pendingSlot.text,
          translated: row.translated,
          fromCache: true,
          usedFallback: row.usedFallback,
          cacheKey: pendingSlot.cacheKey,
          glossaryHash: glossaryHash
        });
      }
    }

    var order = new Map(list.map(function (item, index) { return [String(item.id), index]; }));
    results.sort(function (a, b) {
      return (order.get(a.id) || 0) - (order.get(b.id) || 0);
    });

    return {
      ok: true,
      httpCalls: httpCalls,
      glossaryHash: glossaryHash,
      cacheKeys: cacheKeys,
      results: results,
      batches: chunks.length,
      requestLooksLikeBatch: requestLooksLikeBatch
    };
  }

  async function translateSelection(text, options) {
    var opts = options || {};
    var targetLanguage = opts.targetLanguage || 'zh-CN';
    var glossary = opts.glossary;
    var glossaryHash = hashGlossary(glossary);
    var cache = opts.cache || null;
    var source = String(text == null ? '' : text);
    var cacheKey = buildCacheKey(targetLanguage, glossaryHash, source);
    if (cache && cache.has(cacheKey)) {
      return {
        text: cache.get(cacheKey),
        cacheKey: cacheKey,
        glossaryHash: glossaryHash,
        fromCache: true,
        request: null,
        requiresJson: false
      };
    }
    var request = buildSingleTranslationRequest(source, {
      targetLanguage: targetLanguage,
      glossary: glossary,
      model: opts.model
    });
    var raw = await opts.httpPost(request);
    var plain = extractPlainTranslation(raw).trim();
    if (!plain) plain = source;
    if (cache) cache.set(cacheKey, plain);
    return {
      text: plain,
      cacheKey: cacheKey,
      glossaryHash: glossaryHash,
      fromCache: false,
      request: request,
      requiresJson: false
    };
  }

  var api = {
    BATCH_MAX_ITEMS: BATCH_MAX_ITEMS,
    BATCH_MAX_CHARS: BATCH_MAX_CHARS,
    GLOSSARY_MAX_ENTRIES: GLOSSARY_MAX_ENTRIES,
    normalizeGlossary: normalizeGlossary,
    hashGlossary: hashGlossary,
    buildCacheKey: buildCacheKey,
    chunkTranslationItems: chunkTranslationItems,
    buildBatchTranslationRequest: buildBatchTranslationRequest,
    buildSingleTranslationRequest: buildSingleTranslationRequest,
    parseBatchTranslationResponse: parseBatchTranslationResponse,
    extractModelContent: extractModelContent,
    extractPlainTranslation: extractPlainTranslation,
    runBatchTranslation: runBatchTranslation,
    translateSelection: translateSelection
  };

  root.BatchTranslator = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
