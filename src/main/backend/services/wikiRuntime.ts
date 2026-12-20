import {
  CARRIER_NAMES,
  INTENT_SLOT_MAP,
  buildSlotConstraintText,
  directReplyBySlots,
  validateBySlots,
} from './wikiGuard';
import { WikiRule, WikiSlot, wikiStore } from './wikiStore';
import { INTENT_SYSTEM_PROMPT, WIKI_TOPICS } from '../prompts/wikiPrompts';
import { callDeepSeekJson } from './wikiLlm';

export type WikiPrepared = {
  intent: string;
  rules: WikiRule[];
  slots: WikiSlot[];
  docs: { id: number; title: string; content: string; source_name: string }[];
  prompt: string;
  hasHard: boolean;
};

export type WikiPreparedGenerate = (
  kbContext: string,
  feedback: string,
) => Promise<string>;

function keywordIntent(question: string): string {
  const q = question || '';
  if (/退货|退款|换货|退换|七天无理由|7天无理由/.test(q)) {
    return 'return_policy';
  }
  if (/发货地|从哪里发|哪里发|从哪发|哪儿发/.test(q)) return 'ship_address';
  if (/几天到|多久到|多久能到|几天能到|到货|什么时候到|啥时候到/.test(q)) {
    return 'arrival_time';
  }
  if (/多久发|什么时候发|啥时候发|几时发|发货时间|发货时效|多久能发货/.test(q)) {
    return 'ship_time';
  }
  if (/快递|物流|承运|发货公司|顺丰|圆通|中通|申通|韵达|极兔|京东|德邦|邮政|ems/i.test(q)) {
    return 'shipping_carrier';
  }
  return 'general';
}

export class WikiRuntime {
  public async classifyIntent(cfg: any, question: string): Promise<{
    intent: string;
    source: 'model' | 'fallback';
  }> {
    if (!cfg?.key || !cfg?.model) {
      return { intent: keywordIntent(question), source: 'fallback' };
    }
    try {
      const slots = await wikiStore.listSlots();
      const rules = await wikiStore.listRules();
      const topics = new Set<string>(WIKI_TOPICS);
      rules.forEach((r) => topics.add(r.topic));
      slots.forEach((s) => {
        if (s.slot_key && !INTENT_SLOT_MAP[s.slot_key]) {
          // keep slot semantic desc in prompt only
        }
      });
      const slotHints = slots
        .map((s) => `${s.slot_key}: ${s.semantic_desc || s.current_value}`)
        .join('\n');
      const result: any = await callDeepSeekJson(
        cfg,
        INTENT_SYSTEM_PROMPT,
        `可用主题：${[...topics].join(', ')}\n${slotHints ? `槽位提示：\n${slotHints}\n` : ''}买家问题：${question}`,
        { maxTokens: 32, temperature: 0, timeoutMs: 15000 },
      );
      const intent = String(result?.intent || '').trim();
      if (WIKI_TOPICS.includes(intent)) {
        return { intent, source: 'model' };
      }
    } catch {
      // fall through to keyword fallback
    }
    return { intent: keywordIntent(question), source: 'fallback' };
  }

  public async prepare(cfg: any, question: string): Promise<WikiPrepared> {
    const { intent } = await this.classifyIntent(cfg, question);
    const rules = await wikiStore.listRules(intent);
    const slotKeys = INTENT_SLOT_MAP[intent] || [];
    let slots = await wikiStore.getSlotsByKeys(slotKeys);

    // 规则句本身也可能给出承运商（如“所有发货问题都回答用顺丰”），
    // 运行时据此推导一个只读校验槽位，保证硬事实严格一致。
    if (intent === 'shipping_carrier' && !slots.some((s) => s.slot_key === 'carrier')) {
      for (const rule of rules) {
        const carriers = CARRIER_NAMES.filter((name) =>
          (rule.statement || '').includes(name),
        );
        if (carriers.length === 1) {
          slots = [
            ...slots,
            {
              id: undefined,
              slot_key: 'carrier',
              current_value: carriers[0],
              semantic_desc: '由常驻规则推导的当前快递公司',
              value_type: 'express',
              enabled: 1,
              source_doc: rule.source_doc,
              version: rule.version,
            },
          ];
          break;
        }
      }
    }
    const docs = await wikiStore.searchSoftDocs(question, 3);
    const prompt = this.buildPrompt(rules, slots, docs, intent);
    return {
      intent,
      rules,
      slots,
      docs,
      prompt,
      hasHard: rules.length > 0 || slots.length > 0,
    };
  }

  private buildPrompt(
    rules: WikiRule[],
    slots: WikiSlot[],
    docs: { title: string; content: string; source_name: string }[],
    intent: string,
  ): string {
    const parts: string[] = [];
    parts.push(`当前识别意图：${intent}`);
    if (rules.length) {
      parts.push(
        `【最高优先级·常驻规则】\n${rules
          .map((r) => `- ${r.statement}（主题：${r.topic}，版本 v${r.version}）`)
          .join('\n')}`,
      );
    }
    if (slots.length) {
      parts.push(
        `【当前生效事实值·不可违背】\n${buildSlotConstraintText(slots)}\n回答中涉及这些事实时必须严格使用当前值，不得出现其它快递公司、发货地或时效数字。`,
      );
    }
    if (docs.length) {
      parts.push(
        `【补充资料（软知识，仅作参考）】\n${docs
          .map(
            (d) =>
              `- ${d.source_name || d.title}：${d.content.slice(0, 300)}`,
          )
          .join('\n')}`,
      );
    }
    if (!rules.length && !slots.length && !docs.length) {
      parts.push('暂无知识库约束，按常规客服口径简短回答。');
    }
    return parts.join('\n\n');
  }

  public async respond(
    prepared: WikiPrepared,
    generate: WikiPreparedGenerate,
    question = '',
  ): Promise<{
    reply: string;
    intent: string;
    rules: WikiRule[];
    slots: WikiSlot[];
    guardPassed: boolean;
    attempts: number;
    directFallback: boolean;
    context: string;
    guardReason?: string;
  }> {
    let reply = '';
    let guard = { pass: true, reason: '' } as any;
    let attempts = 0;
    let directFallback = false;

    for (let i = 0; i < 2; i += 1) {
      attempts += 1;
      const feedback =
        i === 0
          ? ''
          : `上一次回答未通过校验：${guard.reason}。请严格按当前生效值重答，不要出现其它快递公司、地址或天数。`;
      try {
        // eslint-disable-next-line no-await-in-loop
        reply = (await generate(prepared.prompt, feedback)) || '';
      } catch {
        reply = '';
      }
      if (!reply) {
        guard = { pass: false, reason: '模型未返回内容' };
        continue;
      }
      guard = validateBySlots(reply, prepared.slots);
      if (guard.pass) break;
    }

    let guardPassed = guard.pass;
    if (!guardPassed) {
      reply = directReplyBySlots(prepared.slots, prepared.intent);
      directFallback = true;
      guardPassed = true;
    }

    await wikiStore.logRuntime({
      question,
      intent: prepared.intent,
      ruleIds: prepared.rules.map((r) => `${r.id}v${r.version}`).join(','),
      slotValues: prepared.slots
        .map((s) => `${s.slot_key}=${s.current_value}@v${s.version}`)
        .join(';'),
      reply,
      guardState: directFallback
        ? 'direct_fallback'
        : guardPassed
          ? 'pass'
          : 'failed',
    });

    return {
      reply,
      intent: prepared.intent,
      rules: prepared.rules,
      slots: prepared.slots,
      guardPassed,
      attempts,
      directFallback,
      context: prepared.prompt,
      guardReason: guard.reason,
    };
  }

  public async runTest(
    cfg: any,
    question: string,
    generate: WikiPreparedGenerate,
  ): Promise<any> {
    const prepared = await this.prepare(cfg, question);
    const result = await this.respond(prepared, generate, question);
    return {
      question,
      intent: result.intent,
      constraints: result.context,
      reply: result.reply,
      guardPassed: result.guardPassed,
      guardReason: result.guardReason,
      attempts: result.attempts,
      directFallback: result.directFallback,
      rules: result.rules,
      slots: result.slots,
    };
  }
}

export const wikiRuntime = new WikiRuntime();
export default wikiRuntime;
