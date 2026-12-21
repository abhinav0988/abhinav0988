import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { app } from '../src/index';
import { d1Files } from '../src/lib/fileStore';
import { signup, type Client } from './helpers';

const readAll = async (stream: ReadableStream<Uint8Array>) => new Uint8Array(await new Response(stream).arrayBuffer());
const sha256 = async (bytes: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes)))].join(',');
const raw = (client: Client, path: string, init: RequestInit = {}) =>
  app.request(`http://localhost/api${path}`, { ...init, headers: { 'CF-Connecting-IP': client.ip, Cookie: client.cookie } }, env);

describe('D1 file store', () => {
  it('round-trips multi-chunk streamed files with metadata and replaces on overwrite', async () => {
    const files = d1Files(env.DB);
    const bytes = new Uint8Array(2.5 * 1024 * 1024).map((_, i) => i % 251);
    await files.put('u1/docs/big.pdf', new Blob([bytes]).stream(), { httpMetadata: { contentType: 'application/pdf' }, customMetadata: { fileName: 'big.pdf' } });
    const obj = await files.get('u1/docs/big.pdf');
    expect(obj?.size).toBe(bytes.length);
    expect(obj?.httpMetadata.contentType).toBe('application/pdf');
    expect(obj?.customMetadata.fileName).toBe('big.pdf');
    const back = await readAll(obj!.body);
    expect(back.length).toBe(bytes.length);
    expect(await sha256(back)).toBe(await sha256(bytes));
    const chunks = await env.DB.prepare('SELECT COUNT(*) AS n FROM file_chunks WHERE key = ?').bind('u1/docs/big.pdf').first<{ n: number }>();
    expect(chunks?.n).toBe(3);

    await files.put('u1/docs/big.pdf', 'small');
    const replaced = await files.get('u1/docs/big.pdf');
    expect(new TextDecoder().decode(await readAll(replaced!.body))).toBe('small');
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM file_chunks WHERE key = ?').bind('u1/docs/big.pdf').first<{ n: number }>())?.n).toBe(1);
  });

  it('lists by prefix with cursor paging and deletes in bulk', async () => {
    const files = d1Files(env.DB);
    for (let i = 0; i < 5; i++) await files.put(`u2/misc/${i}.txt`, `file ${i}`);
    await files.put('u20/misc/other.txt', 'not mine');
    const first = await files.list({ prefix: 'u2/', limit: 3 });
    expect(first.objects.map((o) => o.key)).toEqual(['u2/misc/0.txt', 'u2/misc/1.txt', 'u2/misc/2.txt']);
    expect(first.truncated).toBe(true);
    const second = await files.list({ prefix: 'u2/', limit: 3, cursor: first.cursor });
    expect(second.objects.map((o) => o.key)).toEqual(['u2/misc/3.txt', 'u2/misc/4.txt']);
    expect(second.truncated).toBe(false);
    await files.delete([...first.objects, ...second.objects].map((o) => o.key));
    expect((await files.list({ prefix: 'u2/' })).objects).toHaveLength(0);
    expect(await files.head('u20/misc/other.txt')).not.toBeNull();
    expect(await files.get('missing')).toBeNull();
  });

  it('serves uploads through the API from D1 and keeps ownership checks', async () => {
    const { client, user } = await signup();
    const other = await signup();
    const form = new FormData();
    form.set('file', new File(['hello d1'], 'note.txt', { type: 'text/plain' }));
    form.set('purpose', 'misc');
    const uploaded = await raw(client, '/uploads', { method: 'POST', body: form });
    expect(uploaded.status).toBe(201);
    const { key } = (await uploaded.json()) as { key: string };
    expect(key.startsWith(`${user.id}/misc/`)).toBe(true);
    const download = await raw(client, `/files/${key}?download=1`);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-type')).toBe('text/plain');
    expect(download.headers.get('content-disposition')).toContain('note.txt');
    expect(await download.text()).toBe('hello d1');
    expect((await raw(other.client, `/files/${key}`)).status).toBe(404);
  });
});
