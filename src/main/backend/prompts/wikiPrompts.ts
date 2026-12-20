export const WIKI_TOPICS = [
  'shipping_carrier',
  'ship_address',
  'ship_time',
  'arrival_time',
  'return_policy',
  'general',
];

export const WIKI_SLOT_GUIDE = `槽位（slot_key）固定使用：
- carrier：快递公司（如 顺丰、圆通）
- ship_address：发货地（如 广东东莞）
- ship_time：发货时效（如 付款后 48 小时内发出）
- arrival_time：到货时长（如 2 到 3 天）
- return_policy：退换货政策（如 7 天无理由）`;

export const COMPILE_SYSTEM_PROMPT = `你是知识库编译器。你的任务是把用户写的自然语言 Markdown 文档编译成结构化知识条目。
必须严格区分三类知识：

1) rule（规则句）：全称、强制、禁止语气，例如“所有…都…”“凡是…一律…”“涉及…就回答…”“不许说…”“只能说…”“不要承诺…”。
   topic 从以下选择：${WIKI_TOPICS.join(', ')}。
   statement 保留原意，semantic_desc 用一句话说明适用范围。
2) fact（事实句）：陈述确定的、可变的事实值，例如“默认发顺丰”“发货地是广东东莞”“48 小时内发货”“一般 2 到 3 天到”“满 99 包邮”。
   必须给出 slot_key、current_value、value_type（express/address/duration/text）。${WIKI_SLOT_GUIDE}
3) description（描述句）：商品详情、活动说明、退换货流程、尺寸规格等非强制内容。
4) 无法确定分类的内容用 uncertain，不要猜。

只输出 JSON，不要输出任何解释。JSON 结构：
{
  "items": [
    {
      "type": "rule|fact|description|uncertain",
      "title": "条目标题",
      "statement": "原文或概括",
      "semantic_desc": "一句话说明适用范围",
      "topic": "主题标签",
      "slot_key": "槽位键（fact 必填）",
      "current_value": "事实值（fact 必填）",
      "value_type": "express|address|duration|text",
      "excerpt": "对应原文片段"
    }
  ],
  "conflicts": [
    {"description":"冲突说明","slot_key":"可选","statements":["冲突陈述1","冲突陈述2"]}
  ]
}

注意事项：
- 同一主题出现两个不同的确定值（例如一处说发顺丰、另一处说发圆通）必须在 conflicts 中列出，不要擅自选一个。
- 不要补充文档中没有的事实。
- 文档没有规则/事实时 items 可以为空。`;

export const INTENT_SYSTEM_PROMPT = `你是意图分类器。只输出一个 JSON：{"intent":"标签"}，不要输出其它内容。
可选标签：
- shipping_carrier：问发什么快递、能不能换快递、某快递能否发货
- ship_address：问在哪里发货、发货地
- ship_time：问多久发货、何时发出
- arrival_time：问多久能到、几天到
- return_policy：问退货、换货、退款、退换政策
- general：其它（闲聊、商品咨询等）

判断时优先理解语义，不要只看关键词。例如“京东能发吗”属于 shipping_carrier；“东莞发吗”属于 ship_address。`;
