MockMate update notes

1. Public landing page, login, and signup now use the same navy/white MockMate visual language as the dashboard.
2. Features and API Docs were removed from the public navigation.
3. The sidebar item is now Coding Round.
4. Question Bank no longer contains hard-coded demo questions. It reads from the database and can generate/persist 50+ questions for a role/topic using the configured OpenAI key.
5. Progress and Weak Areas no longer show demo scores. They are calculated from actual interview sessions and feedback.
6. Interview question generation no longer has a hard-coded fallback question set. If OpenAI is unavailable, the API reports the real configuration/generation error.
7. AppShell now displays the logged-in user's real name/email instead of a fake MockMate User label.

Important:
- The downloadable project intentionally excludes backend/.env so secrets are not redistributed.
- Copy your existing backend/.env into the updated backend folder, or create it from backend/.env.example.
- The existing backend/venv, frontend/node_modules, .next, __pycache__, and .git folders are intentionally excluded from the updated archive.
