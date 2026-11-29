#!/usr/bin/env python3
"""
www.bluelogtrip.com SEO, Sitemap, Ads.txt, Redirects, and Canonical Health Checker
Sends a plain text summary via Telegram Bot API.
"""

import os
import sys
import xml.etree.ElementTree as ET
import requests

BASE_URL = "https://www.bluelogtrip.com"
PUBLISHER_ID = "pub-5217183178047160"
ALT_PUBLISHER_ID = "ca-pub-5217183178047160"


def send_telegram(message: str) -> None:
    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        print("⚠️ [Telegram] TELEGRAM_BOT_TOKEN 또는 TELEGRAM_CHAT_ID가 설정되지 않아 알림을 건너뜁니다.")
        return

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {
        "chat_id": chat_id,
        "text": message,
        # Markdown 파싱 오류 방지를 위해 parse_mode를 지정하지 않음 (일반 텍스트 전송)
    }
    try:
        res = requests.post(url, json=payload, timeout=10)
        if res.status_code == 200:
            print("✅ [Telegram] 알림 전송 성공")
        else:
            print(f"⚠️ [Telegram] 알림 전송 실패 ({res.status_code}): {res.text}")
    except Exception as exc:
        print(f"⚠️ [Telegram] 알림 요청 중 오류 발생: {exc}")


def check_sitemap() -> tuple[bool, str]:
    url = f"{BASE_URL}/sitemap.xml"
    try:
        res = requests.get(url, timeout=15)
        if res.status_code != 200:
            return False, f"Sitemap HTTP Status: {res.status_code}"
        
        root = ET.fromstring(res.text)
        locs = [node.text for node in root.iter() if node.tag.endswith("loc")]
        if not locs:
            return False, "Sitemap에 URL(<loc>)이 존재하지 않습니다."
        return True, f"Sitemap 정상 (총 URL 수: {len(locs)}개)"
    except Exception as exc:
        return False, f"Sitemap 파싱 오류: {exc}"


def check_robots_and_ads() -> tuple[bool, str]:
    results = []
    # 1. Robots.txt
    try:
        r_res = requests.get(f"{BASE_URL}/robots.txt", timeout=10)
        if r_res.status_code != 200:
            results.append(f"Robots.txt HTTP {r_res.status_code}")
        elif "Sitemap:" not in r_res.text:
            results.append("Robots.txt에 Sitemap 지시자 누락")
        else:
            results.append("Robots.txt 정상")
    except Exception as exc:
        results.append(f"Robots.txt 오류: {exc}")

    # 2. Ads.txt
    try:
        a_res = requests.get(f"{BASE_URL}/ads.txt", timeout=10)
        if a_res.status_code != 200:
            results.append(f"Ads.txt HTTP {a_res.status_code}")
        elif PUBLISHER_ID not in a_res.text and ALT_PUBLISHER_ID not in a_res.text:
            results.append(f"Ads.txt에 퍼블리셔 ID({PUBLISHER_ID}) 누락")
        else:
            results.append("Ads.txt 정상")
    except Exception as exc:
        results.append(f"Ads.txt 오류: {exc}")

    success = all("정상" in r for r in results)
    return success, ", ".join(results)


def check_guides() -> tuple[bool, str]:
    paths = ["/guides/seoul_guide", "/guides/busan_guide", "/guides/marrakech_guide"]
    details = []
    all_ok = True

    for p in paths:
        url = f"{BASE_URL}{p}"
        try:
            res = requests.get(url, timeout=10)
            if res.status_code != 200:
                all_ok = False
                details.append(f"{p}: HTTP {res.status_code}")
                continue
            
            # Simple check for canonical tag matching /guides/
            if f'rel="canonical"' not in res.text and f"rel='canonical'" not in res.text:
                all_ok = False
                details.append(f"{p}: canonical 태그 누락")
            else:
                details.append(f"{p}: OK")
        except Exception as exc:
            all_ok = False
            details.append(f"{p}: 오류({exc})")

    return all_ok, " | ".join(details)


def check_redirects() -> tuple[bool, str]:
    legacy_paths = ["/guide/seoul_guide", "/guide/mexico_city_guide.md"]
    details = []
    all_ok = True

    for p in legacy_paths:
        url = f"{BASE_URL}{p}"
        try:
            res = requests.get(url, allow_redirects=False, timeout=10)
            if res.status_code not in (301, 302):
                all_ok = False
                details.append(f"{p}: 리디렉션 응답 아님(HTTP {res.status_code})")
                continue
            
            loc = res.headers.get("Location", "")
            if "/guides/" not in loc:
                all_ok = False
                details.append(f"{p}: 잘못된 리디렉션 위치({loc})")
            else:
                details.append(f"{p} -> {loc}: OK")
        except Exception as exc:
            all_ok = False
            details.append(f"{p}: 오류({exc})")

    return all_ok, " | ".join(details)


def main() -> None:
    print("🔍 [SEO Health Check] 점검 시작...")

    sitemap_ok, sitemap_msg = check_sitemap()
    robots_ads_ok, robots_ads_msg = check_robots_and_ads()
    guides_ok, guides_msg = check_guides()
    redirects_ok, redirects_msg = check_redirects()

    overall_success = sitemap_ok and robots_ads_ok and guides_ok and redirects_ok

    status_icon = "🟢 성공" if overall_success else "🔴 실패/경고 감지"
    
    lines = [
        f"[BlueLog SEO & 배포 건강 상태 점검 결과]",
        f"전체 상태: {status_icon}",
        f"",
        f"1. Sitemap: {'[OK]' if sitemap_ok else '[FAIL]'} - {sitemap_msg}",
        f"2. Robots & Ads.txt: {'[OK]' if robots_ads_ok else '[FAIL]'} - {robots_ads_msg}",
        f"3. 대표 가이드 & Canonical: {'[OK]' if guides_ok else '[FAIL]'} - {guides_msg}",
        f"4. 구형 경로 리디렉션: {'[OK]' if redirects_ok else '[FAIL]'} - {redirects_msg}",
        f"",
        f"대상 도메인: {BASE_URL}"
    ]
    report = "\n".join(lines)
    print(report)

    send_telegram(report)

    if not overall_success:
        print("❌ [SEO Health Check] 일부 항목 검증에 실패했습니다.")
        sys.exit(1)
    else:
        print("✨ [SEO Health Check] 모든 항목이 정상입니다.")
        sys.exit(0)


if __name__ == "__main__":
    main()
