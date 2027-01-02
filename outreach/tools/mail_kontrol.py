#!/usr/bin/env python3
"""Göndermeden önce bir otel e-posta adresinin geri dönme riskini tahmin eder.

Kullanım: python3 outreach/tools/mail_kontrol.py adres1 adres2 ...

Posta kutusunu doğrudan yoklayamayız (25 numaralı bağlantı noktası kapalı), bu yüzden
DNS işaretlerine bakar:
- Gmail / Hotmail / Yahoo / Yandex gibi ücretsiz posta: sunucu tarafı sorunsuzdur -> düşük risk (adres yanlış yazılmışsa yine dönebilir).
- Otelin kendi alan adı: en iyi ihtimalle ORTA (kutu açılmamış olabilir). Ayrıca MX yoksa, MX kendi sunucusuysa ("0 alanadi."), MX adı çözülmüyorsa,
  ya da alan adında SPF kaydı yoksa (yani o alan adından kimse mail göndermiyor) -> yüksek risk.
"""
import json, sys, urllib.request

FREE = {"gmail.com", "googlemail.com", "hotmail.com", "outlook.com", "live.com", "yahoo.com",
        "yandex.com", "yandex.com.tr", "icloud.com", "msn.com", "hotmail.com.tr", "windowslive.com"}
KNOWN_MX = ("google.com", "googlemail.com", "outlook.com", "protection.outlook.com", "yandex.net",
            "yandex.ru", "zoho.", "icloud.com", "messagingengine.com")


def dns(name, rtype):
    url = f"https://dns.google/resolve?name={name}&type={rtype}"
    with urllib.request.urlopen(url, timeout=15) as r:
        return [a["data"] for a in json.load(r).get("Answer", []) if a.get("type") in (1, 15, 16, 28)]


def check(addr):
    dom = addr.split("@")[1].lower()
    if dom in FREE:
        return "DÜŞÜK", ["ücretsiz posta servisi (Gmail, Hotmail vb.)"]
    notes, risk = [], 0
    mx = sorted(dns(dom, "MX"))
    if not mx:
        return "YÜKSEK", ["MX kaydı yok: bu alan adı mail alamaz"]
    hosts = [m.split()[-1].rstrip(".").lower() for m in mx]
    if any(h == dom for h in hosts):
        risk += 2; notes.append("MX otelin kendi sunucusu (kendi yönettiği sunucu, sık hata)")
    if not any(dns(h, "A") or dns(h, "AAAA") for h in hosts):
        risk += 3; notes.append("MX sunucusunun adresi çözülmüyor")
    known = any(k in h for h in hosts for k in KNOWN_MX)
    notes.append("MX: " + ", ".join(hosts[:2]) + (" (bilinen büyük servis)" if known else ""))
    txt = [t.strip('"') for t in dns(dom, "TXT")]
    spf = [t for t in txt if t.lower().startswith("v=spf1")]
    if not spf:
        risk += 2; notes.append("SPF yok: bu alan adından mail gönderildiğine dair iz yok")
    else:
        notes.append("SPF var")
    if dns("_dmarc." + dom, "TXT"):
        notes.append("DMARC var")
    if not known:
        risk += 1
    # Otelin kendi alan adı hiçbir zaman DÜŞÜK değildir: Google'da barınsa bile
    # info@ kutusu açılmamış olabilir (FalconHome, 18.12: 550 5.1.1).
    level = "YÜKSEK" if risk >= 3 else "ORTA"
    return level, notes


if __name__ == "__main__":
    for a in sys.argv[1:]:
        try:
            lvl, n = check(a.strip())
        except Exception as e:  # ağ hatası: riski bilinmiyor say
            lvl, n = "BİLİNMİYOR", [str(e)]
        print(f"{lvl:10} {a}  ->  " + "; ".join(n))
