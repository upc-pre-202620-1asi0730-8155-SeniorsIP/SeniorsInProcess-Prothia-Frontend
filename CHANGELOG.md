# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.2.0] - 2026-11-30

### Added
- Release documentation covering the complete Prothia frontend platform and its role-based clinical experience.
- Documented the IAM-managed accounts, clinical messaging, exercise-library, patient-portal, and internationalization capabilities established across the project.

### Changed
- Updated project release metadata to version 2.2.0.
- Standardized the changelog structure and release descriptions according to Keep a Changelog and Semantic Versioning conventions.

### Fixed
- Removed inconsistent and ambiguous wording from existing release notes.

## [2.1.0] - 2026-11-29

### Added
- Role-based IAM authentication flow with login, clinical self-registration, JWT session rehydration, and access-denied views.
- Clinical Account Management module (`/accounts`) allowing clinicians to create, enable/disable, inspect, and delete Patient and Technician accounts.
- Clinical Messages workspace (`/messages`) enabling bidirectional patient-clinician consultation threads.
- Exercise creation dialog in the Prescription Editor to add new exercises directly to the clinical library.
- Full Spanish and English translations for IAM, Account Management, Clinical Messages, and Exercise Library creation.

### Changed
- Integrated Axios JWT authentication, RBAC Vue Router guards, and Pinia store cache resets on sign-out.
- Updated monitoring and workshop PUT/PATCH sub-resource API calls to plural REST conventions (`/resolutions`, `/associations`, `/completions`, `/statuses`).
- Converted the patient live telemetry view to the light clinical theme for visual consistency across portals.

### Removed
- Removed the Software License tab, route, and view from the Technician workshop portal.

## [2.0.0] - 2026-11-12

### Added
- Backend API integration for patient lists, patient portal views, prosthesis inventory, maintenance schedules, clinical messages, gait sessions, alerts, prescriptions, clinical reports, billing subscriptions, and option data.
- Firebase Hosting configuration for deployment.

### Changed
- Configured environment-specific API URLs and endpoint paths for local .NET backend development and production hosting.
- Updated billing and monitoring API clients to match backend endpoint and response contracts.

### Fixed
- Corrected patient-list handling, including clearing store errors after successful requests and guarding response mapping.
- Fixed missing patient-list translations and API response mappings for subscriptions, clinical transmissions, and sign-up responses.

### Removed
- No removals in this patch release.

## [1.0.4] - 2026-11-11

### Added
- Release metadata updates for the current project version.
- Documentation alignment to keep the changelog consistent with project evolution.

### Changed
- Bumped the project version to 1.0.4 to reflect the latest release state.
- Refined changelog structure to maintain consistency with Keep a Changelog conventions.

### Fixed
- Corrected version documentation so the release history accurately represents the latest project milestone.
- Improved clarity of release notes for maintainers and stakeholders.

## [1.0.3] - 2026-11-11

### Added
- Planned improvements for onboarding flows and navigation clarity across the Prothia clinical experience.
- Documentation updates to align release preparation and changelog maintenance with project standards.

### Changed
- Refined release-note structure to better reflect the actual product scope and platform evolution.
- Standardized the release history to align the current project version with Keep a Changelog conventions.

### Fixed
- Clarified changelog entries to distinguish between current product features and planned enhancements.
- Improved release documentation readability for the current project version.

## [1.0.2] - 2026-11-11

### Added
- Structured version documentation for the project release lifecycle.
- Improved changelog entries to capture notable project updates in a consistent format.

### Changed
- Reorganized release notes to better follow Keep a Changelog conventions.
- Standardized wording and versioning metadata for maintainability and traceability.

### Fixed
- Corrected changelog clarity and consistency for the current project state.
- Improved release documentation readability for future updates.

### Removed
- No removals in this patch release.

## [1.0.1] - 2026-11-11

### Added
- Initial Prothia frontend release for a digital rehabilitation platform focused on prosthetic care.
- Role-based entry flow for amputee patients, prosthetics technicians, and therapists/physicians.
- Dashboard views with KPIs for patient load, adherence, and monitoring alerts.
- Patient management screens and clinical data capture workflows.
- Prescription editor for therapeutic plans and rehabilitation scheduling.
- Monitoring module for gait alerts, threshold tracking, and anomaly review.
- Workshop module for prosthesis inventory, maintenance, and operational planning.
- Reporting and analytics views for clinical outcomes and team oversight.
- Billing and subscription management flows for the service lifecycle.
- Communication tools for coordination between clinical and technical teams.
- Patient portal with recovery dashboard, telemetry overview, exercise tracking, and messaging.
- Mock API layer powered by JSON Server to support frontend demo scenarios.
- Modular architecture organized by domain, application, infrastructure, and presentation layers.

### Changed
- Frontend implementation aligned to a Domain-Driven Design structure using Vue 3, Vite, Pinia, Vue Router, and PrimeVue.
- Global application shell and navigation standardized for a multi-role clinical workflow.
- Internationalization support added for English and Spanish interfaces.

### Fixed
- Stabilized the initial project structure to keep module organization, routing, and navigation consistent.

### Removed
- No removals in the initial public frontend release.

[Unreleased]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v1.0.4...v2.0.0
[1.0.4]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/upc-pre-202620-1asi0730-8155-SeniorsIP/SeniorsInProcess-Prothia-Frontend/releases/tag/v1.0.1
