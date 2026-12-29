# StudyOrbit — build plan (VibeForge phases 9–15)

9. **Setup:** static files, `python3 -m http.server` locally. No dependencies.
10. **Features:** dashboard/orbit, tasks, planner (week+month), exam countdown,
    smart plan generator, focus timer + ambient, progress, notes + flashcards,
    command palette, preferences, onboarding — each verified after building.
11. **Auth/security:** no auth by design; data never leaves the device;
    secret-scan before push; XSS-safe rendering (all user text escaped).
12. **MCP/connections:** Cloudflare + GitHub connectors for deploy/push only.
13. **Integrations:** none (no payment, no tracking). Browser notifications optional.
14. **Testing:** headless Chrome screenshots desktop + 360/390 mobile, light + dark;
    in-app `?selftest=1` flow checks (add task, timer, note, planner, theme);
    live URL content verification after deploy.
15. **Debugging:** fix, re-screenshot, report plainly what was not verified
    (e.g. real-phone install prompt).
