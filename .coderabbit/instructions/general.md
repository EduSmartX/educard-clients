---
id: educard-general-review
name: EduCard General Review
---

Review all repository changes for correctness, security, maintainability, reliability, and production readiness.

Project context:
EduCard is a school management platform serving Admin, Teacher, and Parent users.

Focus on:

- Correct business logic.
- Security vulnerabilities and sensitive data exposure.
- Authentication and authorization.
- Organization and school-level data isolation.
- API compatibility between frontend and backend.
- Data integrity and database consistency.
- Error handling and logging.
- Performance and scalability.
- Dependency and configuration risks.
- Test coverage and regression risks.
- Maintainability and architectural consistency.
- Environment configuration and secret management.

Ensure changes do not introduce unintended side effects across existing application functionality.

Prioritize:

1. Critical security vulnerabilities.
2. Data leakage and authorization failures.
3. Data corruption or loss.
4. Functional bugs.
5. Performance and reliability issues.
6. Backward compatibility problems.

For each finding, provide:

- Severity.
- Description.
- Impact.
- Affected file and relevant code.
- Recommended solution.

Only report actionable and evidence-based findings.

Do not make assumptions about business requirements when the implementation does not provide sufficient evidence.
Do not report speculative issues or purely stylistic preferences.
