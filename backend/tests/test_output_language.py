"""Generated prose follows the interface language (roadmap row "tools in every site language").

Classifier notes and Q&A answers are written in the requested language; JSON keys, column types,
rule ids and column names stay canonical; English requests send exactly the old prompts; and the
governance event records the language the person read.
"""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.core.prompts import (
    CLASSIFIER_SYSTEM_PROMPT,
    QA_SYSTEM_PROMPT,
    classifier_language_instruction,
    qa_language_instruction,
)
from app.main import app
from tests.test_pipeline import (
    _TEST_SESSION_ID,
    MOCK_CLASSIFICATIONS,
    SAMPLE_COLUMN_SUMMARY,
)

client = TestClient(app)


def test_english_adds_nothing_to_either_prompt():
    assert classifier_language_instruction("en") == ""
    assert qa_language_instruction("en") == ""


@pytest.mark.parametrize(("code", "name"), [("it", "Italian"), ("nl", "Dutch"), ("de", "German")])
def test_other_languages_name_the_language_and_keep_the_canonical_parts(code, name):
    notes = classifier_language_instruction(code)
    assert f"every note in {name}" in notes
    assert "classified_type" in notes and "column_name" in notes
    answer = qa_language_instruction(code)
    assert f"answer field in {name}" in answer
    assert "column name" in answer and "columns_referenced" in answer


@patch("app.api.dashboard.get_supabase_client", return_value=None)
@patch("app.api.dashboard.get_llm_provider")
def test_dashboard_passes_the_language_and_records_it(mock_provider_factory, _db):
    mock_llm = MagicMock()
    mock_llm.classify_columns = AsyncMock(return_value=MOCK_CLASSIFICATIONS)
    mock_provider_factory.return_value = mock_llm

    response = client.post(
        "/api/v1/dashboard",
        json={
            "session_id": _TEST_SESSION_ID,
            "column_summary": SAMPLE_COLUMN_SUMMARY,
            "output_language": "de",
        },
    )
    assert response.status_code == 200
    assert mock_llm.classify_columns.await_args.args[1] == "de"
    assert response.json()["governance"]["metadata"]["output_language"] == "de"
    # Rule ids and titles are canonical: the interface words the titles.
    assert {c["rule_id"] for c in response.json()["charts"]} >= {"R-01", "R-06"}


@patch("app.api.dashboard.get_supabase_client", return_value=None)
@patch("app.api.dashboard.get_llm_provider")
def test_dashboard_defaults_to_english(mock_provider_factory, _db):
    mock_llm = MagicMock()
    mock_llm.classify_columns = AsyncMock(return_value=MOCK_CLASSIFICATIONS)
    mock_provider_factory.return_value = mock_llm
    response = client.post(
        "/api/v1/dashboard",
        json={"session_id": _TEST_SESSION_ID, "column_summary": SAMPLE_COLUMN_SUMMARY},
    )
    assert mock_llm.classify_columns.await_args.args[1] == "en"
    assert response.json()["governance"]["metadata"]["output_language"] == "en"


@patch("app.api.qa.get_supabase_client", return_value=None)
@patch("app.api.qa.get_llm_provider")
def test_qa_passes_the_language_and_records_it(mock_provider_factory, _db):
    mock_llm = MagicMock()
    mock_llm.answer_question = AsyncMock(
        return_value={"answer": "Marzo.", "columns_referenced": ["Date"], "confidence": 0.9}
    )
    mock_provider_factory.return_value = mock_llm
    response = client.post(
        "/api/v1/qa",
        json={
            "session_id": _TEST_SESSION_ID,
            "question": "Quale mese ha il fatturato più alto?",
            "conversation_history": [],
            "output_language": "it",
        },
    )
    assert response.status_code == 200
    assert mock_llm.answer_question.await_args.kwargs["output_language"] == "it"
    assert response.json()["governance"]["metadata"]["output_language"] == "it"


def test_an_unknown_language_is_refused():
    response = client.post(
        "/api/v1/dashboard",
        json={
            "session_id": _TEST_SESSION_ID,
            "column_summary": SAMPLE_COLUMN_SUMMARY,
            "output_language": "fr",
        },
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_claude_provider_appends_the_instruction_only_when_asked():
    from app.providers.claude import ClaudeProvider

    provider = ClaudeProvider.__new__(ClaudeProvider)
    provider._model = "test"
    reply = MagicMock()
    reply.content = [
        MagicMock(text='{"answer": "ok", "columns_referenced": [], "confidence": 0.9}')
    ]
    provider.client = MagicMock()
    provider.client.messages.create = AsyncMock(return_value=reply)

    await provider.answer_question("q", [], [], [], "", output_language="nl")
    system_nl = provider.client.messages.create.await_args.kwargs["system"]
    assert system_nl.endswith(qa_language_instruction("nl"))

    await provider.answer_question("q", [], [], [])
    system_en = provider.client.messages.create.await_args.kwargs["system"]
    assert "OUTPUT LANGUAGE" not in system_en
    assert system_en.startswith(QA_SYSTEM_PROMPT.split("{")[0])

    reply.content = [MagicMock(text="[]")]
    await provider.classify_columns([], "de")
    assert provider.client.messages.create.await_args.kwargs["system"] == (
        CLASSIFIER_SYSTEM_PROMPT + classifier_language_instruction("de")
    )


def test_asks_for_native_letters_not_ascii():
    for code in ("it", "nl", "de"):
        assert "never spell them out in plain ASCII" in classifier_language_instruction(code)
        assert "never spell them out in plain ASCII" in qa_language_instruction(code)
