# 🖼️ RENDOXAR HQ // WEBP IMAGE CONVERTER

![Python Version](https://img.shields.io/badge/Python-3.8%2B-ff5500?style=for-the-badge&logo=python&logoColor=white)
![Pillow](https://img.shields.io/badge/Pillow-PIL-00ff00?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-OPERATIONAL-brightgreen?style=for-the-badge)

Ein automatisiertes, hochsicheres Python-CLI-Tool zur Massenkonvertierung von PNG- und JPG-Bildern in extrem komprimierte WebP-Dateien. Speziell entwickelt für die Web-Architektur des **Rendoxar HQ**, um maximale Ladezeiten und minimale Dateigrößen zu garantieren.

---

## ⚡ KEY FEATURES

* **🔒 Verzeichnis-Schutz (Whitelist Security):** Eine fest verdrahtete Pfadprüfung verhindert die versehentliche Ausführung im falschen Systemordner.
* **🗜️ Squoosh-Level Kompression:** Konfiguriert mit `quality=75` und `method=6` (maximaler CPU-Kompressionsaufwand) für minimale Dateigrößen bei hervorragender Bildqualität.
* **👀 Interaktive Batch-Vorschau:** Zeigt die Anzahl der gefundenen Bilder und ein Beispiel der neuen Dateinamen vor dem Start an.
* **🛡️ Fail-Safe Bestätigung:** Erfordert eine explizite manuelle Bestätigung (`j/n`), bevor Dateien konvertiert werden.
* **🚀 Format-Unterstützung:** Verarbeitet automatisch `.png`, `.jpg` und `.jpeg` Dateiendungen.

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
2. **Bilder ablegen:** Kopiere deine `.png` oder `.jpg` Dateien in diesen Ordner.
3. **Konverter starten:**
   ```bash
   python webp.py
   ```
4. **Vorschau prüfen & starten:** Überprüfe die Dateiliste im Terminal und tippe `j` ein, um die Umwandlung zu starten.

---

## ⚙️ TECHNISCHE SPEZIFIKATIONEN

| Parameter | Wert | Beschreibung |
| :--- | :--- | :--- |
| `quality` | `75` | Optimaler Sweetspot zwischen Dateigröße und visueller Qualität. |
| `method` | `6` | Maximaler Kompressionsaufwand (untersucht alle Codierungs-Möglichkeiten). |
| `erlaubter_pfad` | Custom Path | Sicherheits-Sperre zur Vermeidung von Ausführungsfehlern in falschen Ordnern. |

---

## 📜 LIZENZ & CREDITS

Entwickelt von **RENDOXAR** für das **Rendoxar HQ** Ökosystem. All rights reserved.
