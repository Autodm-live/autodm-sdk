from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar

from pydantic import BaseModel, ValidationError

from ._errors import APIResponseValidationError

M = TypeVar("M", bound=BaseModel)


def to_body(params: BaseModel | Mapping[str, Any]) -> dict[str, Any]:
    """Request bodies accept the generated models or plain dicts. Fields you never set are left out."""
    if isinstance(params, BaseModel):
        dumped: dict[str, Any] = params.model_dump(mode="json", exclude_unset=True, by_alias=True)
        return dumped
    return dict(params)


def parse(model: type[M], data: Any) -> M:
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        raise APIResponseValidationError(model.__name__, data, str(exc.errors(include_url=False)[:3])) from exc
