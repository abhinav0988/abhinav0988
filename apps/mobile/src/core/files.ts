import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { fileRequest } from './api/client';

export interface PickedFile {
  uri: string;
  name: string;
  type: string;
  size: number | null;
}

/** MIME types the API accepts for documents (mirrors the server allow-list). */
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function pickFile(types: string[] = DOCUMENT_MIME_TYPES): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, name: a.name, type: a.mimeType ?? 'application/octet-stream', size: a.size ?? null };
}

/**
 * Multipart body with the picked file plus plain fields.
 * The global `fetch` is `expo/fetch`, which rejects React Native's `{ uri, name, type }` parts; it encodes any part
 * exposing `bytes()`, using its `name` and `type` for the part headers.
 */
export function fileForm(file: PickedFile, fields: Record<string, string | null | undefined> = {}): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v) form.append(k, v);
  const part = { name: file.name, type: file.type, bytes: () => new File(file.uri).bytes() };
  form.append('file', part as unknown as Blob);
  return form;
}

/** Writes generated text (CSV/JSON export) to the app cache and opens the share sheet. */
export async function shareTextFile(name: string, text: string, mimeType: string): Promise<void> {
  const dir = new Directory(Paths.cache, 'exports');
  if (!dir.exists) dir.create({ intermediates: true });
  const file = new File(dir, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: name });
}

/** Removes exports and downloaded documents (they can hold salary data and resumes) when the session ends. */
export function clearFileCache(): void {
  for (const name of ['exports', 'downloads', 'images']) {
    try {
      const dir = new Directory(Paths.cache, name);
      if (dir.exists) dir.delete();
    } catch {
      // A file still held open by another app is removed by the OS cache cleanup instead.
    }
  }
}

/**
 * Local copy of an owned image for `<Image>`. Android's image loader does not send the bearer header (the API answers 401),
 * so the file is fetched with the session token instead. Keys are unique per upload, so a cached copy never goes stale.
 */
export async function cachedImage(key: string): Promise<string> {
  const dir = new Directory(Paths.cache, 'images');
  if (!dir.exists) dir.create({ intermediates: true });
  const file = new File(dir, key.replace(/\//g, '_'));
  if (file.exists) return file.uri;
  const { uri, headers } = await fileRequest(key);
  return (await File.downloadFileAsync(uri, file, { headers, idempotent: true })).uri;
}

/** Downloads an owned file with the session token into the app cache and opens the share/open-with sheet. */
export async function openStoredFile(key: string): Promise<void> {
  const { uri, headers } = await fileRequest(key);
  const dir = new Directory(Paths.cache, 'downloads');
  if (!dir.exists) dir.create({ intermediates: true });
  const name = key.split('/').pop() ?? 'file';
  const file = await File.downloadFileAsync(uri, new File(dir, name), { headers, idempotent: true });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
}
