export function safeStringify(obj: any): string {
  try {
    return JSON.stringify(obj);
  } catch (error) {
    return `[Unserializable object: ${error}]`;
  }
}
