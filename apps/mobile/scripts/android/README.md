# Local Android QA hierarchy helper

`bash apps/mobile/scripts/android/build-live-hierarchy.sh` builds and pushes a QA-only dex jar using the installed API35 SDK and build tools. It is not packaged into ProgressStack. Run the existing driver with `--live-hierarchy` to use it.

The normal `uiautomator dump` waits for accessibility idleness and can fail on a continuously updating session timer. The helper reads the current active accessibility root directly, serializes actual node values and fails if the root/file is unavailable. It never replaces UI assertions with API assertions or changes timer cadence.

The API35 legacy runner needs the included runtime `android.test.RepetitiveTest` annotation compatibility class. The bridge reflection is confined to this local test helper; other Android versions may require a newer instrumentation runner. See Android's [UiAutomation API](https://developer.android.com/reference/android/app/UiAutomation) and [idle configuration](https://developer.android.com/reference/androidx/test/uiautomator/Configurator#setWaitForIdleTimeout(long)).

The driver must use a disposable local API and an `@example.test` account. It does not deploy or apply persistent migrations. Screenshots/results are written to `docs/self-care/evidence/android`. Failed attempts must be retained separately before replacing run outputs.
