# API documentation

## Goal

A developer can learn the whole Mediateka API and try it from the browser, without reading the code. The description states what the API does today.

"The description" below means `docs/openapi.yaml`, written in English in OpenAPI format. It covers the 9 existing endpoints:

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`

## Behavior

### Access

Done when:

- `GET /docs` opens a Swagger UI page that shows the description.
- `GET /openapi.yaml` returns the content of `docs/openapi.yaml`.
- Both addresses open without a login in every run mode, including `production`.
- The page works without an internet connection.
- Protected endpoints still require a login: opening the documentation gives no access to user data.

### Try it out

Done when:

- "Try it out" is available for all 9 endpoints and sends real requests that read and change real data.
- Requests go to the server that opened the page, whatever its `PORT` is.
- After `POST /auth/login` on the page, the existing session cookie authorizes the next requests.
- Without a session, protected endpoints return 401.
- Login and requests from the page have been checked in a browser in the local run mode.

### Content of the description

Done when:

- All 9 endpoints are described and match the current code, including the limits and defaults in `PRD.md`.
- Behavior that `PRD.md` lists as an open question is described as it works now, with no "undecided" mark.
- The description says that:
  - when an item changes from `completed` to another status, its rating and completion date are deleted;
  - the server sets the completion date, and a request with `completedAt` gets 400;
  - `rating: null` gets 400;
  - the list ignores unknown query parameters.
- The description is valid OpenAPI.

### Errors

Done when:

- Each endpoint lists every error that its current logic produces, with the status code, the body structure and an example.
- Every example message is the text that the API really returns.
- Validation errors (400) show the structure of `message` and `errors`.
- General technical errors are described once, in the introduction: 500, 400 for malformed JSON, 413 for a body that is too large, and 404 for an unknown route.
- The introduction tells clients to rely on the status code and the body structure, not on the message text.

### Project docs

Done when:

- The Docs section of `CLAUDE.md` has a rule: when any endpoint changes, update `docs/openapi.yaml` together with the code.
- `README.md` gives the addresses of the Swagger UI page and the OpenAPI file.

## Edge cases

- **Missing or invalid description:** the server does not start and reports a clear reason. Invalid means broken YAML or a violation of the OpenAPI format.
- **Description changed while the server runs:** the change appears after a restart.
- **Another user's item:** the description says that it gets the same 404 as an item that does not exist.
- **Failed login:** the description says that an unknown email and a wrong password get the same 401.
- **Logout without a session:** the description says that it returns 204.

## Out of scope

- Changes to business logic, existing endpoints, error handling, authorization or cookie settings.
- Changes to `PRD.md`, the existing tests or their configuration.
- Automated tests that compare the description with the code.
- `/docs` and `/openapi.yaml` as entries in the description.
- Login from the Swagger UI page in `production` over plain HTTP. The session cookie is `Secure` in that mode, so some browsers may not store it.
- General technical errors other than those listed under Errors, such as 415.

## Open questions

None.
