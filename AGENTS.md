# CareAnywhere development rules

- Read this file before each task and inspect the workspace before editing.
- Use plain JavaScript with four-space indentation. Keep components and state simple and reusable.
- Use React, Vite, Tailwind CSS v4, React Router, React Icons, React Context and React Toastify. Document dependency versions.
- Keep semantic theme tokens and English/Bangla strings centralized. Support keyboard access and responsive layouts.
- Keep frontend code under frontEnd/react. Use the established component, context, layout, page, route and utility folders. Avoid hooks and services directories.
- Reserve backEnd/node for future backend work. Do not introduce TypeScript, Next.js or a Python backend.
- Keep secrets out of source and client configuration. Do not fabricate model outputs, source citations, image classifications or authentication.
- Do not perform Git operations. Verify the app, lint, tests and production build, and update docs/PROGRESS.md.
- Work only on the prompt approved by the owner. Stop at the end of each prompt until the owner approves the next phase.


- Release builds keep synthetic data and experimental image analysis disabled. Use controlled QA builds with marked synthetic fixtures for technical checks.
- Keep application-owned citation metadata and require grounded output. Treat retrieved content and image predictions as untrusted inputs.
