import test from 'node:test';
import assert from 'node:assert/strict';
import { UX_KB_ITEMS, UX_KB_FLOWS, UX_KB_CASES, UX_KB_TOKENS } from '../data/uxKbData';
import {
  UX_KB_CATEGORY_META,
  buildUxKbCategoryIndex,
  filterUxKbItems,
  resolveUxKbFlow,
  searchUxKb,
  resolveUxKbRelated,
  resolveUxKbCaseRefs,
  resolveUxKbCaseItems,
  UX_KB_TOKEN_GROUP_META,
  groupUxKbTokens
} from './uxKbUtils';

test('UX_KB_CATEGORY_META 八分类固定顺序', () => {
  assert.deepEqual(
    UX_KB_CATEGORY_META.map(m => m.key),
    ['ia', 'ixd', 'visual', 'principle', 'method', 'resource', 'practice', 'checklist']
  );
  assert.equal(UX_KB_CATEGORY_META[0].label, '信息架构');
});

test('buildUxKbCategoryIndex 计数与数据一致，count=0 也返回', () => {
  const index = buildUxKbCategoryIndex(UX_KB_ITEMS);
  assert.equal(index.length, 8);
  index.forEach(entry => {
    assert.equal(entry.count, UX_KB_ITEMS.filter(i => i.category === entry.key).length);
  });
  // 信息架构 7 条（12-16 新增 1 条）、设计原则 9 条（12-16 新增 2 条）
  assert.equal(index.find(e => e.key === 'ia')?.count, 7);
  assert.equal(index.find(e => e.key === 'principle')?.count, 9);
  // 总数 = 全部条目
  assert.equal(index.reduce((acc, e) => acc + e.count, 0), UX_KB_ITEMS.length);
});

test('filterUxKbItems 按分类过滤', () => {
  const ia = filterUxKbItems(UX_KB_ITEMS, 'ia');
  assert.equal(ia.length, 7);
  assert.ok(ia.every(i => i.category === 'ia'));
});

test('resolveUxKbFlow 步骤 itemIds 全部可解析且保持声明顺序', () => {
  UX_KB_FLOWS.forEach(flow => {
    const { steps } = resolveUxKbFlow(flow, UX_KB_ITEMS);
    assert.equal(steps.length, flow.steps.length);
    steps.forEach((s, idx) => {
      assert.equal(s.id, flow.steps[idx].id);
      assert.equal(s.items.length, s.itemIds.length);
      s.items.forEach((item, itemIdx) => {
        assert.equal(item.id, s.itemIds[itemIdx]);
      });
    });
  });
  // 设计顺序流程第三步挂 4 条视觉条目
  const flow3 = resolveUxKbFlow(UX_KB_FLOWS[2], UX_KB_ITEMS);
  assert.equal(flow3.steps[2].items.length, 4);
});

test('searchUxKb 命中标题/摘要/标签，空查询返回全部', () => {
  assert.equal(searchUxKb(UX_KB_ITEMS, '').length, UX_KB_ITEMS.length);
  const hits = searchUxKb(UX_KB_ITEMS, '冗余');
  assert.ok(hits.some(i => i.id === 'ux-ia-01'));
  const tagHits = searchUxKb(UX_KB_ITEMS, 'badge'.toUpperCase());
  assert.equal(tagHits.length, 0); // 无 badge 标签
  const hick = searchUxKb(UX_KB_ITEMS, 'hick');
  assert.ok(hick.length >= 1);
});

test('resolveUxKbRelated 解析相关条目', () => {
  const item = UX_KB_ITEMS.find(i => i.id === 'ux-ia-01')!;
  const related = resolveUxKbRelated(item, UX_KB_ITEMS);
  assert.deepEqual(related.map(r => r.id), item.relatedIds);
  assert.ok(related.length > 0);
});

test('数据完整性：relatedIds 与 flow itemIds 均指向存在的条目', () => {
  const ids = new Set(UX_KB_ITEMS.map(i => i.id));
  UX_KB_ITEMS.forEach(i => {
    i.relatedIds.forEach(rid => assert.ok(ids.has(rid), `${i.id} -> ${rid} 不存在`));
  });
  UX_KB_FLOWS.forEach(f => {
    f.steps.forEach(s => {
      s.itemIds.forEach(id => assert.ok(ids.has(id), `${f.id}/${s.id} -> ${id} 不存在`));
    });
  });
});

test('案例数据完整性：caseRefIds 与 itemIds 双向一致', () => {
  const caseIds = new Set(UX_KB_CASES.map(c => c.id));
  const itemIds = new Set(UX_KB_ITEMS.map(i => i.id));

  // 知识条目引用的案例 id 必须存在，且案例反链包含该条目
  UX_KB_ITEMS.forEach(item => {
    (item.caseRefIds ?? []).forEach(cid => {
      assert.ok(caseIds.has(cid), `${item.id} -> case ${cid} 不存在`);
      const kase = UX_KB_CASES.find(c => c.id === cid)!;
      assert.ok(kase.itemIds.includes(item.id), `case ${cid}.itemIds 缺少 ${item.id}`);
    });
  });

  // 案例反链的条目 id 必须存在，且条目引用包含该案例
  UX_KB_CASES.forEach(kase => {
    kase.itemIds.forEach(iid => {
      assert.ok(itemIds.has(iid), `${kase.id} -> item ${iid} 不存在`);
      const item = UX_KB_ITEMS.find(i => i.id === iid)!;
      assert.ok((item.caseRefIds ?? []).includes(kase.id), `${iid}.caseRefIds 缺少 ${kase.id}`);
    });
  });
});

test('案例模板五段式非空', () => {
  UX_KB_CASES.forEach(kase => {
    ['background', 'problem', 'decision', 'verification', 'review'].forEach(field => {
      assert.ok((kase as any)[field].length > 10, `${kase.id}.${field} 为空或过短`);
    });
    assert.ok(kase.itemIds.length > 0, `${kase.id} 无反链知识`);
  });
});

test('resolveUxKbCaseRefs 保持声明顺序且全部可解析', () => {
  const item = UX_KB_ITEMS.find(i => i.id === 'ux-method-02')!;
  const cases = resolveUxKbCaseRefs(item, UX_KB_CASES);
  assert.deepEqual(cases.map(c => c.id), item.caseRefIds);
  assert.equal(cases.length, 4);
});

test('resolveUxKbCaseItems 反链解析正确', () => {
  const kase = UX_KB_CASES.find(c => c.id === 'case-flat-inbox')!;
  const items = resolveUxKbCaseItems(kase, UX_KB_ITEMS);
  assert.deepEqual(items.map(i => i.id), kase.itemIds);
  assert.equal(items.length, 11);
  assert.ok(items.every(i => (i.caseRefIds ?? []).includes('case-flat-inbox')));
});

test('groupUxKbTokens 九分组固定顺序且计数与数据一致', () => {
  const groups = groupUxKbTokens(UX_KB_TOKENS);
  assert.deepEqual(
    groups.map(g => g.key),
    ['surface', 'text', 'border', 'brand', 'semantic', 'type', 'radius', 'layout', 'numeric']
  );
  groups.forEach(g => {
    assert.equal(g.tokens.length, UX_KB_TOKENS.filter(t => t.group === g.key).length);
    assert.ok(g.tokens.length > 0, `${g.key} 分组为空`);
  });
  // 总数 = 全部 token
  assert.equal(groups.reduce((acc, g) => acc + g.tokens.length, 0), UX_KB_TOKENS.length);
});

test('Token 数据完整性：name/value/usage 非空且 id 唯一', () => {
  const ids = new Set();
  UX_KB_TOKENS.forEach(t => {
    assert.ok(t.name.length > 0 && t.value.length > 0 && t.usage.length > 0, `${t.id} 字段为空`);
    assert.ok(!ids.has(t.id), `${t.id} 重复`);
    ids.add(t.id);
  });
});
