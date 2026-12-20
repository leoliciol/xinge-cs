import { WikiSlot } from './wikiStore';

export const CARRIER_NAMES = [
  '顺丰',
  '圆通',
  '中通',
  '申通',
  '韵达',
  '极兔',
  '京东',
  '德邦',
  '邮政',
  'EMS',
  '天天',
  '菜鸟',
  '跨越',
  '优速',
  '宅急送',
];

export const PLACE_NAMES = [
  '广东',
  '广州',
  '深圳',
  '东莞',
  '佛山',
  '浙江',
  '杭州',
  '义乌',
  '江苏',
  '苏州',
  '南京',
  '上海',
  '北京',
  '天津',
  '重庆',
  '福建',
  '厦门',
  '泉州',
  '山东',
  '青岛',
  '济南',
  '河南',
  '郑州',
  '河北',
  '石家庄',
  '湖北',
  '武汉',
  '湖南',
  '长沙',
  '四川',
  '成都',
  '陕西',
  '西安',
  '安徽',
  '合肥',
  '江西',
  '南昌',
  '广西',
  '南宁',
  '云南',
  '昆明',
  '贵州',
  '贵阳',
  '山西',
  '太原',
  '辽宁',
  '沈阳',
  '吉林',
  '长春',
  '黑龙江',
  '哈尔滨',
  '内蒙古',
  '呼和浩特',
  '新疆',
  '乌鲁木齐',
  '西藏',
  '拉萨',
  '甘肃',
  '兰州',
  '青海',
  '西宁',
  '宁夏',
  '银川',
  '海南',
  '海口',
  '台湾',
  '香港',
  '澳门',
];

export const INTENT_SLOT_MAP: Record<string, string[]> = {
  shipping_carrier: ['carrier'],
  ship_address: ['ship_address'],
  ship_time: ['ship_time'],
  arrival_time: ['arrival_time'],
  return_policy: ['return_policy'],
  general: [],
};

const CN_DIGITS: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

function chineseToNumber(text: string): number | null {
  if (!text) return null;
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  if (text === '十') return 10;
  const tenIndex = text.indexOf('十');
  if (tenIndex >= 0) {
    const left = text.slice(0, tenIndex);
    const right = text.slice(tenIndex + 1);
    const tens = left ? CN_DIGITS[left] : 1;
    const ones = right ? CN_DIGITS[right] : 0;
    if (tens === undefined || ones === undefined) return null;
    return tens * 10 + ones;
  }
  if (text.length === 1 && CN_DIGITS[text] !== undefined) {
    return CN_DIGITS[text];
  }
  return null;
}

function extractNumbers(text: string): number[] {
  const nums = new Set<number>();
  const re = /(\d+(?:\.\d+)?|[零一二两三四五六七八九十]+)\s*(小时|天|日|个工作日)/g;
  let m = re.exec(text || '');
  while (m) {
    const n = chineseToNumber(m[1]);
    if (n !== null) nums.add(n);
    m = re.exec(text || '');
  }
  return [...nums];
}

export type GuardResult = {
  pass: boolean;
  reason?: string;
  slot_key?: string;
  expected?: string;
};

export function validateBySlots(
  reply: string,
  slots: WikiSlot[],
): GuardResult {
  const text = reply || '';
  for (const slot of slots) {
    if (!slot.current_value) continue;
    const value = slot.current_value;
    if (slot.value_type === 'express') {
      const allowed = CARRIER_NAMES.filter((name) => value.includes(name));
      const mentioned = CARRIER_NAMES.filter((name) => text.includes(name));
      const illegal = mentioned.filter((name) => !allowed.includes(name));
      if (illegal.length) {
        return {
          pass: false,
          reason: `出现非当前快递公司: ${illegal.join('、')}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
      if (!mentioned.length) {
        return {
          pass: false,
          reason: `未明确当前快递公司: ${value}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
    } else if (slot.value_type === 'address') {
      const allowedPlaces = PLACE_NAMES.filter((p) => value.includes(p));
      const mentioned = PLACE_NAMES.filter((p) => text.includes(p));
      const illegal = mentioned.filter(
        (p) => !value.includes(p) && !allowedPlaces.includes(p),
      );
      if (illegal.length) {
        return {
          pass: false,
          reason: `出现矛盾发货地: ${illegal.join('、')}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
      if (!allowedPlaces.some((p) => text.includes(p))) {
        return {
          pass: false,
          reason: `未明确当前发货地: ${value}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
    } else if (slot.value_type === 'duration') {
      const allowedNums = extractNumbers(value);
      const mentioned = extractNumbers(text);
      if (!allowedNums.length) continue;
      if (!mentioned.length) {
        return {
          pass: false,
          reason: `未说明当前时效值: ${value}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
      const illegal = mentioned.filter((n) => !allowedNums.includes(n));
      if (illegal.length) {
        return {
          pass: false,
          reason: `出现矛盾时效数字: ${illegal.join('、')}`,
          slot_key: slot.slot_key,
          expected: value,
        };
      }
    }
  }
  return { pass: true };
}

export function directReplyBySlots(
  slots: WikiSlot[],
  intent: string,
): string {
  const byKey = new Map(slots.map((s) => [s.slot_key, s.current_value]));
  if (intent === 'shipping_carrier' && byKey.get('carrier')) {
    return `亲，本店统一发${byKey.get('carrier')}哦～`;
  }
  if (intent === 'ship_address' && byKey.get('ship_address')) {
    return `亲，我们是从${byKey.get('ship_address')}发货的哦～`;
  }
  if (intent === 'ship_time' && byKey.get('ship_time')) {
    return `亲，${byKey.get('ship_time')}，请放心～`;
  }
  if (intent === 'arrival_time' && byKey.get('arrival_time')) {
    return `亲，一般${byKey.get('arrival_time')}左右到哦～`;
  }
  if (intent === 'return_policy' && byKey.get('return_policy')) {
    return `亲，${byKey.get('return_policy')}～`;
  }
  const first = slots[0];
  if (first) return `亲，${first.current_value}～`;
  return '亲，这个我帮您核实一下哦～';
}

export function buildSlotConstraintText(slots: WikiSlot[]): string {
  return slots
    .map(
      (s) =>
        `- ${s.semantic_desc || s.slot_key}：当前值「${s.current_value}」（校验类型：${s.value_type || 'text'}）`,
    )
    .join('\n');
}
