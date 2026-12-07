# Project Architecture

> This document describes the checked-in workspace contents as inspected on 2026-12-06. It describes implementation, not a target design. The repository contains in-progress changes; empty files and disconnected modules are called out explicitly. No secrets or `.env` values are included.

## 1. Project at a glance

`llm_integration` is a NestJS 11 application written in TypeScript. Its implemented feature paths include:

- Calling Google Gemini through a reusable LLM service.
- Classifying support messages by prompting Gemini and validating its JSON output.
- User registration and login, password hashing with Argon2id, JWT access tokens, and server-side session revocation backed by PostgreSQL.
- Drizzle ORM database access and schema migrations.

The repository also contains early documents-search fixtures and RBAC schema/seed scaffolding. There is no document-search controller/service or completed authorization module in the current source tree. The users module has repository/service logic, but its controller is empty and is not exposed as a user CRUD API.

## 2. Runtime architecture

```text
HTTP request
  └─ Nest application (src/main.ts)
      ├─ global DTO ValidationPipe
      ├─ global JwtAuthGuard (registered by AuthModule)
      └─ AppModule
          ├─ AuthModule ── UsersModule ── UsersService ── UsersRepository ── Drizzle/PostgreSQL
          ├─ LlmModule ── LlmService ── Google Gemini API
          ├─ SupportModule ── SupportClassificationService ── LlmService
          └─ DatabaseModule (global) ── pg Pool ── Drizzle schema
```

### Request processing

1. `src/main.ts` creates the Nest app, enables shutdown hooks, installs a global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), and listens on `PORT` or `3000`.
2. The `APP_GUARD` provider in `AuthModule` applies `JwtAuthGuard` to every route by default. `@Public()` marks only routes that skip authentication.
3. DTO class-validator rules are applied by the global validation pipe.
4. Controllers call feature services. Database access goes through the `DATABASE` injection token, except the standalone RBAC seed script, which creates its own pool.
5. `DatabaseModule` closes the PostgreSQL pool on application shutdown.

## 3. Modules and HTTP endpoints

There is no global route prefix in `main.ts`.

| Method and path | Controller | Behavior | Authentication |
|---|---|---|---|
| `GET /` | `AppController` | Returns `Hello World!` | Protected by the global guard as currently written |
| `POST /auth/register` | `AuthController` | Creates a pending-verification user; returns a registration message and user fields | Public |
| `POST /auth/login` | `AuthController` | Checks credentials and account state, creates a DB session, returns a bearer access token | Public |
| `GET /auth/me` | `AuthController` | Returns the authenticated user's ID | Protected |
| `POST /auth/logout` | `AuthController` | Revokes the current session | Protected |
| `POST /auth/logout-all` | `AuthController` | Revokes the user's active sessions | Protected |
| `GET /auth/sessions` | `AuthController` | Lists active, unexpired sessions | Protected |
| `DELETE /auth/sessions/:sessionId` | `AuthController` | Revokes a session belonging to the current user | Protected |
| `POST /llm/generate` | `LlmController` | Generates text from a prompt and returns `{ success, response }` | Protected |
| `POST /support/classify` | `SupportController` | Classifies a support message and returns validated classification data | Protected |

`@Public()` is used on register and login only. In particular, root, LLM, and support endpoints require a valid bearer token unless the guard behavior is changed.

## 4. Feature flow details

### LLM generation

`LlmController` validates its body through `GenerateDto` and calls `LlmService.generateResponse(prompt)`. `LlmService` initializes `GoogleGenAI` from `GEMINI_API_KEY`; it reads `GEMINI_MODEL` or falls back to `gemini-3.8-flash`. Empty model output becomes an internal-server error; other provider failures are logged and mapped to service unavailable.

### Support classification

`SupportController` accepts a `ClassifySupportDto` with a 5–5000 character message. `SupportClassificationService` builds an instruction prompt, calls the LLM service, parses the returned text as JSON, then validates it with `SupportClassificationSchema` (Zod). Expected fields are `category`, `priority`, `sentiment`, `summary`, and `requires_human`; unknown keys are rejected. JSON parse or schema failures currently throw generic `Error` objects.

### Authentication and sessions

`AuthController` delegates registration/login/session operations to `AuthService`. Registration normalizes email and hashes the password using Argon2id before saving. Duplicate-email PostgreSQL errors are mapped to HTTP 409. Login checks password and requires `status === 'active'` and `emailVerifiedAt` to be set. On success it creates an `auth_sessions` row and signs a 15-minute JWT with subject (`sub`) and session ID (`sid`).

`JwtStrategy` extracts bearer tokens, requires HS256, the configured access secret, expected issuer/audience, and a non-expired token. Its `validate` method checks the referenced DB session remains unrevoked and unexpired. Logout/revoke operations set `revoked_at`; active-session listing filters revoked and expired sessions.

Current implementation observations: the `auth_sessions.refresh_token_hash` field is nullable but no refresh-token endpoint/flow is present in the exposed controller. Session `last_used_at` is defined and returned but the inspected strategy does not update it. Registration creates `pending_verification` users, and the repository has no email-verification flow, so a newly registered account cannot pass the current login activation check without some out-of-band DB/application action.

### Users

`UsersService` normalizes email and delegates persistence to `UsersRepository`. The repository implements `findByEmail`, `findById`, and `create`. `UsersController` is an empty `@Controller('users')`; it currently has no routes. `UsersModule` is imported by `AuthModule`, so these services are available internally to authentication.

### Authorization/RBAC

The database schema and `rbac.seed.ts` define roles, permissions, user-role links, and role-permission links. All source files under `src/modules/authorization/` are currently zero bytes. `AuthorizationModule` is not imported by `AppModule`; no RBAC guards/decorators/controller/service are implemented there, and the JWT payload/validated principal currently carries only user ID and session ID, not roles or permissions. Thus the persisted RBAC data is not currently enforced by API routes.

### Documents

`mock-documents.ts` defines a `DocumentRecord` shape and five in-memory examples, including tenant, department, owner, access level, and content. `SearchDocumentsSchema` defines a Zod input shape. No search service, controller, module registration, retrieval logic, or document database tables exist in the inspected application.

## 5. Database model

Drizzle table definitions live under `src/database/schema/`; `schema/index.ts` exports them for both the ORM provider and tooling.

| Table / type | Definition | Purpose and key relationships |
|---|---|---|
| `users` / `user_status` | `users.schema.ts` | UUID user ID, unique email, password hash, status enum (`active`, `suspended`, `pending_verification`), optional verification time, timestamps |
| `auth_sessions` | `auth-sessions.schema.ts` | UUID session, FK to users with cascade delete, nullable refresh-token hash, expiration/revocation and timestamps; indexes on user and expiry |
| `roles` | `roles.schema.ts` | UUID, unique name, description, system-role flag, creation time |
| `permissions` | `permissions.schema.ts` | UUID, unique key and unique resource/action pair, description, creation time |
| `user_roles` | `user-roles.schema.ts` | Composite `(user_id, role_id)` primary key; links users and roles with cascade deletes |
| `role_permissions` | `role-permissions.schema.ts` | Composite `(role_id, permission_id)` primary key; links roles and permissions with cascade deletes |

The schema barrel is `src/database/schema/index.ts`. Migrations are in `src/database/migrations/`; their journal and Drizzle snapshots are in `src/database/migrations/meta/`. The numbered SQL migrations create the initial tables and subsequently adjust session fields, RBAC columns/keys, and the `roles.is_system` column type. Review migration SQL before applying changes to a database, especially when reconciling an existing DB.

`DatabaseModule` is global. `database.provider.ts` creates a `pg.Pool` using `DATABASE_URL`, with max 20 clients, 30-second idle timeout, 5-second connection timeout, and application name `llm-integration-service`; it exposes a Drizzle instance under `DATABASE` and the pool under `PG_POOL`. `database.types.ts` exports the inferred database type.

`rbac.seed.ts` inserts three system roles (`admin`, `manager`, `user`), permission definitions, and their links transactionally using conflict-do-nothing. It is run by `npm run db:seed:rbac` and reads `.env` via Node's `--env-file` option.

## 6. Source and file inventory

Paths below are relative to the project root `projects/llm_integration_service/llm_integration/`.

### Application bootstrap and root module

| File | Responsibility |
|---|---|
| `src/main.ts` | Application creation, global validation, shutdown hooks, listen port |
| `src/app.module.ts` | Root module imports: config, LLM, auth, support, database; root controller/service registration |
| `src/app.controller.ts` | Root `GET /` controller |
| `src/app.service.ts` | Root greeting implementation |
| `src/app.controller.spec.ts` | Unit test for root greeting controller |
| `src/common/decorators/public.decorator.ts` | Sets public-route metadata consumed by JWT guard |
| `src/common/decorators/current-user.decorator.ts` | Parameter decorator that reads the authenticated request user |

### Authentication and users

| File | Responsibility |
|---|---|
| `src/modules/auth/auth.module.ts` | Passport/JWT setup, auth providers/controllers, registers global `JwtAuthGuard` |
| `src/modules/auth/auth.controller.ts` | Register, login, identity, logout, session list/revoke routes |
| `src/modules/auth/auth.service.ts` | Argon2id, user registration/login, token creation, session persistence/revocation |
| `src/modules/auth/jwt-auth.guard.ts` | Skips JWT auth for routes marked `@Public()` |
| `src/modules/auth/jwt.strategy.ts` | Validates JWT claims and active session |
| `src/modules/auth/dto/login.dto.ts` | Login input validation |
| `src/modules/auth/interfaces/authenticated-user.interface.ts` | Alternate user shape with tenant/department/roles; not the principal type returned by current JWT strategy |
| `src/modules/users/users.module.ts` | Registers and exports user service |
| `src/modules/users/users.service.ts` | Email normalization and repository façade |
| `src/modules/users/users.repository.ts` | Drizzle reads/inserts for users |
| `src/modules/users/users.controller.ts` | Empty controller placeholder, no routes |
| `src/modules/users/dto/create-user.dto.ts` | Registration input validation |

### LLM and support

| File | Responsibility |
|---|---|
| `src/modules/llm/llm.module.ts` | Registers LLM controller/service and exports service |
| `src/modules/llm/llm.controller.ts` | `POST /llm/generate` route |
| `src/modules/llm/llm.service.ts` | Gemini client initialization, generation, provider error mapping |
| `src/modules/llm/dto/generate.dto.ts` | Prompt validation (non-empty string, max 10,000) |
| `src/modules/llm/llm.controller.spec.ts` | Controller construction smoke test |
| `src/modules/llm/llm.service.spec.ts` | Service construction smoke test |
| `src/modules/support/support-classification.module.ts` | Connects support controller/service with `LlmModule` |
| `src/modules/support/support-classification.controller.ts` | `POST /support/classify` route |
| `src/modules/support/support-classification.service.ts` | Prompt construction, JSON parsing, Zod validation |
| `src/modules/support/dto/classify-support.dto.ts` | Support message validation (5–5,000 characters) |
| `src/modules/support/schemas/support-classification.schema.ts` | Zod output schema and inferred type |

### Authorization, documents, database

| File or directory | Responsibility / current state |
|---|---|
| `src/modules/authorization/authorization.controller.ts` | Empty file |
| `src/modules/authorization/authorization.module.ts` | Empty file; module not wired into root module |
| `src/modules/authorization/authorization.service.ts` | Empty file |
| `src/modules/authorization/decorators/permissions.decorator.ts` | Empty file |
| `src/modules/authorization/decorators/roles.decorator.ts` | Empty file |
| `src/modules/authorization/dto/assign-role.dto.ts` | Empty file |
| `src/modules/authorization/dto/create-role.dto.ts` | Empty file |
| `src/modules/authorization/guards/permissions.guard.ts` | Empty file |
| `src/modules/authorization/guards/roles.guard.ts` | Empty file |
| `src/modules/documents/mock-documents.ts` | In-memory mock records and `DocumentRecord` type |
| `src/modules/documents/schemas/search-documents.schema.ts` | Zod query/limit input schema, currently unused by a route |
| `src/database/database.module.ts` | Global DB module, pool shutdown lifecycle |
| `src/database/database.provider.ts` | PostgreSQL pool and Drizzle providers/tokens |
| `src/database/database.types.ts` | TypeScript Drizzle database type |
| `src/database/schema/*.schema.ts` | Drizzle declarations for users, sessions, roles, permissions, and join tables |
| `src/database/schema/index.ts` | Schema barrel exports |
| `src/database/migrations/*.sql` | Ordered database migrations |
| `src/database/migrations/meta/*.json` | Drizzle migration snapshots and journal |
| `src/database/seeds/rbac.seed.ts` | RBAC roles/permission seed script |

### Tests and project configuration

| File | Responsibility |
|---|---|
| `test/app.e2e-spec.ts` | Root endpoint e2e test |
| `test/jest-e2e.json` | Jest e2e configuration |
| `package.json` | Scripts and runtime/development dependencies |
| `package-lock.json` | npm dependency lockfile |
| `tsconfig.json` | TypeScript compiler options and decorator metadata |
| `tsconfig.build.json` | Build exclusions for tests/spec files |
| `nest-cli.json` | Nest CLI source/build configuration |
| `drizzle.config.ts` | Drizzle Kit PostgreSQL schema/migration configuration; requires `DATABASE_URL` |
| `eslint.config.mjs` | ESLint, TypeScript, Prettier configuration |
| `README.md` | Mostly NestJS starter instructions; only a brief project name identifies this app |
| `.env` | Local environment values; intentionally not documented or copied here |
| `.gitignore` | Ignore rules (currently has pending repository changes) |

Generated or installed folders such as `node_modules/`, `dist/`, and coverage output are not architecture source files and are omitted.

## 7. Configuration and commands

The local `.env` contains these variable names; values are deliberately excluded:

| Variable | Used for |
|---|---|
| `NODE_ENV` | Environment designation; no application-specific use was established from inspected runtime code |
| `PORT` | HTTP listen port, default `3000` |
| `DATABASE_URL` | PostgreSQL connection string for app, Drizzle Kit, and seed |
| `JWT_ACCESS_SECRET` | JWT signing and verification secret |
| `JWT_ACCESS_TTL` | Present in local environment; current code uses a hard-coded 900-second access-token lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | Present in local environment; no refresh-token flow was found in inspected source |
| `GEMINI_API_KEY` | Gemini client credential |
| `GEMINI_MODEL` | Optional Gemini model; code fallback is `gemini-3.8-flash` |

Useful package scripts:

| Command | Effect |
|---|---|
| `npm run start:dev` | Start Nest in watch mode |
| `npm run build` | Compile with Nest CLI |
| `npm run start:prod` | Run `node dist/main` |
| `npm run test` | Unit tests via Jest (`src` is the Jest root) |
| `npm run test:e2e` | E2E tests using `test/jest-e2e.json` |
| `npm run test:cov` | Jest coverage |
| `npm run lint` | ESLint over source/test TypeScript with `--fix` |
| `npm run db:generate` | Generate Drizzle migrations from schema/config |
| `npm run db:migrate` | Apply migrations via Drizzle Kit |
| `npm run db:studio` | Start Drizzle Studio |
| `npm run db:seed:rbac` | Execute RBAC seed with `.env` loaded |

The exact dependency versions are defined by `package.json` and locked by `package-lock.json`. Main libraries include NestJS, `@google/genai`, `drizzle-orm`, `pg`, `argon2`, Passport/JWT, class-validator/transformer, and Zod.

## 8. Tests and verified scope

Test files present:

- `src/app.controller.spec.ts`: verifies the root controller returns `Hello World!`.
- `src/modules/llm/llm.controller.spec.ts`: only verifies controller construction.
- `src/modules/llm/llm.service.spec.ts`: only verifies service construction.
- `test/app.e2e-spec.ts`: verifies `GET /` returns 200 and `Hello World!`.

These tests do not currently demonstrate Gemini integration, support classification correctness, authentication lifecycle, database behavior, session revocation, RBAC enforcement, or document search. This document creation did not run tests, builds, migrations, or the application.

## 9. Current implementation gaps to keep in mind

- `AuthorizationModule` files are empty and authorization is not connected to routes. RBAC tables and seed data alone do not enforce access.
- `Documents` contains only fixtures and an input schema; no search endpoint or retrieval implementation is present.
- `UsersController` has no routes.
- Register/login/session behavior depends on a reachable PostgreSQL database and required environment variables. Registration currently has no verification endpoint, while login requires verified, active accounts.
- Refresh-token configuration/schema exists, but no refresh-token API/flow was found.
- Root and feature routes are subject to the global JWT guard except the explicitly public auth endpoints.
- The classification layer uses plain `Error` for invalid model JSON/schema, so Nest may surface those failures as generic server errors.
- `.env` exists locally and must not be committed or copied into handoff documentation.

## 10. Suggested code-reading path

For a first walkthrough, read in this order:

1. `src/main.ts` and `src/app.module.ts` for app setup and module wiring.
2. `src/modules/auth/auth.module.ts`, then `auth.controller.ts`, `auth.service.ts`, `jwt.strategy.ts`, and `jwt-auth.guard.ts` for request protection and identity flow.
3. `src/modules/users/users.service.ts` and `users.repository.ts` for user persistence.
4. `src/database/database.provider.ts`, `src/database/schema/`, then `src/database/migrations/` for persistence structure.
5. `src/modules/llm/` followed by `src/modules/support/` for Gemini integration and its first domain use case.
6. `src/database/seeds/rbac.seed.ts` and `src/modules/authorization/` to see existing RBAC data and unfinished application layer.
7. `src/modules/documents/` to see current mock-only document-search preparation.

When reviewing implementation against a separate plan, inspect the source and current branch state directly. This file describes what is present and does not establish the intended product plan.
