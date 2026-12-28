"""Optional package tests. The browser application itself needs only Node.js 22."""
import json
from pathlib import Path
import subprocess
from urllib.request import build_opener, ProxyHandler
import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.mark.parametrize("mistake", [False, True])
def test_quantitative(mistake):
    command = ["node", "rubric/check.cjs"] + (["--wrong"] if mistake else [])
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True,
                            encoding="utf8", timeout=45)
    assert result.returncode == int(mistake)
    rows = [json.loads(s) for s in result.stdout.splitlines()]
    assert [item["id"] for item in rows] == [f"Q{n}" for n in range(1, 9 + 1)]
    assert [item["id"] for item in rows if not item["ok"]] == (["Q1"] if mistake else [])
    saved = ROOT / "evidence" / ("wrong.json" if mistake else "normal.json")
    assert rows == json.loads(saved.read_text(encoding="utf8"))["checks"]


def test_entrypoint():
    proc = subprocess.Popen(["node", "serve.mjs"], cwd=ROOT / "reference",
                            stdout=subprocess.PIPE, text=True)
    try:
        entry = proc.stdout.readline().strip()
        client = build_opener(ProxyHandler({}))
        assert entry.endswith("/reference/index.html")
        host = entry.split("/reference/")[0]
        for file in ['inputs/levels.js', 'inputs/replay.js', 'reference/cave.css', 'reference/engine.js', 'reference/game.js', 'reference/index.html', 'reference/paint.js']:
            with client.open(host + "/" + file, timeout=5) as response:
                assert response.status == 200
                assert response.read() == (ROOT / file).read_bytes()
        with client.open(host + "/", timeout=5) as redirected:
            assert redirected.geturl() == entry
    finally:
        proc.terminate()
        proc.wait(timeout=10)

