"""知識庫的位置（與 vault.mjs 同一套規則）。"""
import json
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
SITES_ROOT = REPO_ROOT / "sites"


def _locate() -> Path:
    if os.environ.get("BIBLE_VAULT"):
        return Path(os.environ["BIBLE_VAULT"]).resolve()
    local = REPO_ROOT / "vault.local.json"
    if local.is_file():
        vault = json.loads(local.read_text(encoding="utf-8-sig")).get("vault")
        if vault:
            return (REPO_ROOT / vault).resolve()
    return (REPO_ROOT / "../Hermes/scripture").resolve()


VAULT_ROOT = _locate()
IN_VAULT = (VAULT_ROOT / "raw_scripture").is_dir() and (VAULT_ROOT / "link_folder").is_dir()
if os.environ.get("BIBLE_VAULT") and not IN_VAULT:
    raise SystemExit(f"BIBLE_VAULT 指到的資料夾沒有 raw_scripture 與 link_folder：{VAULT_ROOT}")
