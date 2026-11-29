"""Minimal Gradium REST client (standard library only).

Docs: https://docs.gradium.ai — base URL https://api.gradium.ai/api, key in the
x-api-key header. Calls that cost credits are never retried automatically.
"""
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = os.environ.get("GRADIUM_BASE_URL", "https://api.gradium.ai/api").rstrip("/")
KIT = Path(__file__).resolve().parent.parent


class GradiumError(RuntimeError):
    pass


def load_env():
    """Read KEY=VALUE lines from game-kit/.env into os.environ (without overriding)."""
    env_file = KIT / ".env"
    if not env_file.exists():
        return
    for raw in env_file.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def api_key():
    load_env()
    key = os.environ.get("GRADIUM_API_KEY", "").strip()
    if not key:
        raise GradiumError("GRADIUM_API_KEY is not set. Put it in game-kit/.env or export it.")
    return key


def request(method, path, body=None, params=None, expect_audio=False, timeout=120):
    url = f"{BASE}{path}"
    if params:
        url += "?" + "&".join(f"{k}={urllib.parse.quote(str(v))}" for k, v in params.items())
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("x-api-key", api_key())
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = resp.read()
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", "replace")[:500]
        raise GradiumError(f"{method} {path} failed: HTTP {err.code} {detail}") from None
    except urllib.error.URLError as err:
        raise GradiumError(f"{method} {path} failed: {err.reason}") from None
    if expect_audio:
        if not payload:
            raise GradiumError(f"{method} {path} returned no audio")
        return payload
    return json.loads(payload.decode("utf-8")) if payload else {}


def tts(text, voice_id, output_format="opus", json_config=None):
    body = {"text": text, "voice_id": voice_id, "output_format": output_format, "only_audio": True}
    if json_config:
        body["json_config"] = json_config
    return request("POST", "/speech/tts", body, expect_audio=True)
