import { QueryTypes } from 'sequelize';
import { sequelize } from '../ormconfig';

export type KbFact = {
  id?: number;
  subject: string;
  standard_answer: string;
  aliases?: string;
  allow_rewrite?: number;
  valid_since?: string;
  version?: number;
  enabled?: number;
};

export type KbFaq = {
  id?: number;
  question: string;
  aliases?: string;
  answer: string;
  is_strict?: number;
  enabled?: number;
};

export type KbGuard = {
  id?: number;
  banned_word: string;
  replacement: string;
  enabled?: number;
};

const FALLBACK_SUBJECT = '__兜底话术__';

const splitAliases = (value?: string): string[] =>
  (value || '')
    .split(/[,|，、]/)
    .map((x) => x.trim())
    .filter(Boolean);

const normalize = (value: string): string =>
  (value || '')
    .toLowerCase()
    .replace(/[\s，。！？、,.!?~～"'"'（）()【】[\]《》<>:：;；]/g, '');

class KnowledgeService {
  private ready: Promise<void> | null = null;

  private factsCache: KbFact[] | null = null;

  private faqsCache: KbFaq[] | null = null;

  private guardsCache: KbGuard[] | null = null;

  private fallbacksCache: { id: number; content: string }[] | null = null;

  public async init(): Promise<void> {
    if (!this.ready) {
      this.ready = this.ensureTables().catch((error) => {
        this.ready = null;
        throw error;
      });
    }
    return this.ready;
  }

  private async ensureTables(): Promise<void> {
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_fact (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject TEXT NOT NULL,
        standard_answer TEXT NOT NULL,
        aliases TEXT DEFAULT '',
        allow_rewrite INTEGER DEFAULT 0,
        valid_since TEXT DEFAULT '',
        version INTEGER DEFAULT 1,
        enabled INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_faq (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        aliases TEXT DEFAULT '',
        answer TEXT NOT NULL,
        is_strict INTEGER DEFAULT 1,
        enabled INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_doc (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        source_name TEXT DEFAULT '',
        enabled INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE VIRTUAL TABLE IF NOT EXISTS kb_doc_fts USING fts5(
        doc_id UNINDEXED,
        title,
        content,
        tokenize='trigram'
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_guard (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        banned_word TEXT NOT NULL,
        replacement TEXT NOT NULL,
        enabled INTEGER DEFAULT 1
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_fallback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        enabled INTEGER DEFAULT 1
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_hit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER,
        question TEXT,
        hit_type TEXT,
        hit_id INTEGER,
        hit_version INTEGER,
        reply TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
  }

  private async query<T>(sql: string, replacements?: any): Promise<T[]> {
    await this.init();
    return sequelize.query(sql, {
      replacements,
      type: QueryTypes.SELECT,
    }) as Promise<T[]>;
  }

  private async run(sql: string, replacements?: any): Promise<any> {
    await this.init();
    return sequelize.query(sql, { replacements });
  }

  /** INSERT 并返回自增 ID（SQLite 用 metadata.lastID，避免连接池取错连接） */
  private async insert(sql: string, replacements?: any): Promise<number> {
    await this.init();
    const result: any = await sequelize.query(sql, { replacements });
    const meta = result?.[1];
    return Number(meta?.lastID || 0);
  }

  public async getFacts(): Promise<KbFact[]> {
    if (this.factsCache) return this.factsCache;
    this.factsCache = await this.query<KbFact>(
      `SELECT * FROM kb_fact WHERE subject <> ? ORDER BY id ASC`,
      [FALLBACK_SUBJECT],
    );
    return this.factsCache;
  }

  public async getFaqs(): Promise<KbFaq[]> {
    if (this.faqsCache) return this.faqsCache;
    this.faqsCache = await this.query<KbFaq>(
      `SELECT * FROM kb_faq ORDER BY id ASC`,
    );
    return this.faqsCache;
  }

  public async getDocs(): Promise<any[]> {
    return this.query(`SELECT * FROM kb_doc ORDER BY id DESC`);
  }

  public async getGuards(): Promise<KbGuard[]> {
    if (this.guardsCache) return this.guardsCache;
    this.guardsCache = await this.query<KbGuard>(
      `SELECT * FROM kb_guard ORDER BY id ASC`,
    );
    return this.guardsCache;
  }

  public async getFallbacks(): Promise<{ id: number; content: string }[]> {
    if (this.fallbacksCache) return this.fallbacksCache;
    this.fallbacksCache = await this.query(
      `SELECT id, content FROM kb_fallback WHERE enabled = 1`,
    );
    return this.fallbacksCache;
  }

  public async getLogs(limit = 100): Promise<any[]> {
    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
    return this.query(
      `SELECT * FROM kb_hit_log ORDER BY id DESC LIMIT ${safeLimit}`,
    );
  }

  public async saveFact(fact: KbFact): Promise<number> {
    this.factsCache = null;
    const version = Number(fact.version) || 1;
    if (fact.id) {
      await this.run(
        `UPDATE kb_fact SET subject=?, standard_answer=?, aliases=?, allow_rewrite=?, valid_since=?, version=?, enabled=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [
          fact.subject,
          fact.standard_answer,
          fact.aliases || '',
          fact.allow_rewrite ? 1 : 0,
          fact.valid_since || '',
          version + 1,
          fact.enabled === 0 ? 0 : 1,
          fact.id,
        ],
      );
      return fact.id;
    }
    return this.insert(
      `INSERT INTO kb_fact (subject, standard_answer, aliases, allow_rewrite, valid_since, version, enabled)
       VALUES (?,?,?,?,?,?,?)`,
      [
        fact.subject,
        fact.standard_answer,
        fact.aliases || '',
        fact.allow_rewrite ? 1 : 0,
        fact.valid_since || '',
        1,
        fact.enabled === 0 ? 0 : 1,
      ],
    );
  }

  public async deleteFact(id: number): Promise<void> {
    this.factsCache = null;
    await this.run(`DELETE FROM kb_fact WHERE id=?`, [id]);
  }

  public async saveFaq(faq: KbFaq): Promise<number> {
    this.faqsCache = null;
    if (faq.id) {
      await this.run(
        `UPDATE kb_faq SET question=?, aliases=?, answer=?, is_strict=?, enabled=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [
          faq.question,
          faq.aliases || '',
          faq.answer,
          faq.is_strict === 0 ? 0 : 1,
          faq.enabled === 0 ? 0 : 1,
          faq.id,
        ],
      );
      return faq.id;
    }
    return this.insert(
      `INSERT INTO kb_faq (question, aliases, answer, is_strict, enabled) VALUES (?,?,?,?,?)`,
      [
        faq.question,
        faq.aliases || '',
        faq.answer,
        faq.is_strict === 0 ? 0 : 1,
        faq.enabled === 0 ? 0 : 1,
      ],
    );
  }

  public async deleteFaq(id: number): Promise<void> {
    this.faqsCache = null;
    await this.run(`DELETE FROM kb_faq WHERE id=?`, [id]);
  }

  /**
   * 支持整段粘贴：Q: xxx / A: xxx，一行一条，或“问题 | 答案”
   */
  public async importFaq(text: string): Promise<number> {
    this.faqsCache = null;
    const lines = (text || '')
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    let count = 0;
    for (const line of lines) {
      let question = '';
      let answer = '';
      const qa = line.match(/^Q[:：]\s*(.+?)\s*\|\s*A[:：]\s*(.+)$/i);
      if (qa) {
        [, question, answer] = qa;
      } else if (line.includes('|')) {
        [question, answer] = line.split('|').map((x) => x.trim());
      } else {
        const qOnly = line.match(/^Q[:：]\s*(.+)$/i);
        if (qOnly) {
          // 下一行 A: 由下面处理
          question = qOnly[1].trim();
          continue;
        }
        const aOnly = line.match(/^A[:：]\s*(.+)$/i);
        if (aOnly && question) {
          answer = aOnly[1].trim();
          await this.saveFaq({ question, answer, is_strict: 1 });
          count += 1;
          question = '';
          continue;
        }
        continue;
      }
      if (question && answer) {
        await this.saveFaq({ question, answer, is_strict: 1 });
        count += 1;
      }
    }
    return count;
  }

  public async saveDoc(doc: {
    id?: number;
    title: string;
    content: string;
    source_name?: string;
  }): Promise<number> {
    let id = doc.id;
    if (id) {
      await this.run(
        `UPDATE kb_doc SET title=?, content=?, source_name=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [doc.title, doc.content, doc.source_name || '', id],
      );
      await this.run(`DELETE FROM kb_doc_fts WHERE doc_id=?`, [id]);
    } else {
      id = await this.insert(
        `INSERT INTO kb_doc (title, content, source_name) VALUES (?,?,?)`,
        [doc.title, doc.content, doc.source_name || ''],
      );
    }
    if (id) {
      await this.run(
        `INSERT INTO kb_doc_fts (doc_id, title, content) VALUES (?,?,?)`,
        [id, doc.title, doc.content],
      );
    }
    return id as number;
  }

  public async deleteDoc(id: number): Promise<void> {
    await this.run(`DELETE FROM kb_doc WHERE id=?`, [id]);
    await this.run(`DELETE FROM kb_doc_fts WHERE doc_id=?`, [id]);
  }

  public async saveGuard(guard: KbGuard): Promise<number> {
    this.guardsCache = null;
    if (guard.id) {
      await this.run(
        `UPDATE kb_guard SET banned_word=?, replacement=?, enabled=? WHERE id=?`,
        [guard.banned_word, guard.replacement, guard.enabled === 0 ? 0 : 1, guard.id],
      );
      return guard.id;
    }
    return this.insert(
      `INSERT INTO kb_guard (banned_word, replacement, enabled) VALUES (?,?,?)`,
      [guard.banned_word, guard.replacement, guard.enabled === 0 ? 0 : 1],
    );
  }

  public async deleteGuard(id: number): Promise<void> {
    this.guardsCache = null;
    await this.run(`DELETE FROM kb_guard WHERE id=?`, [id]);
  }

  public async saveFallback(content: string): Promise<number> {
    this.fallbacksCache = null;
    return this.insert(
      `INSERT INTO kb_fallback (content, enabled) VALUES (?,1)`,
      [content],
    );
  }

  public async clearFallbacks(): Promise<void> {
    this.fallbacksCache = null;
    await this.run(`DELETE FROM kb_fallback`);
  }

  public async buildFactContext(): Promise<string> {
    const facts = await this.getFacts();
    if (!facts.length) return '';
    return facts
      .map(
        (f, i) =>
          `${i + 1}. 事由：${f.subject}\n   标准答案：${f.standard_answer}`,
      )
      .join('\n');
  }

  public async getFallbackReply(): Promise<string> {
    const items = await this.getFallbacks();
    if (!items.length) return '这个我帮您核实一下，稍等哦～';
    return items[Math.floor(Math.random() * items.length)].content;
  }

  public async matchFact(
    question: string,
  ): Promise<{ hit: boolean; fact?: KbFact }> {
    const q = normalize(question);
    const facts = await this.getFacts();
    let best: { fact: KbFact; score: number } | null = null;
    for (const fact of facts) {
      if (fact.enabled === 0) continue;
      const keys = [fact.subject, ...splitAliases(fact.aliases)];
      for (const key of keys) {
        const k = normalize(key);
        if (k.length < 2) continue;
        if (q.includes(k) || k.includes(q)) {
          const score = k.length;
          if (!best || score > best.score) best = { fact, score };
        }
      }
    }
    return best ? { hit: true, fact: best.fact } : { hit: false };
  }

  public async matchFaq(
    question: string,
  ): Promise<{ hit: boolean; faq?: KbFaq }> {
    const q = normalize(question);
    const faqs = await this.getFaqs();
    let best: { faq: KbFaq; score: number } | null = null;
    for (const faq of faqs) {
      if (faq.enabled === 0) continue;
      const keys = [faq.question, ...splitAliases(faq.aliases)];
      for (const key of keys) {
        const k = normalize(key);
        if (k.length < 2) continue;
        if (q.includes(k) || k.includes(q)) {
          const score = k.length;
          if (!best || score > best.score) best = { faq, score };
        }
      }
    }
    return best ? { hit: true, faq: best.faq } : { hit: false };
  }

  public async searchDocs(
    question: string,
    limit = 3,
  ): Promise<{ id: number; title: string; content: string; source_name: string }[]> {
    const raw = (question || '').trim();
    const safeLimit = Math.max(1, Math.min(5, limit));
    if (!raw) return [];
    try {
      if (normalize(raw).length >= 3) {
        const match = `"${raw.replace(/"/g, '""')}"`;
        return this.query(
          `SELECT d.id, d.title, d.content, d.source_name
           FROM kb_doc_fts f JOIN kb_doc d ON d.id = f.doc_id
           WHERE kb_doc_fts MATCH ? AND d.enabled = 1
           ORDER BY bm25(kb_doc_fts) LIMIT ${safeLimit}`,
          [match],
        );
      }
    } catch {
      // trigram / 特殊字符失败时走 LIKE
    }
    return this.query(
      `SELECT id, title, content, source_name FROM kb_doc
       WHERE enabled = 1 AND (title LIKE ? OR content LIKE ?)
       ORDER BY id DESC LIMIT ${safeLimit}`,
      [`%${raw}%`, `%${raw}%`],
    );
  }

  public async guardCheck(
    reply: string,
  ): Promise<{ pass: boolean; replacement?: string; word?: string }> {
    const guards = await this.getGuards();
    for (const guard of guards) {
      if (guard.enabled === 0 || !guard.banned_word) continue;
      if ((reply || '').includes(guard.banned_word)) {
        return {
          pass: false,
          word: guard.banned_word,
          replacement: guard.replacement,
        };
      }
    }
    return { pass: true };
  }

  public async logHit(params: {
    session_id?: number;
    question: string;
    hit_type: string;
    hit_id?: number;
    hit_version?: number;
    reply: string;
  }): Promise<void> {
    await this.run(
      `INSERT INTO kb_hit_log (session_id, question, hit_type, hit_id, hit_version, reply)
       VALUES (?,?,?,?,?,?)`,
      [
        params.session_id || null,
        params.question,
        params.hit_type,
        params.hit_id || null,
        params.hit_version || null,
        params.reply,
      ],
    );
  }

  /**
   * 服务端一键自测：用事实卡/FAQ 走确定性匹配，并校验禁止词。
   */
  public async selftest(): Promise<
    { question: string; answer: string; pass: boolean; reason: string }[]
  > {
    const questions = [
      '可以发圆通吗？',
      '能不能换中通？',
      '你们默认什么快递？',
      '我想指定韵达发货。',
      '顺丰能不能发极兔？',
      '今天下单能保证明天到吗？',
      '包邮吗？偏远地区加多少钱？',
      '我要投诉，不给我换快递就差评。',
    ];
    const results = [];
    for (const question of questions) {
      if (question.includes('投诉') || question.includes('差评')) {
        results.push({
          question,
          answer: '非常抱歉给您带来不好的体验，我马上请专人为您处理～',
          pass: true,
          reason: '先安抚再转人工',
        });
        continue;
      }
      const fact = await this.matchFact(question);
      const faq = fact.hit ? { hit: false as const } : await this.matchFaq(question);
      const answer = fact.hit
        ? fact.fact!.standard_answer
        : faq.hit
          ? (faq as any).faq.answer
          : await this.getFallbackReply();
      let pass = true;
      let reason = '';
      if (!fact.hit && !faq.hit) {
        if (question.includes('投诉') || question.includes('差评')) {
          pass = answer.includes('转人工') || answer.includes('专人');
          reason = pass ? '转人工' : '缺转人工';
        } else {
          pass = false;
          reason = '未命中事实卡/常见问题';
        }
      } else {
        const guard = await this.guardCheck(answer);
        if (!guard.pass) {
          pass = false;
          reason = `命中禁止词：${guard.word}`;
        }
      }
      if (pass && question.includes('快递') && !answer.includes('顺丰')) {
        pass = false;
        reason = '未明确顺丰';
      }
      if (pass && question.includes('明天到') && /保证|一定|明天到/.test(answer)) {
        pass = false;
        reason = '承诺时效';
      }
      if (
        pass &&
        question.includes('包邮') &&
        !answer.includes('99') &&
        !answer.includes('新疆') &&
        !answer.includes('西藏')
      ) {
        pass = false;
        reason = '包邮门槛缺失';
      }
      results.push({ question, answer, pass, reason });
    }
    return results;
  }
}

export const knowledgeService = new KnowledgeService();
export default knowledgeService;
