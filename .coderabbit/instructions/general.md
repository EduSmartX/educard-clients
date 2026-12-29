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

## Verified backend contracts

The backend (educard-backend-api) guarantees the following. Do not ask about these again.
Report one only when the client code shown breaks the contract.

- Responses use the envelope `{ success, message, data, code }`. Extra error details go in
  `data`. For example, an ID card coverage overlap is a 409 with the list at
  `error.response.data.data.conflicts`.
- Platform order lines always include `school_details` as an array (`[]` when there are none).
  `school_image` is an object or `null`. Older orders are filled in by the server.
- EduCard agents are read-only on design requests. Their detail response has
  `educard_actions: []`, and every move endpoint allows EduCard admins only. Agents see only the
  schools assigned to them, because the server filters every list and detail by assignment.
- The school's assigned agent may record shipment events, including `expected_delivery_date`.
  The queryset limits them to their schools. A missing or `null` expected date means "not
  changed".
- On a design request PATCH, `class_public_ids` without `for_all_classes` makes the request
  cover those classes only. The server clears the whole-school flag.
- A student's ID card values come from the one design that prints for the student's class, so
  field keys are unique within that response. School-level values are keyed by the field's
  `public_id`.
- A template's `is_live` is false when its product is unpublished, disabled or deleted.
  `resolveTemplate` / `liveTemplateFor` pick the live template across all products first (the
  class's own, then the whole-school one) and only then compare the product.
- Web and mobile use React 19, where `ref` is a normal prop, and TanStack Query v5.
