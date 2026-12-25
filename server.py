from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path


SUBMISSIONS_FILE = Path(__file__).with_name("contact_submissions.json")


class TerraQuestHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path != "/contact_submissions":
            self.send_error(404, "Endpoint not found")
            return

        content_length = int(self.headers.get("Content-Length", "0"))

        try:
            submission = json.loads(self.rfile.read(content_length))
            name = submission.get("name", "").strip()
            email = submission.get("email", "").strip()
            message = submission.get("message", "").strip()

            if not name or not email or not message:
                self.send_error(400, "Name, email, and message are required")
                return

            submissions = json.loads(SUBMISSIONS_FILE.read_text(encoding="utf-8"))
            submissions.append({"name": name, "email": email, "message": message})
            SUBMISSIONS_FILE.write_text(
                json.dumps(submissions, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )

            response = json.dumps({"message": "Submission saved"}).encode("utf-8")
            self.send_response(201)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(response)))
            self.end_headers()
            self.wfile.write(response)
        except (json.JSONDecodeError, OSError, ValueError) as error:
            self.send_error(400, f"Unable to save submission: {error}")


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8000), TerraQuestHandler).serve_forever()
