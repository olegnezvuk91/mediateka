# Sort the list by rating

## Goal

A user can see their highest or lowest rated items first.

## Behavior

`GET /media` accepts two optional query parameters: `sortBy` (`rating`) and `sortOrder` (`asc` or `desc`).

Done when:

- Without both parameters, the newest items come first, as before.
- `sortBy=rating` lists the highest ratings first. `sortOrder` is `desc` when omitted.
- `sortBy=rating&sortOrder=asc` lists the lowest ratings first.
- Items without a rating are last in both directions.
- Items with the same rating, and items without a rating, are listed the newest first in both directions.
- The whole list is sorted before a page is taken. `totalItems` and `totalPages` do not depend on the sort order.

### Errors

Done when:

- `sortOrder` without `sortBy` gets 400 with `sortOrder requires sortBy` under `errors.sortOrder`.
- An unknown value of `sortBy` or `sortOrder` gets 400 under the name of that parameter.

## Edge cases

- **Sorting with the `status` filter:** the two are independent. With `status=planned` or `status=in_progress` no item has a rating, so the response is 200 with the newest items first.

## Out of scope

- Sorting by other fields, such as the creation date or the title.
- A database index for the rating.
- The filter by type and the search by title.

## Open questions

None.
