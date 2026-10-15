import { convertFormDataAsync } from 'expo/src/winter/fetch/convertFormData';
import { fileForm } from '../files';

jest.mock('expo-file-system', () => ({
  Directory: jest.fn(),
  Paths: {},
  File: jest.fn().mockImplementation((uri: string) => ({ bytes: async () => new TextEncoder().encode(`bytes of ${uri}`) })),
}));
jest.mock('../api/client', () => ({ fileRequest: jest.fn() }));

/** Records parts as-is, like the app's React Native FormData once expo/winter has patched it. */
class RecordingFormData {
  parts: [string, unknown][] = [];
  append(name: string, value: unknown) {
    this.parts.push([name, value]);
  }
  entries() {
    return this.parts;
  }
}

describe('fileForm', () => {
  const realFormData = globalThis.FormData;
  beforeAll(() => {
    globalThis.FormData = RecordingFormData as unknown as typeof FormData;
  });
  afterAll(() => {
    globalThis.FormData = realFormData;
  });

  it('builds a multipart body that expo/fetch can encode, keeping the picked name and type', async () => {
    const form = fileForm({ uri: 'file:///cache/report.pdf', name: 'report.pdf', type: 'application/pdf', size: 10 }, { kind: 'other', applicationId: 'app-1', empty: '' });
    const { body } = await convertFormDataAsync(form, '----test');
    const text = new TextDecoder().decode(body);

    expect(text).toContain('content-disposition: form-data; name="kind"\r\n\r\nother');
    expect(text).toContain('content-disposition: form-data; name="applicationId"\r\n\r\napp-1');
    expect(text).not.toContain('name="empty"');
    expect(text).toContain('content-disposition: form-data; name="file"; filename="report.pdf"\r\ncontent-type: application/pdf\r\n\r\nbytes of file:///cache/report.pdf');
  });

  it('does not use the React Native { uri } part that expo/fetch rejects', () => {
    const form = fileForm({ uri: 'file:///cache/a.png', name: 'a.png', type: 'image/png', size: 1 }) as unknown as RecordingFormData;
    const [, part] = form.parts.find(([k]) => k === 'file')!;
    expect(part).not.toHaveProperty('uri');
    expect(part).toHaveProperty('bytes');
  });
});
