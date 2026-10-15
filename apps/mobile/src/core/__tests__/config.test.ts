import { resolveApiOrigin } from '../config';

describe('resolveApiOrigin', () => {
  it('uses the configured URL without trailing slashes', () => {
    expect(resolveApiOrigin(' https://api.example.test/// ', false)).toBe('https://api.example.test');
  });

  it('refuses plain http in release builds', () => {
    expect(() => resolveApiOrigin('http://api.example.test', false)).toThrow(/https/);
  });

  it('allows plain http for local development', () => {
    expect(resolveApiOrigin('http://10.0.2.2:8787', true)).toBe('http://10.0.2.2:8787');
  });

  it('rejects values that are not URLs', () => {
    expect(() => resolveApiOrigin('api.example.test', true)).toThrow(/http/);
  });

  it('falls back to the local API in development and the production Worker in release', () => {
    expect(resolveApiOrigin(undefined, true)).toMatch(/^http:\/\/(10\.0\.2\.2|127\.0\.0\.1):8787$/);
    expect(resolveApiOrigin('', false)).toMatch(/^https:\/\//);
  });
});
