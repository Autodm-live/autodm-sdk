from __future__ import annotations

from collections.abc import Callable, Iterator
from typing import Protocol, TypeVar

T = TypeVar("T")


class _Page(Protocol):
    page: int
    totalPages: int


P = TypeVar("P", bound=_Page)


def paginate(fetch_page: Callable[[int], P], items: Callable[[P], list[T]], start: int = 1) -> Iterator[T]:
    page = start
    while True:
        result = fetch_page(page)
        batch = items(result)
        yield from batch
        if result.page >= result.totalPages or not batch:
            return
        page += 1
