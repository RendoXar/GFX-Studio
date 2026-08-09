# 🖼️ RENDOXAR HQ // WEBP CONVERTER V3 MASTER

![Python Version](https://img.shields.io/badge/Python-3.8%2B-ff5500?style=for-the-badge&logo=python&logoColor=white)
![Multi-Core](https://img.shields.io/badge/Multi--Threading-ACTIVE-00ff00?style=for-the-badge)
![Pillow](https://img.shields.io/badge/Pillow-PIL-00ff00?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-OPERATIONAL-brightgreen?style=for-the-badge)

Ein hochgerüstetes, multi-threaded Python-CLI-Tool zur Hochgeschwindigkeits-Massenkonvertierung von PNG- und JPG-Bildern in Squoosh-komprimierte WebP-Dateien. Speziell entwickelt für die High-Performance Web-Architektur des **Rendoxar HQ**.

---

## ⚡ KEY FEATURES (V3 MASTER EDITION)

* **🚀 Multi-Core Hyper-Speed:** Nutzt über `ThreadPoolExecutor` alle verfügbaren CPU-Kerne gleichzeitig.
* **⌨️ Instant-Keys (Windows Native):** Reagiert über `msvcrt` in der gleichen Millisekunde auf Tastendruck (`j`, `n`, `1`, `2`, `3`) – **kein Enter-Drücken erforderlich**.
* **🎛️ 3 Kompressions-Profile:** Wähle flexibel zwischen Web-Standard (75%), High-Quality (90%) oder Extrem-Kompression (50%).
* **📁 Rekursiver Subfolder-Scan:** Auf Wunsch werden alle Unterordner durchsucht, konvertiert und die Pfadstruktur exakt gespiegelt.
* **📊 Live-Telemetrie & Ersparnis-Report:** Berechnet am Ende der Konvertierung die genaue Zeit, den gesparten Speicherplatz in MB und die prozentuale Ersparnis.
* **🔒 Whitelist Directory Guard:** Eine fest verdrahtete Pfadprüfung verhindert die versehentliche Ausführung im falschen Systemordner.
* **🎨 Pillow Color-Space Safety:** Automatisches Handling von RGBA-, Palette- und CMYK-Farbräumen verhindert Konvertierungsabbrüche.
* **🧹 Autonomes Aufräum-Protokoll:** Optionale Bestätigung zum automatischen Löschen der alten PNG/JPG-Originale nach Erfolg.

---

## 🛠️ INSTALLATION & ANFORDERUNGEN

### 1. Voraussetzungen
* Python 3.8 oder höher muss auf dem System installiert sein.

### 2. Abhängigkeiten installieren
Das Tool nutzt die **Pillow** (PIL) Bildverarbeitungs-Bibliothek. Installiere sie einfach über das Terminal:

```bash
pip install Pillow
```

---

## 🚀 BEDIENUNG (HOW TO USE)

1. **Ziel-Pfad anpassen:** Öffne `webp.py` und trage deinen gewünschten Arbeitsordner ein:
   ```python
   erlaubter_pfad = r"e:\007 python scripte\1- bilder umwandeln"
   ```
2. **Bilder ablegen:** Kopiere deine `.png` oder `.jpg` Dateien (oder Ordner) in diesen Pfad.
3. **Konverter starten:**
   ```bash
   python webp.py
   ```
4. **Tastatur-Steuerung:**
   * `[?] Unterordner durchsuchen?` -> `j` oder `n` drücken.
   * `[?] Profil wählen:` -> `1` (75%), `2` (90%) oder `3` (50%) drücken.
   * `[?] Umwandlung starten?` -> `j` drücken.
   * `[?] Originale löschen?` -> `j` oder `n` drücken.

---

## ⚙️ KOMPRESSIONS-PROFILE

| Profil | Qualität | Einsatzzweck |
| :--- | :--- | :--- |
| **[1] Web-Standard** | `75%` | Empfohlener Sweetspot für Rendoxar HQ (Minimale Bytes, top Optik). |
| **[2] High-Quality** | `90%` | Für hochauflösende 4K-Artworks, Photoshop-Renderings & Game-Shots. |
| **[3] Extrem** | `50%` | Maximale Speicherplatz-Reduzierung für riesige Bildmengen. |

---

## 📜 LIZENZ & CREDITS

Entwickelt von **RendoXar** für das **Rendoxar HQ** Ökosystem. All rights reserved.
