import fs from 'fs';
import os from 'os';
import path from 'path';

export const WIKI_ROOT =
  process.env.COCS_WIKI_DIR ||
  path.join(os.homedir(), 'Documents', 'chatgpt-on-cs', 'wiki');

export type WikiTreeNode = {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: WikiTreeNode[];
};

function safeJoin(relPath: string): string {
  const normalized = (relPath || '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..')
    .join(path.sep);
  const full = path.resolve(WIKI_ROOT, normalized);
  const rootWithSep = path.resolve(WIKI_ROOT) + path.sep;
  if (full !== path.resolve(WIKI_ROOT) && !full.startsWith(rootWithSep)) {
    throw new Error('非法路径');
  }
  return full;
}

export class WikiService {
  public ensureRoot(): void {
    fs.mkdirSync(WIKI_ROOT, { recursive: true });
  }

  public getRoot(): string {
    this.ensureRoot();
    return WIKI_ROOT;
  }

  private scan(dir: string, prefix = ''): WikiTreeNode[] {
    if (!fs.existsSync(dir)) return [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const nodes: WikiTreeNode[] = [];
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        nodes.push({
          name: entry.name,
          path: rel,
          type: 'folder',
          children: this.scan(path.join(dir, entry.name), rel),
        });
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        nodes.push({
          name: entry.name.replace(/\.md$/i, ''),
          path: rel,
          type: 'file',
        });
      }
    }
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'zh-CN');
    });
    return nodes;
  }

  public listTree(): WikiTreeNode[] {
    this.ensureRoot();
    return this.scan(WIKI_ROOT);
  }

  public listDocs(): { path: string; title: string; content: string }[] {
    const result: { path: string; title: string; content: string }[] = [];
    const walk = (dir: string, prefix = '') => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          walk(path.join(dir, entry.name), rel);
        } else if (entry.name.toLowerCase().endsWith('.md')) {
          result.push({
            path: rel,
            title: entry.name.replace(/\.md$/i, ''),
            content: fs.readFileSync(path.join(dir, entry.name), 'utf8'),
          });
        }
      }
    };
    this.ensureRoot();
    walk(WIKI_ROOT);
    return result;
  }

  public readDoc(relPath: string): string {
    const full = safeJoin(relPath);
    if (!fs.existsSync(full)) throw new Error('文档不存在');
    return fs.readFileSync(full, 'utf8');
  }

  public saveDoc(relPath: string, content: string): string {
    const rel = (relPath || '未命名.md').replace(/\\/g, '/');
    const withExt = rel.toLowerCase().endsWith('.md') ? rel : `${rel}.md`;
    const full = safeJoin(withExt);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content ?? '', 'utf8');
    return withExt;
  }

  public deleteDoc(relPath: string): void {
    const full = safeJoin(relPath);
    if (fs.existsSync(full)) fs.rmSync(full, { recursive: true, force: true });
  }

  public createFolder(relPath: string): void {
    const full = safeJoin(relPath);
    fs.mkdirSync(full, { recursive: true });
  }

  public renameDoc(oldPath: string, newPath: string): string {
    const from = safeJoin(oldPath);
    const rel = (newPath || '').replace(/\\/g, '/');
    const withExt = rel.toLowerCase().endsWith('.md') ? rel : `${rel}.md`;
    const to = safeJoin(withExt);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(from, to);
    return withExt;
  }

  public parseLinks(content: string): string[] {
    const links = new Set<string>();
    const re = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
    let match = re.exec(content || '');
    while (match) {
      links.add(match[1].trim());
      match = re.exec(content || '');
    }
    return [...links];
  }
}

export const wikiService = new WikiService();
export default wikiService;
