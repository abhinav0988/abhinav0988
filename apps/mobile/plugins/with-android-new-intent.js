/**
 * React Native drops a VIEW intent that reaches a running activity before the React context exists
 * ("Tried to access onNewIntent while context is not ready"), so a deep link sent while the app is
 * still starting opened the dashboard. Storing the intent on the activity lets
 * Linking.getInitialURL() return it once JavaScript starts.
 */
const { withMainActivity } = require('expo/config-plugins');

const MARKER = '// progressstack: keep the latest intent for Linking.getInitialURL()';
const ANCHOR = '  override fun getMainComponentName()';

function addOnNewIntent(src) {
  if (src.includes(MARKER)) return src;
  if (!src.includes(ANCHOR)) throw new Error('with-android-new-intent: MainActivity layout not recognised');
  if (!src.includes('import android.content.Intent')) {
    src = src.replace('import android.os.Bundle', 'import android.content.Intent\nimport android.os.Bundle');
  }
  const method = `
  ${MARKER}
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }
`;
  return src.replace(ANCHOR, `${method}\n${ANCHOR}`);
}

function withAndroidNewIntent(config) {
  return withMainActivity(config, (mod) => {
    if (mod.modResults.language !== 'kt') throw new Error('with-android-new-intent expects a Kotlin MainActivity');
    mod.modResults.contents = addOnNewIntent(mod.modResults.contents);
    return mod;
  });
}

module.exports = withAndroidNewIntent;
module.exports.addOnNewIntent = addOnNewIntent;
