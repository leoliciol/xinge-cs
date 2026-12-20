import {
  CARRIER_NAMES,
  PLACE_NAMES,
} from './wikiGuard';
import { WikiPage, WikiRule, WikiSlot, wikiStore } from './wikiStore';
import { wikiService } from './wikiService';
import {
  COMPILE_SYSTEM_PROMPT,
  WIKI_SLOT_GUIDE,
  WIKI_TOPICS,
} from '../prompts/wikiPrompts';
import { callDeepSeekJson } from './wikiLlm';

export type CompiledItem = {
  type: 'rule' | 'fact' | 'description' | 'uncertain';
  title?: string;
  statement: string;
  semantic_desc?: string;
  topic?: string;
  slot_key?: string;
  current_value?: string;
  value_type?: string;
  excerpt?: string;
  source_doc?: string;
  conflict_group?: number;
};

function norm(value: string): string {
  return (value || '')
    .replace(/\s+/g, '')
    .replace(/[，。,.!！?？~～]/g, '')
    .toLowerCase();
}

function inferTopic(text: string): string {
  if (/退货|退款|换货|退换/.test(text)) return 'return_policy';
  if (/发货地|从哪里发|哪里发|从.{1,6}发货/.test(text)) return 'ship_address';
  if (/到货|几天到|多久到|几天能到/.test(text)) return 'arrival_time';
  if (/发货时间|多久发货|何时发|什么时候发|发货时效/.test(text)) return 'ship_time';
  if (/快递|物流|承运|发货公司|顺丰|圆通|中通|申通|韵达|极兔|京东|德邦|邮政/.test(text)) {
    return 'shipping_carrier';
  }
  return 'general';
}

function extractCarrier(text: string): string {
  const hit = CARRIER_NAMES.find((name) => (text || '').includes(name));
  return hit || '';
}

function extractPlace(text: string): string {
  const hits = PLACE_NAMES.filter((p) => (text || '').includes(p));
  return hits.length ? hits.join('') : '';
}

function extractDuration(text: string): string {
  const m = (text || '').match(
    /(\d+(?:\.\d+)?\s*(?:小时|天|日|个工作日))/,
  );
  return m ? m[0].replace(/\s+/g, ' ') : '';
}

export type ConflictInfo = {
  description: string;
  slot_key?: string;
  statements: string[];
  group?: number;
  values?: string[];
};

function isCarrierConflictItem(item: any): boolean {
  if (!item) return false;
  if (item.type === 'fact') return item.slot_key === 'carrier';
  if (item.type === 'rule') {
    return (
      (item.topic === 'shipping_carrier' || item.topic === 'general') &&
      !!extractCarrier(item.statement || '')
    );
  }
  return false;
}

function carrierOfItem(item: any): string {
  if (!item) return '';
  if (item.type === 'fact') {
    return extractCarrier(item.current_value || item.statement || '');
  }
  return extractCarrier(item.statement || '');
}

function conflictValueOfItem(item: any): string {
  if (!item) return '';
  if (item.type === 'fact') return norm(item.current_value || '');
  if (item.type === 'rule' && isCarrierConflictItem(item)) {
    return norm(carrierOfItem(item));
  }
  return norm(item.statement || item.current_value || '');
}

function slotKeyForItem(item: any): string {
  if (!item) return '';
  if (item.type === 'fact') return item.slot_key || '';
  if (item.type === 'rule' && isCarrierConflictItem(item)) return 'carrier';
  return '';
}

function discardKey(slotKey: string, value: any): string {
  return `${slotKey || ''}\u0000${norm(value)}`;
}

function isItemValueDiscarded(item: any, discardedSet: Set<string>): boolean {
  const slot = slotKeyForItem(item);
  if (!slot) return false;
  const value = conflictValueOfItem(item);
  if (!value) return false;
  return discardedSet.has(discardKey(slot, value));
}

function normalizeItem(raw: any, sourceDoc: string): CompiledItem | null {
  const statement = String(raw?.statement || raw?.excerpt || '').trim();
  if (!statement) return null;
  let type = raw?.type;
  if (!['rule', 'fact', 'description', 'uncertain'].includes(type)) {
    type = 'uncertain';
  }

  const item: CompiledItem = {
    type,
    title: String(raw?.title || statement).slice(0, 80),
    statement,
    semantic_desc: String(raw?.semantic_desc || '').trim(),
    excerpt: String(raw?.excerpt || statement).trim(),
    source_doc: sourceDoc,
    topic: String(raw?.topic || '').trim(),
    slot_key: String(raw?.slot_key || '').trim(),
    current_value: String(raw?.current_value || '').trim(),
    value_type: String(raw?.value_type || '').trim(),
  };

  if (type === 'rule') {
    if (!WIKI_TOPICS.includes(item.topic || '')) {
      item.topic = inferTopic(statement);
    }
    if (!item.semantic_desc) item.semantic_desc = statement;
  }

  if (type === 'fact') {
    const combined = `${statement} ${item.current_value}`;
    if (!item.slot_key) {
      item.topic = inferTopic(combined);
      item.slot_key =
        item.topic === 'shipping_carrier'
          ? 'carrier'
          : item.topic === 'general'
            ? 'general'
            : item.topic;
    }
    if (!item.current_value) {
      if (item.slot_key === 'carrier') {
        item.current_value = extractCarrier(combined);
      } else if (item.slot_key === 'ship_address') {
        item.current_value = extractPlace(combined);
      } else if (item.slot_key === 'ship_time' || item.slot_key === 'arrival_time') {
        item.current_value = extractDuration(combined);
      } else {
        item.current_value = statement;
      }
    }
    if (!item.value_type) {
      item.value_type =
        item.slot_key === 'carrier'
          ? 'express'
          : item.slot_key === 'ship_address'
            ? 'address'
            : item.slot_key === 'ship_time' || item.slot_key === 'arrival_time'
              ? 'duration'
              : 'text';
    }
    if (!item.current_value) {
      item.type = 'uncertain';
    }
    if (!item.semantic_desc) {
      item.semantic_desc = `${statement}`;
    }
  }

  if (type === 'description') {
    item.topic = item.topic || 'general';
  }

  return item;
}

function detectConflicts(
  items: CompiledItem[],
  publishedValues: Map<string, string>,
  discardedSet: Set<string>,
): {
  conflicts: ConflictInfo[];
  conflictGroups: Set<number>;
} {
  const conflicts: ConflictInfo[] = [];
  const conflictGroups = new Set<number>();
  let group = 1;

  // 按 slot 汇总：carrier 规则句与 carrier 槽位事实合并，其它事实按 slot_key
  const bySlot = new Map<string, CompiledItem[]>();
  for (const item of items) {
    const slot = slotKeyForItem(item);
    if (!slot) continue;
    if (!bySlot.has(slot)) bySlot.set(slot, []);
    bySlot.get(slot)!.push(item);
  }

  for (const [slotKey, slotItems] of bySlot.entries()) {
    const current = publishedValues.get(slotKey) || '';
    const candidateValues = new Set<string>();
    for (const item of slotItems) {
      const value = conflictValueOfItem(item);
      if (!value) continue;
      if (discardedSet.has(discardKey(slotKey, value))) continue;
      if (current && value === current) continue;
      candidateValues.add(value);
    }
    if (!candidateValues.size) continue;
    // 首次使用且只有一个新值：不建冲突组，作为普通 add
    if (!current && candidateValues.size <= 1) continue;

    const id = group++;
    for (const item of slotItems) {
      const value = conflictValueOfItem(item);
      if (!value) continue;
      if (discardedSet.has(discardKey(slotKey, value))) continue;
      if (current) {
        if (value !== current && !candidateValues.has(value)) continue;
      } else if (!candidateValues.has(value)) {
        continue;
      }
      item.conflict_group = id;
      conflictGroups.add(id);
    }
    const involved = slotItems.filter((x) => x.conflict_group === id);
    conflicts.push({
      description: `${slotKey} 冲突：当前值「${current || '无'}」，新录入「${[...candidateValues].join('、')}」`,
      slot_key: slotKey,
      statements: involved.map((x) => x.statement || x.current_value || ''),
      group: id,
      values: current ? [current, ...candidateValues] : [...candidateValues],
    });
  }

  return { conflicts, conflictGroups };
}

function stableItemKey(item: any): string {
  const raw = `${item.source_doc || ''}|${item.type || ''}|${item.topic || ''}|${item.slot_key || ''}|${item.statement || ''}|${item.current_value || ''}`;
  let h = 5381;
  for (let i = 0; i < raw.length; i += 1) {
    h = ((h << 5) + h + raw.charCodeAt(i)) >>> 0;
  }
  return h.toString(36);
}

type PublishedCache = {
  publishedRules: WikiRule[];
  publishedSlots: WikiSlot[];
  rulesById: Map<number, WikiRule>;
  rulesByStatementSource: Map<string, WikiRule>;
  rulesBySourceTopic: Map<string, WikiRule[]>;
  slotsByKey: Map<string, WikiSlot>;
  slotsById: Map<number, WikiSlot>;
  discardedValues: { slot_key: string; value: string }[];
  discardedSet: Set<string>;
  publishedValues: Map<string, string>;
};

function ruleStatementKey(sourceDoc: any, statement: any): string {
  return `${sourceDoc || ''}\u0000${norm(statement || '')}`;
}

export class WikiCompiler {
  private async buildPublishedCache(): Promise<PublishedCache> {
    const [publishedRules, publishedSlots, discardedRows] = await Promise.all([
      wikiStore.listRules(),
      wikiStore.listSlots(),
      wikiStore.listDiscardedValues(),
    ]);
    const rulesById = new Map<number, WikiRule>();
    const rulesByStatementSource = new Map<string, WikiRule>();
    const rulesBySourceTopic = new Map<string, WikiRule[]>();
    for (const rule of publishedRules) {
      if (rule.id !== undefined) rulesById.set(rule.id, rule);
      rulesByStatementSource.set(
        ruleStatementKey(rule.source_doc, rule.statement),
        rule,
      );
      const key = `${rule.source_doc || ''}\u0000${rule.topic || ''}`;
      if (!rulesBySourceTopic.has(key)) rulesBySourceTopic.set(key, []);
      rulesBySourceTopic.get(key)!.push(rule);
    }
    const slotsByKey = new Map<string, WikiSlot>();
    const slotsById = new Map<number, WikiSlot>();
    for (const slot of publishedSlots) {
      slotsByKey.set(slot.slot_key, slot);
      if (slot.id !== undefined) slotsById.set(slot.id, slot);
    }

    const publishedValues = new Map<string, string>();
    const carrierCandidates: { id: number; value: string }[] = [];
    for (const rule of publishedRules) {
      if (rule.topic !== 'shipping_carrier') continue;
      const carrier = extractCarrier(rule.statement || '');
      if (carrier) {
        carrierCandidates.push({ id: Number(rule.id || 0), value: norm(carrier) });
      }
    }
    for (const slot of publishedSlots) {
      if (slot.slot_key !== 'carrier') continue;
      const carrier = extractCarrier(slot.current_value || '') || slot.current_value;
      if (carrier) {
        carrierCandidates.push({
          id: Number(slot.id || 0),
          value: norm(carrier),
        });
      }
    }
    const distinctCarriers = new Set(carrierCandidates.map((c) => c.value));
    if (distinctCarriers.size > 1) {
      console.warn(
        `[wiki] 检测到多个 carrier 发布值，取 id 最大者: ${[...distinctCarriers].join(', ')}`,
      );
    }
    if (carrierCandidates.length) {
      const latest = carrierCandidates.reduce((a, b) => (b.id >= a.id ? b : a));
      publishedValues.set('carrier', latest.value);
    }
    for (const slot of publishedSlots) {
      if (slot.slot_key === 'carrier') continue;
      const value = norm(slot.current_value || '');
      if (value) publishedValues.set(slot.slot_key, value);
    }

    const discardedSet = new Set<string>(
      discardedRows.map((d) => discardKey(d.slot_key, d.value)),
    );

    return {
      publishedRules,
      publishedSlots,
      rulesById,
      rulesByStatementSource,
      rulesBySourceTopic,
      slotsByKey,
      slotsById,
      discardedValues: discardedRows,
      discardedSet,
      publishedValues,
    };
  }

  public async compile(cfg: any, sourceDoc?: string): Promise<any> {
    const allDocs = wikiService.listDocs();
    const docs = sourceDoc
      ? allDocs.filter((d) => d.path === sourceDoc || d.title === sourceDoc)
      : allDocs;
    const pages: any[] = [];
    const allItems: CompiledItem[] = [];
    const errors: string[] = [];

    for (const doc of docs) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const result = await callDeepSeekJson(
          cfg,
          COMPILE_SYSTEM_PROMPT,
          `文档：${doc.title}\n\n${doc.content}`,
          { maxTokens: 2048, temperature: 0 },
        );
        const rawItems = Array.isArray(result?.items) ? result.items : [];
        const items = rawItems
          .map((raw: any) => normalizeItem(raw, doc.path))
          .filter(Boolean) as CompiledItem[];
        allItems.push(...items);

        const modelConflicts = Array.isArray(result?.conflicts)
          ? result.conflicts
          : [];

        // 描述句作为软知识直接发布到 kb_doc + FTS5
        // eslint-disable-next-line no-await-in-loop
        await wikiStore.deleteDocsBySource(doc.path);
        for (const item of items.filter((x) => x.type === 'description')) {
          // eslint-disable-next-line no-await-in-loop
          await wikiStore.insertSoftDoc(
            doc.path,
            item.title || doc.title,
            item.statement,
          );
        }

        // eslint-disable-next-line no-await-in-loop
        await wikiStore.deleteDraftPagesBySource(doc.path);
        const links = wikiService.parseLinks(doc.content);
        // eslint-disable-next-line no-await-in-loop
        const pageId = await wikiStore.saveDraftPage({
          title: doc.title,
          source_doc: doc.path,
          raw_text: doc.content,
          compiled_json: JSON.stringify({
            items,
            modelConflicts,
            decisions: {},
            compiled_at: new Date().toISOString(),
          }),
          links: links.join(','),
          status: 'draft',
          version: 1,
        });
        pages.push({
          id: pageId,
          source_doc: doc.path,
          title: doc.title,
          itemCount: items.length,
          items,
          modelConflicts,
          links,
        });
      } catch (error) {
        errors.push(
          `${doc.path}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // 新模型不再需要“冲突组/裁决”数据；条目进入平铺知识列表由 /enable /delete 处理。
    const conflicts: ConflictInfo[] = [];
    const conflictGroups: Set<number> = new Set();

    const pending = await this.getPending();
    return {
      compiledDocs: docs.length,
      pages,
      conflicts,
      conflictGroups: [...conflictGroups],
      errors,
      pending,
    };
  }

  public async parsePage(page: WikiPage): Promise<{
    items: CompiledItem[];
    decisions: Record<string, string>;
    conflicts: any[];
    modelConflicts: any[];
  }> {
    try {
      const json = JSON.parse(page.compiled_json || '{}');
      return {
        items: json.items || [],
        decisions: json.decisions || {},
        conflicts: json.conflicts || [],
        modelConflicts: json.modelConflicts || [],
      };
    } catch {
      return { items: [], decisions: {}, conflicts: [], modelConflicts: [] };
    }
  }

  public async buildDiff(
    page: WikiPage,
    allRules?: WikiRule[],
    allSlots?: WikiSlot[],
  ): Promise<any> {
    const parsed = await this.parsePage(page);
    const [rules, slots] = await Promise.all([
      allRules ? Promise.resolve(allRules) : wikiStore.listAllRules(),
      allSlots ? Promise.resolve(allSlots) : wikiStore.listAllSlots(),
    ]);
    const findRule = (item: any) =>
      rules.find(
        (r) =>
          r.source_doc === item.source_doc &&
          norm(r.statement) === norm(item.statement),
      );
    const findSlot = (item: any) =>
      slots.find(
        (s) =>
          s.slot_key === item.slot_key &&
          norm(s.current_value) === norm(item.current_value) &&
          s.source_doc === item.source_doc,
      ) ||
      slots.find(
        (s) =>
          s.slot_key === item.slot_key &&
          norm(s.current_value) === norm(item.current_value),
      );

    const represented = new Set<string>();
    const items: any[] = [];
    for (const item of parsed.items || []) {
      if (item.type !== 'rule' && item.type !== 'fact') continue;
      const target = item.type === 'rule' ? findRule(item) : findSlot(item);
      const kind = item.type === 'rule' ? 'rule' : 'fact';
      if (target?.id) represented.add(`${kind}:${target.id}`);
      const key = target?.id
        ? `pub:${kind}:${target.id}`
        : `draft:${stableItemKey(item)}`;
      const base: any = { ...item };
      delete base.conflict_group;
      delete base.side;
      delete base.stale;
      delete base.conflict_slot;
      delete base.decision;
      items.push({
        ...base,
        key,
        id: target?.id,
        target_id: target?.id,
        enabled: target ? target.enabled : undefined,
        published: !!target,
        pending: !target,
        source_doc: item.source_doc || page.source_doc,
        action: target ? 'published' : 'add',
      });
    }

    // 全部已发布记录（含 enabled=0 空状态）都进入列表数据源
    for (const rule of rules) {
      if (!rule.id) continue;
      const marker = `rule:${rule.id}`;
      if (represented.has(marker)) continue;
      represented.add(marker);
      items.push({
        key: `pub:rule:${rule.id}`,
        id: rule.id,
        target_id: rule.id,
        type: 'rule',
        title: rule.topic,
        topic: rule.topic,
        statement: rule.statement,
        semantic_desc: rule.semantic_desc,
        source_doc: rule.source_doc,
        enabled: rule.enabled,
        published: true,
        pending: false,
        action: 'published',
      });
    }
    for (const slot of slots) {
      if (!slot.id) continue;
      const marker = `fact:${slot.id}`;
      if (represented.has(marker)) continue;
      represented.add(marker);
      items.push({
        key: `pub:fact:${slot.id}`,
        id: slot.id,
        target_id: slot.id,
        type: 'fact',
        title: slot.slot_key,
        statement: `${slot.slot_key} = ${slot.current_value}`,
        slot_key: slot.slot_key,
        current_value: slot.current_value,
        semantic_desc: slot.semantic_desc,
        value_type: slot.value_type,
        source_doc: slot.source_doc,
        enabled: slot.enabled,
        published: true,
        pending: false,
        action: 'published',
      });
    }

    return {
      id: page.id,
      title: page.title,
      source_doc: page.source_doc,
      links: page.links,
      compiled_at: JSON.parse(page.compiled_json || '{}').compiled_at || '',
      items,
      deletions: [],
      conflicts: [],
      modelConflicts: [],
    };
  }

  public async getPending(): Promise<any[]> {
    const drafts = await wikiStore.listDraftPages();
    if (!drafts.length) return [];
    const [allRules, allSlots] = await Promise.all([
      wikiStore.listAllRules(),
      wikiStore.listAllSlots(),
    ]);
    const result: any[] = [];
    for (const page of drafts) {
      // eslint-disable-next-line no-await-in-loop
      result.push(await this.buildDiff(page, allRules, allSlots));
    }
    return result;
  }

  private ruleFieldKey(rule: any): string {
    const topic = String(rule.topic || 'general');
    if (
      topic === 'shipping_carrier' ||
      extractCarrier(rule.statement || '') ||
      /快递|物流|承运|发货公司/.test(rule.statement || '')
    ) {
      return 'carrier';
    }
    return topic === 'shipping_carrier' ? 'carrier' : topic;
  }

  private slotFieldKey(slot: any): string {
    return slot.slot_key === 'shipping_carrier' ? 'carrier' : String(slot.slot_key || 'general');
  }

  private recordValue(item: any, fieldKey: string): string {
    if (fieldKey === 'carrier') {
      return norm(
        item.type === 'rule'
          ? extractCarrier(item.statement || '')
          : extractCarrier(item.current_value || '') || item.current_value,
      );
    }
    return norm(item.type === 'rule' ? item.statement : item.current_value);
  }

  private async disableOtherEnabled(
    fieldKey: string,
    type: string,
    targetId: number,
    winnerValue: string,
  ): Promise<void> {
    const [rules, slots] = await Promise.all([
      wikiStore.listAllRules(),
      wikiStore.listAllSlots(),
    ]);
    for (const rule of rules) {
      if (rule.id === targetId && type === 'rule') continue;
      if (rule.enabled !== 1 || this.ruleFieldKey(rule) !== fieldKey) continue;
      const value = this.recordValue({ ...rule, type: 'rule' }, fieldKey);
      if (winnerValue && value === winnerValue) continue;
      // eslint-disable-next-line no-await-in-loop
      await wikiStore.setRuleEnabled(rule.id as number, 0);
    }
    for (const slot of slots) {
      if (slot.id === targetId && type === 'fact') continue;
      if (slot.enabled !== 1 || this.slotFieldKey(slot) !== fieldKey) continue;
      const value = this.recordValue({ ...slot, type: 'fact' }, fieldKey);
      if (winnerValue && value === winnerValue) continue;
      // eslint-disable-next-line no-await-in-loop
      await wikiStore.setSlotEnabled(slot.id as number, 0);
    }
  }

  public async enableItem(body: any): Promise<any> {
    const type = body?.type === 'fact' ? 'fact' : 'rule';
    const item = body?.item || {};
    const [rules, slots] = await Promise.all([
      wikiStore.listAllRules(),
      wikiStore.listAllSlots(),
    ]);
    if (type === 'rule') {
      let target: any = null;
      if (body?.id) target = rules.find((r) => r.id === Number(body.id));
      if (!target && body?.item) {
        target =
          rules.find(
            (r) =>
              r.source_doc === (item.source_doc || body.sourceDoc || '') &&
              norm(r.statement) === norm(item.statement),
          ) ||
          rules.find(
            (r) =>
              norm(r.statement) === norm(item.statement) &&
              (r.topic || 'general') === (item.topic || 'general'),
          );
      }
      if (!target) {
        const topic = item.topic || inferTopic(item.statement || '');
        const id = await wikiStore.addRule({
          topic,
          statement: item.statement,
          semantic_desc: item.semantic_desc || item.statement,
          enabled: 1,
          source_doc: item.source_doc || body.sourceDoc || '',
        });
        target = { id, topic, statement: item.statement, enabled: 1 };
      }
      const fieldKey = this.ruleFieldKey(target);
      const winnerValue = this.recordValue({ ...target, type: 'rule' }, fieldKey);
      await this.disableOtherEnabled(fieldKey, 'rule', target.id as number, winnerValue);
      await wikiStore.setRuleEnabled(target.id as number, 1);
      return { type: 'rule', id: target.id, field: fieldKey };
    }

    let target: any = null;
    if (body?.id) target = slots.find((s) => s.id === Number(body.id));
    if (!target && body?.item) {
      target =
        slots.find(
          (s) =>
            s.slot_key === item.slot_key &&
            norm(s.current_value) === norm(item.current_value) &&
            s.source_doc === (item.source_doc || body.sourceDoc || ''),
        ) ||
        slots.find(
          (s) =>
            s.slot_key === item.slot_key &&
            norm(s.current_value) === norm(item.current_value),
        );
    }
    if (!target) {
      const id = await wikiStore.addSlot({
        slot_key: item.slot_key,
        current_value: item.current_value,
        semantic_desc: item.semantic_desc || item.statement || item.slot_key || '',
        value_type: item.value_type || 'text',
        enabled: 1,
        source_doc: item.source_doc || body.sourceDoc || '',
      });
      target = {
        id,
        slot_key: item.slot_key,
        current_value: item.current_value,
        enabled: 1,
      };
    }
    const fieldKey = this.slotFieldKey(target);
    const winnerValue = this.recordValue({ ...target, type: 'fact' }, fieldKey);
    await this.disableOtherEnabled(fieldKey, 'fact', target.id as number, winnerValue);
    await wikiStore.setSlotEnabled(target.id as number, 1);
    return { type: 'fact', id: target.id, field: fieldKey };
  }

  public async deleteItem(body: any): Promise<any> {
    const type = body?.type === 'fact' ? 'fact' : 'rule';
    if (body?.id) {
      if (type === 'rule') {
        const target = (await wikiStore.listAllRules()).find(
          (r) => r.id === Number(body.id),
        );
        await wikiStore.deleteRule(Number(body.id));
        if (target) {
          const drafts = await wikiStore.listDraftPages();
          for (const page of drafts) {
            const json = JSON.parse(page.compiled_json || '{}');
            const before = json.items || [];
            const after = before.filter(
              (it: any) =>
                !(
                  it.type === 'rule' &&
                  norm(it.statement || '') === norm(target.statement || '') &&
                  (it.source_doc || page.source_doc) === (target.source_doc || '')
                ),
            );
            if (after.length !== before.length) {
              json.items = after;
              // eslint-disable-next-line no-await-in-loop
              await wikiStore.updatePageJson(page.id as number, JSON.stringify(json));
            }
          }
        }
      } else {
        const target = (await wikiStore.listAllSlots()).find(
          (s) => s.id === Number(body.id),
        );
        await wikiStore.deleteSlot(Number(body.id));
        if (target) {
          const drafts = await wikiStore.listDraftPages();
          for (const page of drafts) {
            const json = JSON.parse(page.compiled_json || '{}');
            const before = json.items || [];
            const after = before.filter(
              (it: any) =>
                !(
                  it.type === 'fact' &&
                  it.slot_key === target.slot_key &&
                  norm(it.current_value || '') === norm(target.current_value || '') &&
                  (it.source_doc || page.source_doc) === (target.source_doc || '')
                ),
            );
            if (after.length !== before.length) {
              json.items = after;
              // eslint-disable-next-line no-await-in-loop
              await wikiStore.updatePageJson(page.id as number, JSON.stringify(json));
            }
          }
        }
      }
      return { deleted: true, type, id: Number(body.id) };
    }
    // 草稿里尚未入库的新条目：从 compiled_json 移除
    const item = body?.item || {};
    const targetKey = item.key || stableItemKey(item);
    const drafts = await wikiStore.listDraftPages();
    for (const page of drafts) {
      if (body?.sourceDoc && page.source_doc !== body.sourceDoc) continue;
      const json = JSON.parse(page.compiled_json || '{}');
      const before = json.items || [];
      const after = before.filter((it: any) => {
        const k = it.key || stableItemKey(it);
        if (k === targetKey) return false;
        if (
          type === (it.type === 'fact' ? 'fact' : 'rule') &&
          norm(it.statement || '') === norm(item.statement || '') &&
          norm(it.current_value || '') === norm(item.current_value || '')
        ) {
          return false;
        }
        return true;
      });
      if (after.length !== before.length) {
        json.items = after;
        // eslint-disable-next-line no-await-in-loop
        await wikiStore.updatePageJson(page.id as number, JSON.stringify(json));
      }
    }
    return { deleted: true, type, draft: true };
  }
}

export const wikiCompiler = new WikiCompiler();
export default wikiCompiler;
