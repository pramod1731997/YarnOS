"""Exercise HTTPS against the disposable PostgreSQL CI service."""
import json
import ssl
import time
from http.cookiejar import CookieJar
from urllib.request import HTTPSHandler, HTTPCookieProcessor, build_opener, Request
from urllib.error import URLError

base = "https://localhost:7289"
def device():
    # Only the loopback test host uses a self-signed certificate.
    return build_opener(HTTPSHandler(context=ssl._create_unverified_context()),
                        HTTPCookieProcessor(CookieJar()))

owner = device()
helper = device()
for attempt in range(30):
    try:
        owner.open(base + "/health", timeout=2).close()
        break
    except URLError:
        time.sleep(1)

def send(client, action, **fields):
    payload = json.dumps(dict(action=action, language="en", **fields)).encode()
    req = Request(base + "/access", data=payload, headers={"Content-Type":"application/json","X-YarnOS":"1"})
    with client.open(req) as response:
        return json.load(response)

assert send(owner,"setup",login="owner",password="example-owner-123",label="Desktop",setup="temporary-ci-key")["result"] == "setup"
credentials = dict(login="helper",password="example-helper-123")
assert send(owner,"add",role="helper",unit="U01",**credentials)["result"] == "add"
assert send(helper,"login",label="Tablet",**credentials)["result"] == "login"
assert send(device(),"login",login="owner",password="example-owner-123",label="Second browser")["result"] == "pending"
worker = device()
worker_credentials = dict(login="worker", password="example-worker-123")
assert send(owner,"add",role="worker",unit="U01",**worker_credentials)["result"] == "add"
assert send(worker,"login",label="Phone",**worker_credentials)["result"] == "login"
view = send(owner,"view")
target = next(row["id"] for row in view["devices"] if row["login"] == "helper")
assert send(owner,"revoke",target=target)["result"] == "revoke"
assert send(helper,"login",label="Tablet",**credentials)["result"] == "revoked"
assert send(owner,"approve",target=target)["result"] == "approve"
assert send(helper,"login",label="Tablet",**credentials)["result"] == "login"
restricted = send(helper,"view")
assert restricted["me"]["unit"] == "U01" and not restricted["logs"] and not restricted["users"]
assert send(helper,"disable",target="owner")["result"] == "denied"
assert send(owner,"disable",target="helper")["result"] == "disable"
assert send(helper,"view")["result"] == "expired"
assert send(owner,"logout")["result"] == "logout"
assert send(owner,"view")["result"] == "expired"
