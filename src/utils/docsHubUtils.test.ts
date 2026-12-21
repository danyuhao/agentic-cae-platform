import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOCS_HUB_SECTIONS } from '../data/docsHubData';
import { buildDocsRailItems, DOCS_OVERVIEW_ITEM } from './docsHubUtils';

const COUNTS = { apis: 12, manuals: 8, skills: 6, arch: null, uxkb: 38 };

test('rail 固定顺序：overview 置顶 + 五分区声明顺序', () => {
  const items = buildDocsRailItems(COUNTS);
  assert.deepEqual(
    items.map(i => i.id),
    ['overview', 'apis', 'manuals', 'skills', 'arch', 'uxkb']
  );
  assert.equal(items[0].id, DOCS_OVERVIEW_ITEM.id);
});

test('计数按分区 id 合并，overview 计数为 null', () => {
  const items = buildDocsRailItems(COUNTS);
  assert.equal(items.find(i => i.id === 'apis')!.count, 12);
  assert.equal(items.find(i => i.id === 'manuals')!.count, 8);
  assert.equal(items.find(i => i.id === 'skills')!.count, 6);
  assert.equal(items.find(i => i.id === 'arch')!.count, null);
  assert.equal(items.find(i => i.id === 'uxkb')!.count, 38);
  assert.equal(items.find(i => i.id === 'overview')!.count, null);
});

test('分区 id 唯一且 label/description 非空、highlights 至少 2 条', () => {
  const ids = new Set();
  DOCS_HUB_SECTIONS.forEach(s => {
    assert.ok(!ids.has(s.id), `${s.id} 重复`);
    ids.add(s.id);
    assert.ok(s.label.length > 0, `${s.id} 无 label`);
    assert.ok(s.description.length > 0, `${s.id} 无 description`);
    assert.ok(s.highlights.length >= 2, `${s.id} highlights 少于 2 条`);
  });
});

test('自定义计数输入完全透传（不内置默认数据）', () => {
  const items = buildDocsRailItems({ apis: 0, manuals: 0, skills: 0, arch: null, uxkb: 0 });
  assert.equal(items.find(i => i.id === 'apis')!.count, 0);
  assert.equal(items.find(i => i.id === 'uxkb')!.count, 0);
});
