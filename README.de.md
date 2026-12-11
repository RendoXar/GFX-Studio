<div align="center">

<img src="docs/banner.svg" alt="RENDOXAR // GFX STUDIO" width="100%">

[English](README.md) · [Deutsch](README.de.md)

**Deine Bilder. Deine Kontrolle.**

Eine eigenständige Desktop-Anwendung zur lokalen Bildkonvertierung, Größenanpassung, visuellen Zuschnittwahl und Mehrfachausgabe. Keine Cloud, keine Konten, keine Telemetrie.

[Downloads / Releases](https://github.com/RendoXar/GFX-Studio/releases) · [Versionshistorie](CHANGELOG.md)

</div>

## Vorschau

![GFX Studio 1.4.0 — englische Oberfläche mit visuellem Zuschnitt](docs/screenshot.webp)

*Echte Electron-Oberfläche aus dem Windows-Testlauf mit synthetischem Motiv und Demo-Pfaden.*

## Funktionen

| Funktion | Beschreibung |
|---|---|
| Visueller Zuschnitt | Rahmen mit festem Zielseitenverhältnis direkt im Original verschieben. Tatsächlich kodierte Ausgabe in der Vorschau vergleichen. |
| Ausgabeprofile | Bis zu 20 Varianten je Original, genaue Pixelmaße, Seitenverhältnis-Sperre, Qualität und Format. |
| Formate | Statische JPEG-, PNG-, WebP-, AVIF-, TIFF- und GIF-Dateien lesen; WebP, JPEG, PNG und AVIF ausgeben. |
| Größenanpassung | Proportional, exakter Zuschnitt, einfarbige Auffüllung oder adaptiver dunkler Bildhintergrund. Keine KI, keine standardmäßige Hochskalierung. |
| Metadaten | Übliche eingebettete Metadaten vor/nach der Kodierung vergleichen; Übernahme optional, standardmäßig aus. |
| Stapelverarbeitung | Kollisionssichere Motivordner, geprüfte Ausgaben, optional byteidentisches Originalarchiv. |
| Portable Anwendung | Windows x64, Deutsch/Englisch, gespeicherte Vorlagen und manuell ausgelöste Updates. |

## Installation

Vollständiges Windows-x64-ZIP aus den [Releases](https://github.com/RendoXar/GFX-Studio/releases) herunterladen, sobald ein Release-Paket verfügbar ist. Den gesamten Ordner entpacken und `RendoXar GFX Studio.exe` ausführen. Kein Installer nötig. Die EXE ist nicht digital signiert; Download und Herausgeber prüfen.

Ab v1.3.0: Anwendung schließen und `Update.cmd` neben der EXE starten. Git und Node.js ≥22 werden für reine Code-Updates benötigt. Der Updater prüft Git-Dateihashes, Installationsnachweis, Syntax und unveränderte native Abhängigkeiten. Bei einem fehlgeschlagenen Dateiaustausch wird der vorherige Stand zurückgeholt. Bei geändertem Runtime-Vertrag ist ein neues vollständiges Paket nötig. Originale, Exporte und AppData-Einstellungen bleiben unverändert. Kein Auto-Update. Bei einem späteren Startfehler das vorige vollständige Paket erneut installieren.

### Quellcode starten

```powershell
git clone https://github.com/RendoXar/GFX-Studio.git
cd GFX-Studio
npm install --include=optional
npm run check
npm test
npm start
npm run build:win
```

Node.js ≥22 und Git erforderlich. Alternativ `Start.cmd` im Git-Checkout verwenden. Der portable Build liegt unter `release/`; der gesamte Programmordner muss erhalten bleiben.

## Arbeitsweise

Bilder hinzufügen, Arbeitsordner und Ausgabeprofile auswählen, Ausschnitt direkt am Original bestimmen, Vorschau vergleichen und Konvertierung starten.

```text
Arbeitsordner/
  01 - Originals/
    northbound/
      northbound-original.png
  02 - Export/
    northbound/
      northbound-home-960x499.webp
      northbound-filmcover-800x1200.webp
```

Originale werden nur nach ausdrücklicher Bestätigung und erfolgreicher Prüfung sämtlicher Ausgaben sowie der byteidentischen Archivkopie verschoben. Bei Namenskollisionen werden Versionssuffixe vergeben. Keine Überschreibung. Dateinamen enthalten die tatsächlichen Ausgabemaße.

## Datenschutz und Grenzen

Die Bildverarbeitung und Profile bleiben lokal. Renderer mit Sandbox und Context Isolation, gesperrte Web-Navigation und Netzwerkzugriffe der Oberfläche. Der manuell gestartete Updater benötigt Internet. Die externen Links der README sind keine Programmdienste.

Erkannt werden übliche EXIF-, GPS-, XMP-, IPTC-, Text-, Software-/Prompt-, ICC- und einige Herkunftscontainer-Hinweise. Keine C2PA-Signaturprüfung, KI-Erkennung, pixelbasierte Wasserzeichenerkennung oder Garantie einer vollständigen Entfernung aller denkbaren Identifikatoren. Beim adaptiven Hintergrund kann die Metadatenübernahme nicht verfügbar sein. Zu kleine Originale erfordern für exakten Zuschnitt kleinere Zielmaße oder ausdrücklich erlaubte Hochskalierung.

Grenzen: statische Einzelbilder, max. 64 MiB/80 MP je Eingabe, 12.000 px je Ausgabeseite/80 MP, 1.000 Bilder und 20 Profile je Auftrag.

## Technik, Lizenz und Sicherheit

Electron · Node.js · Sharp/libvips. Eigenständiges Programm ohne Abhängigkeit von RendoXar HQ.

Der eigene Quellcode steht unter [GNU GPL v3.0 only](LICENSE). Drittanbieterkomponenten behalten ihre eigenen Lizenzen ([Hinweise](desktop/THIRD-PARTY-NOTICES.md), [Quellcode- und Lizenzinformationen](THIRD-PARTY-SOURCES.md)). Die Namens- und Markenidentität berechtigt nicht dazu, Forks als offizielle RendoXar-Produkte auszugeben.

Sicherheitsmeldungen: [SECURITY.md](SECURITY.md). Versionshistorie: [CHANGELOG.md](CHANGELOG.md).

<div align="center">

**RENDOXAR // DESKTOP STUDIO**

</div>
