# CLAUDE.md

REST API for personal media lists. Each request goes router → `authenticate` → `validate` → controller → service → Prisma.

## Docs

- `PRD.md`: product scope, business rules and open questions. Read it before you add or change a feature, a validation limit, or how status, rating and completion date behave. If the task depends on an open question, ask the user.
- `ROADMAP.md`: planned tasks in priority order. Read it when you choose the next task or start a planned one.
- `specs/`: one specification per feature. Read the matching file before you plan, implement or change that feature.
- `docs/openapi.yaml`: OpenAPI description of the endpoints. When any endpoint changes, update it together with the code.

## Reuse these

Extend these before you write a new helper or schema.

- `validate({ body, query, params })` in `src/middleware/validate.ts`: all request validation.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts`: protect a route, then read the current user. The session cookie helpers are in the same file.
- `applyCompletionRule(current, changes, now)` in `src/media/completion-rule.ts`: the only place that decides `status`, `rating` and `completedAt`. Every write of these fields goes through it.
- `mediaSelect` in `src/media/media.service.ts`: the fields of a media item in a response. Add a new public field here too.
- `hashToken(token)` in `src/helpers/hash-token.ts`: the database stores only the session token hash.
- `env` in `src/config/env.ts`, `prisma` in `src/db/prisma.ts`, `logger` in `src/logger.ts`: shared instances. Add a new environment variable to `envSchema`.
- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema` and `ratingSchema` for single fields; `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema` and `mediaIdParamsSchema` for requests. Input types are inferred from the schemas in the same file.
- `src/auth/auth.schema.ts`: `registerSchema` and `loginSchema`.

## Checks

Run all of these after a code change:

```sh
npm run typecheck
npm run lint
npm run format:check
```

## Pitfalls

- `npm run db:reset` deletes all data in the development database. Ask the user before you run it.
- Node runs the TypeScript files directly. Use the `.ts` extension in relative imports, `import type` for types, and only erasable syntax (a union or a const object in place of an `enum`).
- `validate` writes the parsed body to `req.body`, but the parsed query and params to `res.locals.query` and `res.locals.params`. `req.query` and `req.params` keep the raw strings.
- Include `userId` in the `where` of every media query. Another user's item must give the same 404 as an item that does not exist.
- For a 400 on a specific field, throw a `ZodError` with a `path`, as `applyCompletionRule` does. `createError(400)` reports the message under `errors.body`.
- Body schemas are strict, but `listMediaQuerySchema` drops unknown parameters without an error: `GET /media?genre=drama` returns the same list as `GET /media`.
- The database has no checks for the rating range, the title length or the enum values. A direct Prisma write, such as in `prisma/seed.ts`, skips these rules.
- `generated/prisma` is generated and not in git. Change `prisma/schema.prisma`, then regenerate the client.
- Tests use a real SQLite file, `test.db`. A test file that uses the database clears the users in `beforeEach`; sessions and media items are deleted by cascade.
