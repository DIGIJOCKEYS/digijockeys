import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_collection_settings_are_disabled_and_empty_by_default():
    settings = Settings(_env_file=None)

    assert settings.scheduler_enabled is False
    assert settings.collection_intervals_seconds == {}
    assert settings.max_concurrent_collections == 3
    assert settings.freshness_default_threshold_seconds == 300
    assert settings.freshness_thresholds_seconds == {}


def test_enabled_scheduler_requires_an_interval():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, scheduler_enabled=True)

    settings = Settings(
        _env_file=None,
        scheduler_enabled=True,
        collection_intervals_seconds={"vps": 60},
    )
    assert settings.scheduler_enabled is True


@pytest.mark.parametrize(
    "kwargs",
    [
        {"max_concurrent_collections": 0},
        {"max_concurrent_collections": 11},
        {"collection_intervals_seconds": {"bad source": 30}},
        {"collection_intervals_seconds": {"vps": float("nan")}},
        {"freshness_thresholds_seconds": {"vps": float("inf")}},
    ],
)
def test_collection_settings_reject_invalid_values(kwargs):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **kwargs)
