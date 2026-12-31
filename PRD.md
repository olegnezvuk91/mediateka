# Mediateka: product requirements

## Product

Mediateka keeps a personal list of books, movies, series and games: what a person plans to start, is in the middle of, or has completed.

Each user is one person who keeps their own list. The product is a REST API and runs only locally.

## Features

- **Account:** register, log in, log out, get the current user.
- **Media items:** create, view, edit and delete items in the user's own list.
- **List:** view items page by page, filter them by status and type, and sort them by rating.

There are no other features in scope.

## Business rules

### Access

- Users cannot see or change each other's items. Another user's item looks like an item that does not exist.
- All work with media items requires a login.
- An email belongs to one account. Letter case does not matter.
- A password has at least 8 characters.
- Registration also logs the user in. A session ends 7 days after login or at logout.

### Media items

- An item has a title of 1 to 100 characters and one type: book, movie, series or game.
- An item has one status: planned, in progress or completed. A new item is planned unless the user sets another status. Any status can change to any other.
- A rating is a whole number from 1 to 5. Only a completed item can have a rating, and the rating is optional.
- An item gets its completion date when it becomes completed. Later edits keep the date while the item stays completed.
- Deletion is permanent.

### List

- The newest items come first by default.
- Users can sort the list by rating, from the highest or from the lowest. The highest ratings come first unless the user chooses otherwise.
- When the list is sorted by rating, items without a rating are always last. Items with the same rating are listed the newest first.
- A page has 20 items by default and 100 at most.

## Open questions

The product owner has not decided these. "Now" describes the current code, not a confirmed rule.

1. Will there be a frontend? Now: no.
2. What happens to the rating and the completion date when an item is no longer completed, for example to watch it again? Now: both are deleted, and completing the item again sets a new date.
3. Can users set the completion date themselves, for example for a book they read last year? Now: no, the server sets the current time.
4. Can users remove a rating and keep the item completed? Now: no, they can only change it.
5. Can a list contain two items with the same title and type? Now: yes.
6. How do users find items: a search by title, another sort order? Now: the filters by status and type, and sorting by rating.
