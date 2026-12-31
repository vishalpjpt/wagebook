## Project Documentation Reference

Before planning or implementing any feature, review `./docs/README.md` and the relevant linked documentation to understand existing business rules, architectural decisions, technical constraints, and domain-specific requirements.

Keep this documentation updated whenever important business rules or architectural decisions are introduced or changed.


# Project Development Guidelines

## Technology
- React Native
- Expo
- TypeScript

## Coding Standards
- Use functional components and hooks.
- Prefer reusable components.
- Keep business logic separate from UI.
- Avoid unnecessary dependencies.
- Use meaningful variable and component names.
- Follow existing project conventions.
- Keep the cognitive complexity of functions low.

## Architecture
- Follow the existing architecture unless an improvement is justified.
- Keep screens, components, hooks and services organized.
- Avoid duplicated business logic.
- Centralize API configuration and error handling.

## Testing
- Write unit tests for business logic.
- Write component tests for important UI behavior.
- Cover loading, success and error states.
- Add E2E tests for critical user journeys.

## Expo Guidelines
- Use `npx expo install` for Expo-compatible dependencies.
- Follow the installed Expo Agent Skills.
- Avoid unnecessary native configuration changes.
- Check SDK compatibility before upgrading dependencies.

## Development Rules
- Analyse before modifying.
- Explain significant architectural decisions.
- Never claim tests passed without executing them.
- Avoid unrelated changes.

## Business Rules and Architecture Decision Documentation

- Whenever implementing or modifying functionality involving important business rules, domain logic, architectural decisions, technical constraints, or non-obvious implementation choices, document the relevant decisions and reasoning in the existing `./docs` directory.
- Organize documentation into logically separated Markdown (`.md`) files with meaningful, descriptive filenames. Avoid maintaining all decisions in a single document.
- Each document should clearly describe:
  - Context and problem being addressed.
  - Business rules, requirements, or decisions.
  - Reasoning and justification behind the decision.
  - Important constraints, assumptions, and edge cases.
  - Impact on existing functionality and related modules.
- Before creating a new document, inspect the existing `./docs` directory and update an appropriate document if one already exists. Avoid duplicate or conflicting documentation.
- Maintain a documentation index at `./docs/README.md` containing links to all important business rules, architecture decisions, and technical design documents, with a short description of each.
- Add a reference to `./docs/README.md` in this main Copilot instructions file so that AI agents consult the documented business context before implementing related functionality.
- When a documented business rule or architectural decision changes, update the corresponding documentation and its index in the same change.
- Treat existing documented business rules and decisions as the source of truth. Do not silently override them. If a conflict is identified, highlight it and seek clarification before making significant changes.
- Do not create documentation for trivial code changes, routine refactoring, or obvious implementation details. Focus on decisions and rules that are important for future development and maintenance.