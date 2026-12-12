from unittest.mock import patch

import pytest

from app.core.config import settings
from app.services.ai_provider import OllamaAIProvider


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
