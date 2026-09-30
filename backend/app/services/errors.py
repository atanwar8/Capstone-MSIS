"""Errors the services raise, and what the API answers for each.

- rights.Forbidden -> 403: the actor's roles do not allow the action (D06).
- LookupError -> 404: no such record.
- ValueError -> 422: the input is invalid (a negative hour, an end before a start).
- Conflict -> 409: the input is valid but contradicts the current facts: a stale
  revision, an overlapping interval, a state that does not allow the step.
Messages never carry a restricted value such as a budget or a hard-stop date."""


class Conflict(Exception):
    pass
