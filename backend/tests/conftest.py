import pytest

from app.core.auth import get_current_user
from app.main import app

TEST_USER_ID = "6f1d2c3b-0000-4000-8000-000000000001"


@pytest.fixture(autouse=True)
def signed_in():
    """Every route needs a signed-in user, so tests run as one by default.
    test_sign_in_required.py removes the override to check the real gate."""
    app.dependency_overrides[get_current_user] = lambda: {"user_id": TEST_USER_ID, "email": None}
    yield TEST_USER_ID
    app.dependency_overrides.pop(get_current_user, None)
