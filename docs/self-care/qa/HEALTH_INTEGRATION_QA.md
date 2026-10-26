# Health cross-platform integration QA

All records are isolated synthetic local records. Account credentials remain in /tmp/health-parity-fixture.json and are not published in evidence.

1. PASS — report uploaded and saved through browser; Android displays same title/file metadata.
2. PASS — Android authenticated PDF download/share sheet and actual inline medical-report image preview exercised. PDF viewing delegates to installed apps.
3. PASS — Android saves BP 118/78; browser independently reads it and refreshes BP graph.
4. PASS — web edits weight to 67.9 kg; Android actual input reads exact value.
5. PASS (create/read/native title edit/web read) — conditions/allergies persist through the real API; native source editors rename both records and browser/dedicated native details independently display the changes. Other bidirectional edit permutations remain PARTIAL.
6. PASS (API/source read); PARTIAL (full UI round trip) — canonical Medicine item is reused in health; no duplicate module/database.
7. PASS (API/source read); PARTIAL (full UI round trip) — canonical Appointment visit is reused.
8. PASS (native edit/web read) — native canonical appointment editor changes the saved visit title; Android health appointments and browser dashboard display it with the same source ID. PARTIAL — a dedicated native date/time rescheduling round trip is still not independently repeated.
9. PASS — shared source-qualified timeline helper tested against duplicated arrays; actual filtered timeline captured.
10. PASS — measurement-series helper reconciles updated D1 weight; browser displays changes, latest vitals and actual trends.
11. PASS — web report deletion; Android dedicated details route displays not found. See final per-stage result.
12. PASS — force-stop/restart retains native edited record and authentication.
13. PARTIAL — browser upload 503/retry exercised; native picker upload outage/retry not independently repeated.
14. PASS — three native Save taps produce exactly one persisted BP record; API stable operation identity also tested.
15. PASS — synthetic second account denied record read/edit and private file retrieval/attachment reuse in actual workerd D1/R2 tests.

No static inspection has been counted as runtime evidence. No production data changes, deployment, commit or push.

Refresh evidence: android-source-edits-results.json and web-sources-results.json establish the native-to-web condition/allergy/appointment edits. The original failed attempts exposed an unhandled deep-link Back action and automation navigation timing; both were corrected before the successful rerun. android-verify-delete-results.json records the current deleted-report check.
