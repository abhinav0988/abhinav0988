# 10 — Release checklist

Nothing has been built for release, signed, submitted or published. Only a local debug build exists (Android
emulator testing).

| Item | State | Notes |
| --- | --- | --- |
| Android application ID | Set | `com.progressstack.app` (`app.json`) |
| iOS bundle identifier | Set | `com.progressstack.app` |
| App name, version | Set | ProgressStack 0.1.0 |
| Icons and adaptive icon | Present | `assets/` (foreground, background, monochrome) |
| Splash screen | Configured | Light `#F4F6FB`, dark `#070B1F` |
| API URL per environment | Ready | `EXPO_PUBLIC_API_URL` at build time; release builds require https and fall back to the production Worker |
| Backups | Disabled | `android.allowBackup: false` |
| Development build | Built locally (Android debug, x86_64) | `cd android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64`; `android/` is generated and gitignored. No iOS build. |
| Staging build | NOT BUILT | Point `EXPO_PUBLIC_API_URL` at a staging Worker if one is created |
| Release build | NOT BUILT | `eas build --profile production` or a local Gradle release build |
| Signing | Not configured | Use EAS-managed credentials or a keystore kept outside the repo; never commit keys |
| Permission descriptions | Review needed | Document picker and file sharing use system pickers. If P2-01 adds notifications, add the permission rationale. |
| Privacy | Review needed | The app handles salary, resume and journal data. A store privacy label must declare collected data types; nothing is shared with third parties by the app. |
| API token-mode change | **NOT DEPLOYED** | The production Worker must include the bearer-token session mode before the app can sign in against it. Deployment needs your approval. |
| Shared calendar `endsAt` fix | **NOT DEPLOYED** | Needed by both clients to create events with an end time (P1-05). Needs your approval. |
| P0 security issue | **OPEN** | Password reset without verification (S-01) must be fixed before any public release |
| Device QA | **PARTIAL** | Android emulator: 71 scenarios and a 115-route sweep, main path of all 24 features, flows A–F; some secondary actions still open (P1-01). Physical Android phone and iOS: not done (P1-02). |
| Store submission | Not started | Requires your approval |

Publishing to any store, deploying backend changes and committing or pushing all need your explicit approval.
