"""The structured-output schema must be accepted by the installed google-genai SDK.

Regression: passing the Pydantic GroundedAnswerPayload (which has defaults) made the
SDK raise ValueError before any request was sent, so every grounded answer failed.
The fake Gemini used elsewhere in the suite could not catch this.
"""
import json

import pytest
from google import genai
from google.genai import _transformers

from ai.gemini.client import GROUNDED_ANSWER_SCHEMA
from app.schemas.domain import GroundedAnswerPayload


def _client():
    return genai.Client(api_key="offline-test-key")  # no network on construction


def test_wire_schema_is_accepted_by_sdk():
    _transformers.t_schema(_client(), GROUNDED_ANSWER_SCHEMA)


def test_wire_schema_has_no_defaults():
    assert '"default"' not in json.dumps(GROUNDED_ANSWER_SCHEMA)


def test_wire_schema_matches_payload_fields():
    assert set(GROUNDED_ANSWER_SCHEMA["properties"]) == set(GroundedAnswerPayload.model_fields)


def test_sdk_still_rejects_pydantic_model_with_defaults():
    """Documents why the explicit schema exists; if this starts passing, the SDK changed."""
    with pytest.raises(ValueError):
        _transformers.t_schema(_client(), GroundedAnswerPayload)
