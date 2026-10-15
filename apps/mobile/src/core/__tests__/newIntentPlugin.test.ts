const { addOnNewIntent } = jest.requireActual('../../../plugins/with-android-new-intent') as { addOnNewIntent: (src: string) => string };

const MAIN_ACTIVITY = `package com.progressstack.app
import android.os.Build
import android.os.Bundle

class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
  }

  override fun getMainComponentName(): String = "main"
}
`;

describe('with-android-new-intent config plugin', () => {
  it('stores each new intent on the activity before React handles it', () => {
    const out = addOnNewIntent(MAIN_ACTIVITY);
    expect(out).toContain('import android.content.Intent');
    expect(out).toMatch(/override fun onNewIntent\(intent: Intent\) \{\s+setIntent\(intent\)\s+super\.onNewIntent\(intent\)/);
    expect(out.indexOf('onNewIntent')).toBeLessThan(out.indexOf('getMainComponentName'));
  });

  it('is idempotent across repeated prebuilds', () => {
    const once = addOnNewIntent(MAIN_ACTIVITY);
    expect(addOnNewIntent(once)).toBe(once);
  });

  it('fails loudly if the generated MainActivity changes shape', () => {
    expect(() => addOnNewIntent('class MainActivity : ReactActivity() {}')).toThrow(/not recognised/);
  });
});
