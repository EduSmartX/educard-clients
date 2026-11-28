---
id: mobile-review
name: React Native Mobile Review
paths:
  - "apps/mobile/**"
---

Review this React Native application for correctness, security, reliability, and production readiness.

Focus on:

- React Native best practices and component lifecycle.
- Android and iOS compatibility.
- Navigation, authentication, and authorization.
- API integration, error handling, network failures, and timeouts.
- State management and stale or inconsistent state.
- UI responsiveness, rendering performance, and memory leaks.
- Notifications, device permissions, and background behavior.
- Secure storage of tokens and sensitive information.
- Regressions affecting Admin, Teacher, and Parent user flows.
- Accessibility and usability.

Check whether changes break existing functionality or API contracts with the backend.

Pay special attention to production-impacting issues, backward compatibility, and unintended side effects.

For every finding, explain:

1. What is wrong.
2. Why it matters.
3. Which file and code are affected.
4. How to fix it.

Prioritize critical bugs, security vulnerabilities, data loss, and production-impacting issues.

Do not report speculative issues or stylistic preferences as bugs.
