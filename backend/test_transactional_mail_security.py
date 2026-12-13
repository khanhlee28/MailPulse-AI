import httpx
import pytest
from fastapi import HTTPException

from app.core.config import settings
from app.services.transactional_mail_service import TransactionalMailService


@pytest.mark.parametrize("provider", ["resend", "brevo"])
@pytest.mark.parametrize("failure", ["unauthorized", "malformed", "missing_id", "timeout"])
def test_provider_failures_do_not_expose_response_or_secret(monkeypatch, failure, provider):
    monkeypatch.setattr(settings, "MAIL_PROVIDER", provider)
    monkeypatch.setattr(settings, "RESEND_API_KEY", "re_test_only_key")
    monkeypatch.setattr(settings, "BREVO_API_KEY", "test_only_brevo_key")
    monkeypatch.setattr(settings, "MAIL_FROM", "mail@example.test")
    original_client = httpx.Client

    def handler(request):
        if failure == "timeout":
            raise httpx.ReadTimeout("private-provider-detail", request=request)
        if failure == "unauthorized":
            return httpx.Response(401, json={"message": "private-provider-detail"})
        if failure == "malformed":
            return httpx.Response(200, json=["private-provider-detail"])
        return httpx.Response(200, json={"message": "private-provider-detail"})

    monkeypatch.setattr(httpx, "Client", lambda **kwargs: original_client(transport=httpx.MockTransport(handler), **kwargs))
    with pytest.raises(HTTPException) as error:
        TransactionalMailService().send(recipient="person@example.test", subject="Test", text="synthetic-code", idempotency_key="test-delivery")
    assert error.value.status_code == 503
    assert "private-provider-detail" not in error.value.detail
    assert "re_test_only_key" not in error.value.detail
    assert "synthetic-code" not in error.value.detail


def test_brevo_uses_https_api_without_real_mail_delivery(monkeypatch):
    import json
    monkeypatch.setattr(settings, "MAIL_PROVIDER", "brevo")
    monkeypatch.setattr(settings, "BREVO_API_KEY", "test_only_brevo_key")
    monkeypatch.setattr(settings, "MAIL_FROM", "MailPulse AI <sender@example.test>")
    original_client = httpx.Client
    observed = []

    def handler(request):
        observed.append(request)
        return httpx.Response(201, json={"messageId": "test-message-id"})

    monkeypatch.setattr(httpx, "Client", lambda **kwargs: original_client(transport=httpx.MockTransport(handler), **kwargs))
    TransactionalMailService().send(recipient="recipient@example.test", subject="Verification", text="synthetic-code", idempotency_key="test")
    assert len(observed) == 1
    request = observed[0]
    assert str(request.url) == "https://api.brevo.com/v3/smtp/email"
    assert request.headers["api-key"] == "test_only_brevo_key"
    assert json.loads(request.content)["sender"]["email"] == "sender@example.test"
    assert json.loads(request.content)["textContent"] == "synthetic-code"
