from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.core.config import settings
from app.services.ai_provider import MockAIProvider, OllamaAIProvider


@pytest.mark.parametrize(
    ("api_key", "expected_headers"),
    [
        (None, None),
        (" hosted-test-key ", {"Authorization": "Bearer hosted-test-key"}),
    ],
)
def test_ollama_chat_uses_configured_bearer_key(monkeypatch, api_key, expected_headers):
    monkeypatch.setattr(settings, "OLLAMA_API_KEY", api_key)
    provider = OllamaAIProvider("https://ollama.example.test", "test-model", 5)

    with patch("app.services.ai_provider.httpx.Client") as client_factory:
        client = client_factory.return_value.__enter__.return_value
        response = client.post.return_value
        response.status_code = 200
        response.json.return_value = {"message": {"content": '{"ok": true}'}}

        assert provider._chat_json("system", "user", 0.1) == {"ok": True}

    assert client.post.call_args.kwargs["headers"] == expected_headers


@pytest.mark.parametrize(
    ("environment", "method_name", "args"),
    [
        ("development", "analyze_email", ("subject", "sender", "body")),
        ("development", "generate_reply", ("subject", "sender", "body")),
        ("development", "generate_compose", ("intent",)),
        ("production", "analyze_email", ("subject", "sender", "body")),
        ("production", "generate_reply", ("subject", "sender", "body")),
        ("production", "generate_compose", ("intent",)),
    ],
)
def test_ollama_failure_never_falls_back_to_mock(
    monkeypatch, environment, method_name, args
):
    monkeypatch.setattr(settings, "ENVIRONMENT", environment)
    monkeypatch.setattr(settings, "AI_PROVIDER", "ollama")
    provider = OllamaAIProvider(
        "https://ollama.example.test",
        "test-model",
        5,
    )

    with patch.object(provider, "_chat_json", side_effect=RuntimeError("provider unavailable")):
        with patch.object(MockAIProvider, method_name) as mock_fallback:
            with pytest.raises(HTTPException) as exc_info:
                getattr(provider, method_name)(*args)

    assert exc_info.value.status_code == 503
    assert exc_info.value.detail["code"] == "AI_PROVIDER_UNAVAILABLE"
    mock_fallback.assert_not_called()
