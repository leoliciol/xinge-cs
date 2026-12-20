import { QueryTypes } from 'sequelize';
import { sequelize } from '../ormconfig';

export type WikiRule = {
  id?: number;
  topic: string;
  statement: string;
  semantic_desc?: string;
  enabled?: number;
  source_doc?: string;
  version?: number;
};

export type WikiSlot = {
  id?: number;
  slot_key: string;
  current_value: string;
  semantic_desc?: string;
  value_type?: string;
  enabled?: number;
  source_doc?: string;
};

export type WikiPage = {
  id?: number;
  title?: string;
  source_doc?: string;
  raw_text?: string;
  compiled_json?: string;
  links?: string;
  status?: string;
  version?: number;
};

class WikiStore {
  private ready: Promise<void> | null = null;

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
      `CREATE TABLE IF NOT EXISTS kb_rule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        topic TEXT NOT NULL,
        statement TEXT NOT NULL,
        semantic_desc TEXT DEFAULT '',
        enabled INTEGER DEFAULT 1,
        source_doc TEXT DEFAULT '',
        version INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_slot (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_key TEXT NOT NULL,
        current_value TEXT DEFAULT '',
        semantic_desc TEXT DEFAULT '',
        value_type TEXT DEFAULT 'text',
        enabled INTEGER DEFAULT 1,
        source_doc TEXT DEFAULT '',
        version INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_wiki_page (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT DEFAULT '',
        source_doc TEXT DEFAULT '',
        raw_text TEXT DEFAULT '',
        compiled_json TEXT DEFAULT '',
        links TEXT DEFAULT '',
        status TEXT DEFAULT 'draft',
        version INTEGER DEFAULT 1,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    );
    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_wiki_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT,
        intent TEXT,
        rule_ids TEXT,
        slot_values TEXT,
        reply TEXT,
        guard_state TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        conflict_group INTEGER,
        discarded TEXT,
        adopted TEXT
      )`,
    );

    // 兼容旧库：kb_slot.slot_key 旧结构带 UNIQUE，无法保留同字段多个历史值。
    // 迁移为无唯一约束结构并保留所有旧行数据。
    const slotSchemaRows: any[] = (await sequelize.query(
      `SELECT sql FROM sqlite_master WHERE type='table' AND name='kb_slot'`,
      { type: QueryTypes.SELECT },
    )) as any[];
    if (slotSchemaRows[0]?.sql && /unique/i.test(slotSchemaRows[0].sql)) {
      await sequelize.query(
        `CREATE TABLE IF NOT EXISTS kb_slot_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          slot_key TEXT NOT NULL,
          current_value TEXT DEFAULT '',
          semantic_desc TEXT DEFAULT '',
          value_type TEXT DEFAULT 'text',
          enabled INTEGER DEFAULT 1,
          source_doc TEXT DEFAULT '',
          version INTEGER DEFAULT 1,
          updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )`,
      );
      await sequelize.query(`DELETE FROM kb_slot_migrated`);
      await sequelize.query(
        `INSERT INTO kb_slot_migrated (id, slot_key, current_value, semantic_desc, value_type, enabled, source_doc, version, updated_at)
         SELECT id, slot_key, current_value, semantic_desc, value_type, enabled, source_doc, version, updated_at FROM kb_slot`,
      );
      await sequelize.query(`DROP TABLE kb_slot`);
      await sequelize.query(
        `ALTER TABLE kb_slot_migrated RENAME TO kb_slot`,
      );
    }

    await sequelize.query(
      `CREATE TABLE IF NOT EXISTS kb_discarded_value (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_key TEXT NOT NULL,
        value TEXT NOT NULL,
        discarded_at TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(slot_key, value)
      )`,
    );

    // 兼容已有数据库：缺列时以可空列 ALTER 补上
    const columns: any[] = (await sequelize.query(
      'PRAGMA table_info(kb_wiki_log)',
      { type: QueryTypes.SELECT },
    )) as any[];
    const existing = new Set(columns.map((c) => c.name));
    for (const [name, type] of [
      ['conflict_group', 'INTEGER'],
      ['discarded', 'TEXT'],
      ['adopted', 'TEXT'],
    ]) {
      if (!existing.has(name)) {
        // eslint-disable-next-line no-await-in-loop
        await sequelize.query(
          `ALTER TABLE kb_wiki_log ADD COLUMN ${name} ${type}`,
        );
      }
    }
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

  private async insert(sql: string, replacements?: any): Promise<number> {
    await this.init();
    const result: any = await sequelize.query(sql, { replacements });
    return Number(result?.[1]?.lastID || 0);
  }

  public async listRules(topic?: string): Promise<WikiRule[]> {
    if (topic) {
      return this.query<WikiRule>(
        `SELECT * FROM kb_rule WHERE enabled = 1 AND (topic = ? OR topic = 'global') ORDER BY id ASC`,
        [topic],
      );
    }
    return this.query<WikiRule>(`SELECT * FROM kb_rule WHERE enabled = 1 ORDER BY id ASC`);
  }

  public async listSlots(): Promise<WikiSlot[]> {
    return this.query<WikiSlot>(
      `SELECT * FROM kb_slot WHERE enabled = 1 ORDER BY id ASC`,
    );
  }

  public async listAllRules(): Promise<WikiRule[]> {
    return this.query<WikiRule>(`SELECT * FROM kb_rule ORDER BY id ASC`);
  }

  public async listAllSlots(): Promise<WikiSlot[]> {
    return this.query<WikiSlot>(`SELECT * FROM kb_slot ORDER BY id ASC`);
  }

  public async setRuleEnabled(id: number, enabled: number): Promise<void> {
    await this.run(
      `UPDATE kb_rule SET enabled=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [enabled ? 1 : 0, id],
    );
  }

  public async setSlotEnabled(id: number, enabled: number): Promise<void> {
    await this.run(
      `UPDATE kb_slot SET enabled=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [enabled ? 1 : 0, id],
    );
  }

  public async addRule(rule: WikiRule): Promise<number> {
    return this.insert(
      `INSERT INTO kb_rule (topic, statement, semantic_desc, enabled, source_doc, version) VALUES (?,?,?,?,?,1)`,
      [
        rule.topic,
        rule.statement,
        rule.semantic_desc || '',
        rule.enabled === 0 ? 0 : 1,
        rule.source_doc || '',
      ],
    );
  }

  public async addSlot(slot: WikiSlot): Promise<number> {
    return this.insert(
      `INSERT INTO kb_slot (slot_key, current_value, semantic_desc, value_type, enabled, source_doc, version) VALUES (?,?,?,?,?,?,1)`,
      [
        slot.slot_key,
        slot.current_value,
        slot.semantic_desc || '',
        slot.value_type || 'text',
        slot.enabled === 0 ? 0 : 1,
        slot.source_doc || '',
      ],
    );
  }

  public async getSlotsByKeys(keys: string[]): Promise<WikiSlot[]> {
    if (!keys.length) return [];
    const marks = keys.map(() => '?').join(',');
    return this.query<WikiSlot>(
      `SELECT * FROM kb_slot WHERE enabled = 1 AND slot_key IN (${marks}) ORDER BY id ASC`,
      keys,
    );
  }

  public async upsertRule(rule: WikiRule): Promise<number> {
    if (rule.id) {
      await this.run(
        `UPDATE kb_rule SET topic=?, statement=?, semantic_desc=?, enabled=?, source_doc=?, version=version+1, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [
          rule.topic,
          rule.statement,
          rule.semantic_desc || '',
          rule.enabled === 0 ? 0 : 1,
          rule.source_doc || '',
          rule.id,
        ],
      );
      return rule.id;
    }
    return this.insert(
      `INSERT INTO kb_rule (topic, statement, semantic_desc, enabled, source_doc, version) VALUES (?,?,?,?,?,1)`,
      [
        rule.topic,
        rule.statement,
        rule.semantic_desc || '',
        rule.enabled === 0 ? 0 : 1,
        rule.source_doc || '',
      ],
    );
  }

  public async deleteRule(id: number): Promise<void> {
    await this.run(`DELETE FROM kb_rule WHERE id=?`, [id]);
  }

  public async upsertSlot(slot: WikiSlot): Promise<number> {
    const existing = await this.query<WikiSlot>(
      `SELECT * FROM kb_slot WHERE slot_key=? LIMIT 1`,
      [slot.slot_key],
    );
    if (existing.length) {
      await this.run(
        `UPDATE kb_slot SET current_value=?, semantic_desc=?, value_type=?, enabled=?, source_doc=?, version=version+1, updated_at=CURRENT_TIMESTAMP WHERE slot_key=?`,
        [
          slot.current_value,
          slot.semantic_desc || '',
          slot.value_type || 'text',
          slot.enabled === 0 ? 0 : 1,
          slot.source_doc || '',
          slot.slot_key,
        ],
      );
      return existing[0].id as number;
    }
    return this.insert(
      `INSERT INTO kb_slot (slot_key, current_value, semantic_desc, value_type, enabled, source_doc, version) VALUES (?,?,?,?,?,?,1)`,
      [
        slot.slot_key,
        slot.current_value,
        slot.semantic_desc || '',
        slot.value_type || 'text',
        slot.enabled === 0 ? 0 : 1,
        slot.source_doc || '',
      ],
    );
  }

  public async deleteSlot(id: number): Promise<void> {
    await this.run(`DELETE FROM kb_slot WHERE id=?`, [id]);
  }

  public async saveDraftPage(page: WikiPage): Promise<number> {
    return this.insert(
      `INSERT INTO kb_wiki_page (title, source_doc, raw_text, compiled_json, links, status, version) VALUES (?,?,?,?,?,?,?)`,
      [
        page.title || '',
        page.source_doc || '',
        page.raw_text || '',
        page.compiled_json || '',
        page.links || '',
        page.status || 'draft',
        page.version || 1,
      ],
    );
  }

  public async listDraftPages(): Promise<WikiPage[]> {
    return this.query<WikiPage>(
      `SELECT * FROM kb_wiki_page WHERE status = 'draft' ORDER BY id DESC`,
    );
  }

  public async deleteDraftPagesBySource(sourceDoc: string): Promise<void> {
    await this.run(
      `DELETE FROM kb_wiki_page WHERE status='draft' AND source_doc=?`,
      [sourceDoc],
    );
  }

  public async updatePageJson(id: number, compiledJson: string): Promise<void> {
    await this.run(
      `UPDATE kb_wiki_page SET compiled_json=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [compiledJson, id],
    );
  }

  public async markPagePublished(id: number): Promise<void> {
    await this.run(
      `UPDATE kb_wiki_page SET status='published', version=version+1, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [id],
    );
  }

  public async listPublishedDocs(): Promise<any[]> {
    return this.query(`SELECT * FROM kb_doc WHERE enabled = 1 ORDER BY id DESC`);
  }

  public async deleteDocsBySource(source: string): Promise<void> {
    const rows = await this.query<{ id: number }>(
      `SELECT id FROM kb_doc WHERE source_name=?`,
      [source],
    );
    for (const row of rows) {
      // eslint-disable-next-line no-await-in-loop
      await this.run(`DELETE FROM kb_doc_fts WHERE doc_id=?`, [row.id]);
      // eslint-disable-next-line no-await-in-loop
      await this.run(`DELETE FROM kb_doc WHERE id=?`, [row.id]);
    }
  }

  public async insertSoftDoc(
    source: string,
    title: string,
    content: string,
  ): Promise<number> {
    const id = await this.insert(
      `INSERT INTO kb_doc (title, content, source_name) VALUES (?,?,?)`,
      [title, content, source],
    );
    if (id) {
      await this.run(
        `INSERT INTO kb_doc_fts (doc_id, title, content) VALUES (?,?,?)`,
        [id, title, content],
      );
    }
    return id;
  }

  public async searchSoftDocs(
    question: string,
    limit = 3,
  ): Promise<{ id: number; title: string; content: string; source_name: string }[]> {
    const raw = (question || '').trim();
    const safe = Math.max(1, Math.min(5, limit));
    if (!raw) return [];
    try {
      if (raw.length >= 3) {
        const match = `"${raw.replace(/"/g, '""')}"`;
        return this.query(
          `SELECT d.id, d.title, d.content, d.source_name
           FROM kb_doc_fts f JOIN kb_doc d ON d.id = f.doc_id
           WHERE kb_doc_fts MATCH ? AND d.enabled = 1
           ORDER BY bm25(kb_doc_fts) LIMIT ${safe}`,
          [match],
        );
      }
    } catch {
      // fall back to LIKE
    }
    return this.query(
      `SELECT id, title, content, source_name FROM kb_doc
       WHERE enabled = 1 AND (title LIKE ? OR content LIKE ?)
       ORDER BY id DESC LIMIT ${safe}`,
      [`%${raw}%`, `%${raw}%`],
    );
  }

  public async logRuntime(entry: {
    question: string;
    intent: string;
    ruleIds?: string;
    slotValues?: string;
    reply?: string;
    guardState?: string;
    conflict_group?: number;
    discarded?: string;
    adopted?: string;
  }): Promise<void> {
    await this.run(
      `INSERT INTO kb_wiki_log (question, intent, rule_ids, slot_values, reply, guard_state, conflict_group, discarded, adopted) VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        entry.question,
        entry.intent,
        entry.ruleIds || '',
        entry.slotValues || '',
        entry.reply || '',
        entry.guardState || '',
        entry.conflict_group ?? null,
        entry.discarded ?? null,
        entry.adopted ?? null,
      ],
    );
  }

  public async getRuntimeLogs(limit = 50): Promise<any[]> {
    const safe = Math.max(1, Math.min(200, Number(limit) || 50));
    return this.query(
      `SELECT * FROM kb_wiki_log ORDER BY id DESC LIMIT ${safe}`,
    );
  }

  public async addDiscardedValue(slotKey: string, value: string): Promise<void> {
    const cleanSlot = String(slotKey || '').trim();
    const cleanValue = String(value || '').trim();
    if (!cleanSlot || !cleanValue) return;
    await this.run(
      `INSERT OR IGNORE INTO kb_discarded_value (slot_key, value) VALUES (?, ?)`,
      [cleanSlot, cleanValue],
    );
  }

  public async listDiscardedValues(): Promise<
    { id?: number; slot_key: string; value: string; discarded_at?: string }[]
  > {
    return this.query(
      `SELECT id, slot_key, value, discarded_at FROM kb_discarded_value ORDER BY id ASC`,
    );
  }

  public async isValueDiscarded(
    slotKey: string,
    value: string,
  ): Promise<boolean> {
    const rows = await this.query(
      `SELECT 1 AS found FROM kb_discarded_value WHERE slot_key=? AND value=? LIMIT 1`,
      [String(slotKey || '').trim(), String(value || '').trim()],
    );
    return rows.length > 0;
  }
}

export const wikiStore = new WikiStore();
export default wikiStore;
