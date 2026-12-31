# Filter the list by type

## Goal

A user can see only their books, movies, series or games.

## Behavior

`GET /media` accepts one optional query parameter: `type` (`book`, `movie`, `series` or `game`).

Done when:

- Without `type`, the list has items of all types, as before.
- With each of the four values, the list has only the items of that type.
- `type` and `status` work together: `type=book&status=completed` lists only completed books.
- The order of the items follows the same rules as without `type`: the newest first by default, or by rating with `sortBy=rating`.
- The list is filtered, then sorted, and only then a page is taken.
- `totalItems` and `totalPages` count only the items that match all the filters in the request.
- The list has only the current user's items. Another user's items of the same type are not in `items` and not in the totals.

### Errors

Done when:

- An unknown value, such as `type=music`, gets 400 with `errors.type`.
- An empty value, `type=`, gets 400 with `errors.type`.
- A repeated parameter, `type=book&type=movie`, gets 400 with `errors.type`.

### Project docs

Done when:

- `docs/openapi.yaml` describes the `type` parameter and has an example of its 400 error.
- `docs/openapi.yaml` and `CLAUDE.md` no longer use `GET /media?type=book` as the example of an ignored unknown parameter. Another parameter takes its place.
- `PRD.md` lists the filter by type as a feature. Open question 6 no longer asks about it, but still asks about a search by title and another sort order.

## Edge cases

- **Letter case:** the values are case-sensitive, so `type=Book` gets 400 with `errors.type`.
- **No matching items:** the response is 200 with empty `items`, `totalItems: 0` and `totalPages: 0`.

## Out of scope

- A filter by several types in one request.
- A database index for the type, and any other change to the Prisma schema or migrations.
- Changes to how the list handles unknown query parameters: it still ignores them without an error.
- The search by title and sorting by other fields.

## Open questions

None.
