from __future__ import annotations

import json
import logging
import re
import time
from dataclasses import dataclass
from typing import List, Optional

from google import genai
from google.genai import types

from app.core.config import get_settings
from app.schemas.domain import GroundedAnswerPayload
from ai.gemini.usage import check_budget, record_usage

_NULLABLE_STR = {"type": "STRING", "nullable": True}

# Wire schema for structured output. Mirrors GroundedAnswerPayload without defaults,
# which google-genai refuses to send ("Default value is not supported").
GROUNDED_ANSWER_SCHEMA: dict = {
    "type": "OBJECT",
    "properties": {
        "answer": {"type": "STRING"},
        "status": {"type": "STRING", "enum": ["supported", "not_found", "ambiguous", "contradictory"]},
        "confidence": {"type": "NUMBER"},
        "evidence": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "quote": {"type": "STRING"},
                    "clause_id": _NULLABLE_STR,
                    "page_number": {"type": "INTEGER", "nullable": True},
                    "document_ref": _NULLABLE_STR,
                },
                "required": ["quote"],
                "propertyOrdering": ["quote", "clause_id", "page_number", "document_ref"],
            },
        },
        "reasoning_summary": {"type": "STRING"},
        "requires_human_review": {"type": "BOOLEAN"},
    },
    "required": ["answer", "status", "confidence", "evidence"],
    "propertyOrdering": ["answer", "status", "confidence", "evidence", "reasoning_summary", "requires_human_review"],
}

logger = logging.getLogger("lawloop.gemini")


class GeminiNotConfiguredError(RuntimeError):
    """Raised when GEMINI_API_KEY is not configured on the backend."""


class GeminiGenerationError(RuntimeError):
    """Raised when Gemini fails to return a valid structured response after retries."""

    user_message = "The AI service could not produce a valid answer. Please try again."
    code = "generation_failed"


class GeminiRateLimitError(GeminiGenerationError):
    user_message = "The AI service is rate limited right now. Wait a moment and retry."
    code = "rate_limited"


class GeminiBudgetExceededError(GeminiRateLimitError):
    """LawLoop's own daily request budget (set by an administrator) has been used up.

    This is an application limit, not Google's quota."""

    user_message = (
        "Today's AI request budget for this workspace has been used. "
        "An administrator can raise it in Settings → AI usage."
    )
    code = "budget_exceeded"


class GeminiLiveCallsDisabledError(GeminiNotConfiguredError):
    """Raised in the automated test environment, which has a budget of zero live Gemini calls."""


class GeminiTimeoutError(GeminiGenerationError):
    user_message = "The AI service took too long to respond. Please retry."
    code = "timeout"


class GeminiAuthError(GeminiGenerationError):
    user_message = "The configured GEMINI_API_KEY was rejected by Google. Check the key in the backend environment."
    code = "auth_failed"


def _status_for(err: Exception) -> str:
    return {
        "rate_limited": "rate_limited",
        "timeout": "timeout",
        "auth_failed": "auth_failed",
    }.get(getattr(err, "code", ""), "failed")


def _usage_tokens(response) -> tuple[int, int, int]:
    usage = getattr(response, "usage_metadata", None)
    prompt = int(getattr(usage, "prompt_token_count", 0) or 0)
    completion = int(getattr(usage, "candidates_token_count", 0) or 0)
    total = int(getattr(usage, "total_token_count", 0) or 0) or prompt + completion
    return prompt, completion, total


def _rate_limit_error(raw: str) -> GeminiRateLimitError:
    """Turn Google's 429 text into a message that says which quota ran out and when to retry.

    Google names the quota (e.g. ``GenerateRequestsPerDayPerProjectPerModel-FreeTier``) and
    usually adds "Please retry in 39.2s". Nothing here makes another request.
    """
    err = GeminiRateLimitError(raw)
    low = raw.lower()
    wait = re.search(r"retry in ([0-9.]+)\s*s", low) or re.search(r"retrydelay['\"]?\s*[:=]\s*['\"]?([0-9.]+)s", low)
    free = "freetier" in low.replace("_", "").replace("-", "") or "free_tier" in low
    tier = " free-tier" if free else ""
    if "perday" in low.replace("_", "") or "per day" in low:
        err.user_message = (
            f"Google's{tier} daily request limit for this model is used up. It resets at midnight Pacific time. "
            "Switch to another model in the conversation menu, or try again tomorrow."
        )
    elif wait:
        secs = max(1, round(float(wait.group(1))))
        err.user_message = f"Google's{tier} per-minute limit was reached. Retry in about {secs} seconds."
    return err


def _classify(exc: Exception) -> GeminiGenerationError:
    if isinstance(exc, GeminiGenerationError):
        return exc
    code = getattr(exc, "code", None)
    text = str(exc).lower()
    if code == 429 or "resource_exhausted" in text or "rate limit" in text or "quota" in text:
        return _rate_limit_error(str(exc))
    if code in (401, 403) or "api key not valid" in text or "permission_denied" in text:
        return GeminiAuthError(str(exc))
    if "timeout" in text or "timed out" in text or exc.__class__.__name__.lower().endswith("timeout"):
        return GeminiTimeoutError(str(exc))
    return GeminiGenerationError(str(exc))


@dataclass
class TextGenerationResult:
    text: str
    model_name: str
    latency_ms: float
    prompt_tokens: int
    completion_tokens: int


@dataclass
class GenerationResult:
    payload: GroundedAnswerPayload
    raw_json: dict
    model_name: str
    latency_ms: float
    prompt_tokens: int
    completion_tokens: int


class GeminiClient:
    """Backend-only wrapper around the official Google Gen AI SDK (google-genai)."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: Optional[genai.Client] = None

    def _get_client(self) -> genai.Client:
        if self.settings.gemini_key_present and not self.settings.ai_calls_enabled:
            raise GeminiNotConfiguredError("Live AI calls are switched off (AI_CALLS_ENABLED=false).")
        if not self.settings.gemini_configured:
            raise GeminiNotConfiguredError(
                "GEMINI_API_KEY is not configured on the backend server. "
                "Set GEMINI_API_KEY in the backend environment variables to run Gemini generation."
            )
        if self.settings.app_env.lower() == "test" and not self.settings.allow_live_ai_in_tests:
            # Automated tests have a live-call budget of zero; use a test double instead.
            raise GeminiLiveCallsDisabledError("Live Gemini calls are disabled in the test environment.")
        check_budget()
        if self._client is None:
            self._client = genai.Client(
                api_key=self.settings.gemini_api_key,
                http_options=types.HttpOptions(timeout=self.settings.gemini_timeout_seconds * 1000),
            )
        return self._client

    def resolve_model(self, requested: Optional[str]) -> str:
        """Only models listed in configuration may be used; anything else falls back to the default."""
        if requested and requested in self.settings.available_models:
            return requested
        return self.settings.gemini_model

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """Generate vector embeddings using the configured Gemini embedding model."""
        if not texts:
            return []
        client = self._get_client()
        model_name = self.settings.embedding_model
        dims = self.settings.embedding_dimensions
        vectors: List[List[float]] = []

        # Batch requests safely (up to 32 chunks per API call)
        batch_size = 32
        for start in range(0, len(texts), batch_size):
            batch = texts[start : start + batch_size]
            if start:
                check_budget()
            t0 = time.perf_counter()
            try:
                config = types.EmbedContentConfig(output_dimensionality=dims)
                response = client.models.embed_content(
                    model=model_name,
                    contents=batch,
                    config=config,
                )
            except Exception as exc:
                err = _classify(exc)
                record_usage(operation="embedding", model_name=model_name, status=_status_for(err), item_count=len(batch),
                             latency_ms=(time.perf_counter() - t0) * 1000)
                if isinstance(err, (GeminiRateLimitError, GeminiAuthError)):
                    raise err from exc
                # Some embedding models do not support output_dimensionality; retry without it
                logger.warning("Retrying embed_content without output_dimensionality: %s", exc.__class__.__name__)
                t0 = time.perf_counter()
                try:
                    response = client.models.embed_content(
                        model=model_name,
                        contents=batch,
                    )
                except Exception as exc2:
                    err2 = _classify(exc2)
                    record_usage(operation="embedding", model_name=model_name, status=_status_for(err2),
                                 item_count=len(batch), latency_ms=(time.perf_counter() - t0) * 1000)
                    raise err2 from exc2
            # The embeddings API does not report token usage; the request itself is still counted.
            record_usage(operation="embedding", model_name=model_name, status="ok", item_count=len(batch),
                         latency_ms=(time.perf_counter() - t0) * 1000)

            if not response.embeddings:
                raise GeminiGenerationError("Gemini embedding API returned no vectors.")
            for emb in response.embeddings:
                vectors.append([float(v) for v in emb.values])
        return vectors

    def generate_grounded_answer(
        self,
        *,
        system_instruction: str,
        user_prompt: str,
        temperature: float = 0.0,
        max_retries: int = 2,
        model_name: Optional[str] = None,
    ) -> GenerationResult:
        """Call Gemini with strict structured JSON output validated by GroundedAnswerPayload."""
        client = self._get_client()
        model_name = self.resolve_model(model_name)
        last_error: Optional[GeminiGenerationError] = None

        for attempt in range(max_retries + 1):
            if attempt:
                check_budget()
            t0 = time.perf_counter()
            response = None
            try:
                config = types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=temperature,
                    response_mime_type="application/json",
                    # Explicit schema: the SDK rejects Pydantic models that declare defaults.
                    # The reply is still validated against GroundedAnswerPayload below.
                    response_schema=GROUNDED_ANSWER_SCHEMA,
                )
                response = client.models.generate_content(
                    model=model_name,
                    contents=user_prompt,
                    config=config,
                )
                latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
                prompt_tokens, completion_tokens, total_tokens = _usage_tokens(response)
                record_usage(operation="grounded_answer", model_name=model_name, status="ok",
                             input_tokens=prompt_tokens, output_tokens=completion_tokens,
                             total_tokens=total_tokens, latency_ms=latency_ms)

                raw_text = (response.text or "").strip()
                if not raw_text:
                    raise GeminiGenerationError("Gemini returned an empty response body.")

                cleaned = _extract_json_object(raw_text)
                parsed_dict = json.loads(cleaned)
                payload = GroundedAnswerPayload.model_validate(parsed_dict)

                return GenerationResult(
                    payload=payload,
                    raw_json=payload.model_dump(),
                    model_name=model_name,
                    latency_ms=latency_ms,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                )
            except Exception as exc:
                last_error = _classify(exc)
                if response is None:  # the request itself failed (a reply that failed to parse was already recorded)
                    record_usage(operation="grounded_answer", model_name=model_name, status=_status_for(last_error),
                                 latency_ms=(time.perf_counter() - t0) * 1000)
                if isinstance(last_error, GeminiBudgetExceededError):
                    break
                logger.warning(
                    "Gemini generation attempt %d/%d failed (%s): %s",
                    attempt + 1,
                    max_retries + 1,
                    last_error.code,
                    exc.__class__.__name__,
                )
                if isinstance(last_error, GeminiAuthError):
                    break  # retrying cannot fix a rejected key
                if attempt < max_retries:
                    backoff = 2.5 * (attempt + 1) if isinstance(last_error, GeminiRateLimitError) else 0.6 * (attempt + 1)
                    time.sleep(backoff)

        assert last_error is not None
        raise last_error

    def generate_text(
        self,
        *,
        system_instruction: str,
        history: List[tuple],
        prompt: str,
        temperature: float = 0.4,
        model_name: Optional[str] = None,
    ) -> TextGenerationResult:
        """Free-form (markdown) generation used for clearly-labelled general answers."""
        client = self._get_client()
        model_name = self.resolve_model(model_name)
        contents = [
            types.Content(role="user" if role == "user" else "model", parts=[types.Part(text=text)])
            for role, text in history
            if text
        ]
        contents.append(types.Content(role="user", parts=[types.Part(text=prompt)]))
        t0 = time.perf_counter()
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(system_instruction=system_instruction, temperature=temperature),
            )
        except Exception as exc:
            err = _classify(exc)
            record_usage(operation="general_answer", model_name=model_name, status=_status_for(err),
                         latency_ms=(time.perf_counter() - t0) * 1000)
            raise err from exc
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        prompt_tokens, completion_tokens, total_tokens = _usage_tokens(response)
        record_usage(operation="general_answer", model_name=model_name, status="ok", input_tokens=prompt_tokens,
                     output_tokens=completion_tokens, total_tokens=total_tokens, latency_ms=latency_ms)
        text = (response.text or "").strip()
        if not text:
            raise GeminiGenerationError("Gemini returned an empty response.")
        return TextGenerationResult(
            text=text,
            model_name=model_name,
            latency_ms=latency_ms,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
        )


def _extract_json_object(text: str) -> str:
    """Strip accidental markdown code fences if present while keeping strict JSON parsing."""
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        return fenced.group(1)
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return text[start : end + 1]
    return text


_gemini_singleton: Optional[GeminiClient] = None


def get_gemini_client() -> GeminiClient:
    global _gemini_singleton
    if _gemini_singleton is None:
        _gemini_singleton = GeminiClient()
    return _gemini_singleton
