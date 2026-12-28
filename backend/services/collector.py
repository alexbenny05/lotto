import urllib.robotparser
from urllib.parse import urljoin, urlparse
from typing import Any, Dict, List

import requests
from bs4 import BeautifulSoup

from config import Config
from services.importer import (
    commit_records,
    parse_kerala_lottery_pdf_bytes,
    preview_records,
)

HEADERS = {
    "User-Agent": "KeralaLottoIntelligence/1.0 (Statistical Research; +https://statelottery.kerala.gov.in/)",
    "Accept": "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
}


def check_robots_allowed(target_url: str) -> bool:
    parsed = urlparse(target_url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    rp = urllib.robotparser.RobotFileParser()
    try:
        resp = requests.get(robots_url, headers=HEADERS, timeout=8)
        if resp.status_code == 200:
            rp.parse(resp.text.splitlines())
            return rp.can_fetch(HEADERS["User-Agent"], target_url)
        return True
    except Exception:
        return True


def discover_official_pdfs(base_url: str = None, max_links: int = 15) -> Dict[str, Any]:
    """
    Discover publicly accessible PDF result links from statelottery.kerala.gov.in.
    Respects robots.txt and never fabricates results on failure.
    """
    url = base_url or Config.OFFICIAL_BASE_URL
    if not check_robots_allowed(url):
        return {
            "ok": False,
            "error": "Access disallowed by robots.txt on target site.",
            "links": [],
        }

    try:
        resp = requests.get(url, headers=HEADERS, timeout=Config.REQUEST_TIMEOUT_SECONDS)
        if resp.status_code != 200:
            return {
                "ok": False,
                "error": f"Official site returned HTTP {resp.status_code}. Use manual PDF/CSV/Excel import.",
                "links": [],
            }
    except requests.RequestException as exc:
        return {
            "ok": False,
            "error": f"Could not reach official site ({exc}). Use manual PDF/CSV/Excel import.",
            "links": [],
        }

    soup = BeautifulSoup(resp.text, "html.parser")
    pdf_links: List[Dict[str, str]] = []
    seen = set()

    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        full_url = urljoin(url, href)
        if ".pdf" in full_url.lower() and full_url not in seen:
            seen.add(full_url)
            pdf_links.append({
                "title": a.get_text(strip=True) or full_url.split("/")[-1],
                "url": full_url,
            })
        if len(pdf_links) >= max_links:
            break

    # Also check subpages mentioning 'result' if no direct PDFs found on homepage
    if not pdf_links:
        for a in soup.find_all("a", href=True):
            txt = (a.get_text(strip=True) or "").lower()
            href = a["href"].strip()
            if "result" in txt or "result" in href.lower():
                sub_url = urljoin(url, href)
                if urlparse(sub_url).netloc == urlparse(url).netloc:
                    try:
                        sub_resp = requests.get(sub_url, headers=HEADERS, timeout=Config.REQUEST_TIMEOUT_SECONDS)
                        if sub_resp.status_code == 200:
                            sub_soup = BeautifulSoup(sub_resp.text, "html.parser")
                            for sa in sub_soup.find_all("a", href=True):
                                shref = urljoin(sub_url, sa["href"].strip())
                                if ".pdf" in shref.lower() and shref not in seen:
                                    seen.add(shref)
                                    pdf_links.append({
                                        "title": sa.get_text(strip=True) or shref.split("/")[-1],
                                        "url": shref,
                                    })
                                if len(pdf_links) >= max_links:
                                    break
                    except requests.RequestException:
                        continue
            if len(pdf_links) >= max_links:
                break

    return {
        "ok": True,
        "source_url": url,
        "links": pdf_links,
        "message": f"Found {len(pdf_links)} PDF link(s)." if pdf_links else "No direct PDF links found on the fetched page. Try a direct result PDF URL or manual upload.",
    }


def fetch_and_import_pdf_url(pdf_url: str, commit: bool = False) -> Dict[str, Any]:
    if not pdf_url.lower().startswith(("http://", "https://")):
        return {"ok": False, "error": "URL must start with http:// or https://"}

    if not check_robots_allowed(pdf_url):
        return {"ok": False, "error": "Access to this URL is disallowed by robots.txt."}

    try:
        resp = requests.get(pdf_url, headers=HEADERS, timeout=Config.REQUEST_TIMEOUT_SECONDS)
        if resp.status_code != 200:
            return {"ok": False, "error": f"Failed to fetch PDF (HTTP {resp.status_code})."}
    except requests.RequestException as exc:
        return {"ok": False, "error": f"Network error fetching PDF: {exc}"}

    try:
        records = parse_kerala_lottery_pdf_bytes(resp.content, source_url=pdf_url)
    except Exception as exc:
        return {"ok": False, "error": f"PDF parsing failed: {exc}"}

    if not records:
        return {"ok": False, "error": "No lottery winning numbers could be extracted from the PDF."}

    if commit:
        result = commit_records(
            records,
            source_type="official_pdf_url",
            filename=pdf_url.split("/")[-1],
            source_url=pdf_url,
        )
        return {"ok": True, "mode": "commit", **result}

    prev = preview_records(records)
    return {"ok": True, "mode": "preview", **prev}
