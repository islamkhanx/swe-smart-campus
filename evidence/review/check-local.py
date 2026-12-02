"""Check only the two running SIS #06 demos. No sockets outside IPv4 loopback."""
import argparse
import http.client
import json
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlencode


class ResultParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.decision = None
        self.slots = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id") == "result":
            self.decision = {
                "available": values.get("data-available"),
                "reason": values.get("data-code", values.get("data-reason-code")),
            }
        if "booking" in values.get("class", "").split():
            self.slots.append([int(values["data-start"]), int(values["data-end"])])


def request(port, method, target, fields=None):
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=8)
    headers = {"Content-Type": "application/x-www-form-urlencoded"} if fields else {}
    try:
        connection.request(method, target, urlencode(fields) if fields else None, headers)
        response = connection.getresponse()
        selected = {name: response.getheader(name) for name in (
            "Content-Type", "Content-Security-Policy", "X-Content-Type-Options", "Cache-Control"
        )}
        page = response.read().decode("utf-8", errors="replace")
        parser = ResultParser()
        parser.feed(page)
        result = {
            "method": method, "target": target, "status": response.status, "headers": selected,
            "fields": fields, "decision": parser.decision, "shownBookings": parser.slots,
        }
        if target == "/editor/":
            result["editorPageDelivered"] = response.status == 200 and "node-red" in page.lower()
        return result
    finally:
        connection.close()


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--code-port", required=True, type=int)
    args.add_argument("--flow-port", required=True, type=int)
    options = args.parse_args()
    forms = [
        ({"start": "720", "duration": "60"}, "AVAILABLE"),
        ({"start": "", "duration": "60"}, "INVALID"),
        ({"start": "720", "duration": "1.5"}, "INVALID"),
        ({"start": "1439", "duration": "2"}, "INVALID"),
        ({"start": "720", "duration": "60", "blocked": "yes"}, "BLOCKED"),
        ({"start": "720", "duration": "60"}, "AVAILABLE"),
    ]
    requests = [
        request(options.code_port, "GET", "/"),
        request(options.flow_port, "GET", "/check"),
        request(options.flow_port, "GET", "/editor/"),
    ]
    assert all(row["status"] == 200 for row in requests[:2])
    sample_slots = requests[1]["shownBookings"]
    assert sample_slots == [[600, 660]]
    for fields, reason in forms:
        result = request(options.flow_port, "POST", "/check", fields)
        requests.append(result)
        assert result["status"] == 200 and result["decision"] == {
            "available": str(reason == "AVAILABLE").lower(), "reason": reason
        }
        assert result["shownBookings"] == sample_slots
    print(json.dumps({
        "checkedAt": datetime.now(timezone.utc).isoformat(),
        "scope": f"Loopback only; static preview {options.code_port}, visual flow {options.flow_port}.",
        "observations": requests
    }, indent=2))


if __name__ == "__main__":
    main()
