import { GET, POST } from '../common/api/request';

export async function getWikiState(): Promise<any> {
  return GET('/api/v1/wiki/state');
}

export async function getWikiDoc(path: string): Promise<any> {
  return GET('/api/v1/wiki/doc', { path });
}

export async function saveWikiDoc(path: string, content: string) {
  return POST('/api/v1/wiki/doc/save', { path, content });
}

export async function deleteWikiDoc(path: string) {
  return POST('/api/v1/wiki/doc/delete', { path });
}

export async function createWikiFolder(path: string) {
  return POST('/api/v1/wiki/folder/create', { path });
}

export async function compileWiki(sourceDoc?: string): Promise<any> {
  return POST('/api/v1/wiki/compile', sourceDoc ? { sourceDoc } : {});
}

export async function getWikiPending(): Promise<any> {
  return GET('/api/v1/wiki/pending');
}

export async function enableWikiItem(body: any): Promise<any> {
  return POST('/api/v1/wiki/enable', body);
}

export async function deleteWikiItem(body: any): Promise<any> {
  return POST('/api/v1/wiki/delete', body);
}

export async function selftestWiki(question: string): Promise<any> {
  return POST('/api/v1/wiki/selftest', { question });
}

export async function getWikiLogs(limit = 30): Promise<any> {
  return GET('/api/v1/wiki/logs', { limit });
}
