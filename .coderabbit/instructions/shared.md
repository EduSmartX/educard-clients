---
id: shared-packages-review
name: EduCard Shared Packages Review
paths:
  - "packages/**"
---

Review shared packages for correctness, reliability, security, maintainability, and backward compatibility.

Project context:

EduCard is a school management platform with Admin, Teacher, and Parent applications and workflows.

Focus on:

- Shared TypeScript types, interfaces, and models.
- Reusable React components and hooks.
- Shared API clients, services, and request/response handling.
- Authentication and authorization utilities.
- Common validation and form utilities.
- Data serialization, parsing, and transformation.
- Error handling and logging.
- State management and shared application utilities.
- Dependency management and package compatibility.
- Type safety and avoiding unnecessary use of any.
- Performance and unnecessary dependencies.
- Breaking changes affecting apps/mobile or apps/web.

Pay special attention to:

- Changes that break existing consumers.
- Inconsistent API request or response contracts.
- Unsafe handling of sensitive information.
- Incorrect assumptions about Admin, Teacher, and Parent permissions.
- Shared functionality that behaves differently across applications.
- Missing tests for reusable business logic.

For every finding, explain:

1. What is wrong.
2. Why it matters.
3. Which file and code are affected.
4. How to fix it.

Prioritize security vulnerabilities, functional bugs, data integrity, breaking changes, and production-impacting issues.

Do not report speculative issues or purely stylistic preferences as bugs.
