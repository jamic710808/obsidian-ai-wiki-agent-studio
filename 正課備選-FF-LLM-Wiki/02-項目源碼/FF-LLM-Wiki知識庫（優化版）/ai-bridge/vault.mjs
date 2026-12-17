import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * 後端加密憑證庫（AES-256-GCM）。
 * 僅保存於伺服器資料目錄，任何 API 回應皆不得回傳原始金鑰或 OAuth Token。
 */
export class CredentialVault {
  constructor(directory) {
    this.directory = directory;
    this.queue = Promise.resolve();
  }

  async key() {
    await mkdir(this.directory, { recursive: true });
    const path = join(this.directory, 'credential.key');
    try {
      await writeFile(path, randomBytes(32), { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    return readFile(path);
  }

  async load() {
    const key = await this.key();
    let bytes;
    try {
      bytes = await readFile(join(this.directory, 'credentials.enc'));
    } catch (error) {
      if (error.code === 'ENOENT') return {};
      throw error;
    }
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(
      Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'),
    );
  }

  async save(data) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', await this.key(), iv);
    const bytes = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
    const path = join(this.directory, 'credentials.enc');
    await writeFile(path + '.tmp', Buffer.concat([iv, cipher.getAuthTag(), bytes]), {
      mode: 0o600,
    });
    await rename(path + '.tmp', path);
  }

  serialize(fn) {
    const next = this.queue.then(fn, fn);
    this.queue = next.catch(() => {});
    return next;
  }

  async read(id, options) {
    await this.queue;
    options?.signal?.throwIfAborted();
    const all = await this.load();
    return all[id];
  }

  async list(options) {
    await this.queue;
    options?.signal?.throwIfAborted();
    const all = await this.load();
    return Object.entries(all)
      .filter(([providerId]) => !providerId.startsWith('__'))
      .map(([providerId, entry]) => ({ providerId, type: entry?.type || 'unknown' }));
  }

  modify(id, fn, options) {
    return this.serialize(async () => {
      options?.signal?.throwIfAborted();
      const data = await this.load();
      const next = await fn(data[id]);
      options?.signal?.throwIfAborted();
      if (next !== undefined) {
        data[id] = next;
        await this.save(data);
      }
      return data[id];
    });
  }

  delete(id, options) {
    return this.serialize(async () => {
      options?.signal?.throwIfAborted();
      const data = await this.load();
      delete data[id];
      await this.save(data);
    });
  }
}
