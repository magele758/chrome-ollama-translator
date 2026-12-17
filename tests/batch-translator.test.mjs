import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const {
  chunkTranslationItems,
  buildBatchTranslationRequest,
  parseBatchTranslationResponse,
  hashGlossary,
  buildCacheKey,
  runBatchTranslation,
  translateSelection,
  normalizeGlossary
} = require('../lib/batch-translator.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function openai(content) {
  return { choices: [{ message: { content } }] };
}

function isBatchRequest(body) {
  const system = body?.messages?.[0]?.content || '';
  return system.includes('strict JSON') || system.includes('严格 JSON');
}

test('chunkTranslationItems caps a batch at 8 items or 1500 chars', () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: String(i), text: `node-${i}` }));
  const chunks = chunkTranslationItems(items);
  assert.deepEqual(chunks.map((chunk) => chunk.length), [8, 8, 4]);

  const bulky = Array.from({ length: 4 }, (_, i) => ({ id: String(i), text: 'y'.repeat(500) }));
  assert.deepEqual(chunkTranslationItems(bulky).map((chunk) => chunk.length), [3, 1]);
});

test('20 nodes succeed with at most 4 HTTP calls', async () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: String(i), text: `segment ${i}` }));
  const calls = [];
  const outcome = await runBatchTranslation(items, {
    targetLanguage: 'zh-CN',
    glossary: [],
    httpPost: async (body) => {
      calls.push(body);
      assert.equal(body.stream, false);
      assert.equal(isBatchRequest(body), true);
      const payload = JSON.parse(body.messages[1].content);
      assert.ok(payload.length <= 8);
      const chars = payload.reduce((sum, row) => sum + row.text.length, 0);
      assert.ok(chars <= 1500);
      return openai(JSON.stringify(payload.map((row) => ({ id: row.id, text: `译:${row.text}` }))));
    }
  });

  assert.ok(calls.length <= 4);
  assert.equal(calls.length, 3);
  assert.equal(outcome.results.length, 20);
  assert.equal(outcome.results[0].translated, '译:segment 0');
  assert.equal(outcome.results[19].translated, '译:segment 19');
  assert.equal(outcome.results.every((row) => row.source && row.translated), true);
});

test('a batch missing an id falls back only that batch and keeps original text', async () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: String(i), text: `origin-${i}` }));
  const calls = [];
  const outcome = await runBatchTranslation(items, {
    targetLanguage: 'zh-CN',
    httpPost: async (body) => {
      calls.push(body);
      if (!isBatchRequest(body)) {
        const source = body.messages[1].content;
        if (source === 'origin-10') {
          throw new Error('single failed');
        }
        return openai(`单译:${source}`);
      }
      const payload = JSON.parse(body.messages[1].content);
      const missing = payload.some((row) => row.id === '10');
      const rows = payload
        .filter((row) => !(missing && row.id === '10'))
        .map((row) => ({ id: row.id, text: `批译:${row.text}` }));
      return openai(JSON.stringify(rows));
    }
  });

  const batchCalls = calls.filter(isBatchRequest);
  const singleCalls = calls.filter((body) => !isBatchRequest(body));
  assert.equal(batchCalls.length, 3);
  assert.equal(singleCalls.length, 8);
  const singleSources = singleCalls.map((body) => body.messages[1].content).sort();
  assert.deepEqual(singleSources, Array.from({ length: 8 }, (_, i) => `origin-${i + 8}`).sort());

  assert.equal(outcome.results.length, 20);
  for (const row of outcome.results) {
    assert.equal(row.source, `origin-${row.id}`);
    assert.ok(row.translated);
  }
  assert.equal(outcome.results[10].translated, 'origin-10');
  assert.equal(outcome.results[10].usedFallback, true);
  assert.equal(outcome.results[9].translated, '单译:origin-9');
  assert.equal(outcome.results[0].usedFallback, false);
  assert.equal(outcome.results[19].translated, '批译:origin-19');

  const broken = parseBatchTranslationResponse('not-json', ['1']);
  assert.equal(broken.ok, false);
  const missing = parseBatchTranslationResponse(
    openai(JSON.stringify([{ id: '1', text: 'ok' }, { id: '2', text: '' }])),
    ['1', '2']
  );
  assert.equal(missing.ok, false);
  assert.deepEqual(missing.missingIds, ['2']);
});

test('glossary locks terms, cache keys include glossaryHash, duplicates skip HTTP', async () => {
  const glossary = [
    { source: 'Kubernetes', target: '库伯内特斯' },
    { source: 'Ollama', target: '奥拉玛' }
  ];
  const glossaryHash = hashGlossary(glossary);
  const items = Array.from({ length: 20 }, (_, i) => ({
    id: String(i),
    text: `term-${i % 10} about Kubernetes`
  }));
  const cache = new Map();
  const calls = [];

  const outcome = await runBatchTranslation(items, {
    targetLanguage: 'zh-CN',
    glossary,
    cache,
    httpPost: async (body) => {
      calls.push(body);
      const system = body.messages[0].content;
      assert.match(system, /Kubernetes => 库伯内特斯/);
      assert.match(system, /Ollama => 奥拉玛/);
      assert.match(system, /禁止改译/);
      assert.equal(body.stream, false);
      const payload = JSON.parse(body.messages[1].content);
      return openai(JSON.stringify(payload.map((row) => ({
        id: row.id,
        text: row.text.replace('Kubernetes', '库伯内特斯')
      }))));
    }
  });

  assert.equal(outcome.cacheKeys.length, 20);
  for (const key of outcome.cacheKeys) {
    assert.ok(key.includes(glossaryHash));
    assert.equal(key, buildCacheKey('zh-CN', glossary, key.slice(('zh-CN' + glossaryHash).length)));
  }
  assert.equal(normalizeGlossary(glossary).length, 2);
  assert.ok(calls.length <= 4);
  assert.equal(calls.length, 2);
  assert.equal(outcome.results.filter((row) => row.fromCache).length, 10);

  const again = await runBatchTranslation(items, {
    targetLanguage: 'zh-CN',
    glossary,
    cache,
    httpPost: async () => {
      throw new Error('cache hit must not call HTTP');
    }
  });
  assert.equal(again.httpCalls, 0);
  assert.equal(again.results.every((row) => row.fromCache), true);

  const request = buildBatchTranslationRequest(
    [{ id: '1', text: 'Deploy Kubernetes with Ollama' }],
    { targetLanguage: 'zh-CN', glossary }
  );
  assert.equal(request.stream, false);
  assert.match(request.messages[0].content, /source => target/);
});

test('selection path returns plain text and does not require JSON', async () => {
  let seen = null;
  const result = await translateSelection('Hello Kubernetes', {
    targetLanguage: 'zh-CN',
    glossary: [{ source: 'Kubernetes', target: '库伯内特斯' }],
    httpPost: async (body) => {
      seen = body;
      return openai('你好，库伯内特斯');
    }
  });

  assert.equal(typeof result.text, 'string');
  assert.equal(result.text, '你好，库伯内特斯');
  assert.equal(result.requiresJson, false);
  assert.equal(seen.stream, false);
  assert.equal(seen.messages[1].content, 'Hello Kubernetes');
  const system = seen.messages[0].content;
  assert.match(system, /plain text/);
  assert.equal(system.includes('strict JSON'), false);
  assert.equal(system.includes('[{"id"'), false);
  assert.match(system, /Kubernetes => 库伯内特斯/);
  assert.match(system, /禁止改译/);

  const parsed = parseBatchTranslationResponse(openai('你好，库伯内特斯'), ['1']);
  assert.equal(parsed.ok, false);
});

test('syntax check background.js content.js options.js', () => {
  for (const file of ['background.js', 'content.js', 'options.js']) {
    execFileSync(process.execPath, ['--check', file], { cwd: root, stdio: 'pipe' });
  }
  const background = fs.readFileSync(path.join(root, 'background.js'), 'utf8');
  const content = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
  const options = fs.readFileSync(path.join(root, 'options.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'options.html'), 'utf8');
  assert.match(background, /translateBatch/);
  assert.match(background, /glossary/);
  assert.match(content, /action:\s*'translateBatch'/);
  assert.match(content, /action:\s*'translate'/);
  assert.match(content, /buildCacheKey|buildTranslationCacheKey/);
  assert.match(options, /qwen2\.5:7b/);
  assert.match(options, /glossary/);
  assert.match(html, /qwen2\.5:7b/);
  assert.match(html, /不下载权重/);
});
