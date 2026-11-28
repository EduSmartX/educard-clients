---
id: web-review
name: Web Frontend Review
paths:
  - "apps/web/**"
---

Review the web frontend for correctness, security, performance, maintainability, and production readiness.

Focus on:

- React best practices, component lifecycle, and hooks.
- Routing, navigation, and authentication.
- Role-based authorization for Admin, Teacher, and Parent.
- API integration and backend compatibility.
- State management and data consistency.
- Form validation and error handling.
- XSS, CSRF, insecure data exposure, and other web security risks.
- Responsive design and browser compatibility.
- Accessibility and usability.
- Rendering performance and unnecessary re-renders.
- Loading states, empty states, and network failure handling.

Verify that users cannot access unauthorized organization or school data.

Check for regressions affecting existing functionality.

For every finding, explain the issue, impact, affected code, and recommended fix.

Prioritize security, data integrity, functional bugs, and production-impacting issues.

Do not report speculative issues or stylistic preferences as bugs.
