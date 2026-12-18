"""Upload, dashboard and question routes refuse callers who are not signed in."""

from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.core.auth import get_current_user, sign_session_id
from app.main import app

client = TestClient(app)

COLUMN = {
    "name": "Revenue",
    "dtype": "float64",
    "unique_count": 2,
    "null_count": 0,
    "sample_values": ["1.0", "2.0"],
}
SESSION = sign_session_id("test-session-123")
CALLS = [
    ("/api/v1/upload", {"filename": "t.csv", "row_count": 2, "column_summary": [COLUMN]}),
    ("/api/v1/dashboard", {"session_id": SESSION, "column_summary": [COLUMN]}),
    ("/api/v1/qa", {"session_id": SESSION, "question": "Peak?", "conversation_history": []}),
]


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer not-a-jwt"}])
@pytest.mark.parametrize(("path", "body"), CALLS)
def test_route_needs_a_signed_in_user(path, body, headers):
    app.dependency_overrides.pop(get_current_user, None)
    with (
        patch("app.api.dashboard.get_llm_provider") as dashboard_llm,
        patch("app.api.qa.get_llm_provider") as qa_llm,
    ):
        response = client.post(path, json=body, headers=headers)
    assert response.status_code == 401
    dashboard_llm.assert_not_called()
    qa_llm.assert_not_called()


def test_upload_stores_the_user(signed_in):
    with patch("app.api.upload.get_supabase_client") as db:
        response = client.post(CALLS[0][0], json=CALLS[0][1])
    assert response.status_code == 201
    row = db.return_value.table.return_value.insert.call_args.args[0]
    assert row["user_id"] == signed_in
