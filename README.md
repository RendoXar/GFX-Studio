<div align="center">

<img src="docs/banner.svg" alt="RENDOXAR // GFX STUDIO — Convert. Resize. Organize." width="100%">

[English](README.md) · [Deutsch](README.de.md)

![Windows x64](https://img.shields.io/badge/Windows-x64-315c70?style=flat-square) ![GPLv3](https://img.shields.io/badge/License-GPLv3-7960a3?style=flat-square) ![Electron](https://img.shields.io/badge/Electron-45.6.2-315c70?style=flat-square) ![Sharp](https://img.shields.io/badge/Sharp-0.35.5-315c70?style=flat-square)

**Your images. Your control.**

A focused, local desktop studio for image conversion, resizing, visual cropping and multi-profile exports. No cloud, no account, no telemetry.

[Download / Releases](https://github.com/RendoXar/GFX-Studio/releases) · [Features](#features) · [Getting started](#getting-started) · [Changelog](CHANGELOG.md)

</div>

## Preview

![GFX Studio 1.4.0 — English interface with visual cropping](docs/screenshot.webp)

*Actual Electron renderer captured during the Windows test run, with synthetic artwork and demo paths.*

## Features

| | |
|---|---|
| **Visual crop** | Move a fixed-aspect-ratio crop frame directly on the original. Preview the actual encoded output. |
| **Multiple output profiles** | Export up to 20 variants from each original; exact dimensions, aspect lock, quality and format controls. |
| **Format conversion** | Read supported static JPEG, PNG, WebP, AVIF, TIFF and GIF. Export WebP, JPEG, PNG and AVIF. |
| **Flexible resizing** | Fit proportionally, crop, pad with a color or use a dark, blurred adaptive background. No AI or default upscaling. |
| **Metadata control** | Compare common embedded metadata before and after encoding. Metadata retention is optional and disabled by default. |
| **Safe batch workflow** | Collision-safe motif folders, verified outputs and optional byte-identical original archive. |
| **Portable & bilingual** | Windows x64, German/English UI, saved presets, manually initiated code-only updates. |

## Getting started

### Portable Windows application

Download the full Windows x64 ZIP from [Releases](https://github.com/RendoXar/GFX-Studio/releases) when a release package is available. Extract the entire folder and run `RendoXar GFX Studio.exe`. No installer is required. The executable is unsigned; verify the download and publisher before running it.

Select a workspace, add images or folders, choose output profiles, adjust the crop on the original and compare the preview. Start conversion only when the output meets your expectations.

### Manual updates

Close the app and run `Update.cmd` beside the executable (portable v1.3.0 or later). Git and Node.js 22+ are required for code-only updates. The updater retrieves the current **main** branch, checks Git hashes and the installed code manifest, rejects native dependency changes, validates syntax and swaps the application code with rollback on installation failure. It does not update automatically or modify your images, exports or AppData settings. A new complete package is needed when the runtime contract changes. For a subsequent launch failure, reinstall the previous complete package.

### Build from source

```powershell
git clone https://github.com/RendoXar/GFX-Studio.git
cd GFX-Studio
npm install --include=optional
npm run check
npm test
npm start
# Build the complete portable Windows x64 folder:
npm run build:win
```

Node.js 22+ and Git are required. The Windows build is placed in `release/`. Keep the entire packaged directory. `Start.cmd` is available for source checkouts.

## Your workflow

```text
Workspace/
  01 - Originals/
    northbound/
      northbound-original.png
  02 - Export/
    northbound/
      northbound-home-960x499.webp
      northbound-filmcover-800x1200.webp
```

The optional archive is byte-identical to the source. Moving originals is disabled by default and requires explicit confirmation per job. Only after every output and the archive copy are verified is the source removed. Name collisions receive a version suffix; existing files are not overwritten. The output filenames contain actual dimensions.

## Privacy and limitations

Image processing and profile settings are local. The renderer is sandboxed with context isolation and blocked web navigation/network requests. The explicit updater requires internet access; external GitHub and badge links in this README are not application services.

Metadata inspection detects common EXIF, GPS, XMP, IPTC, text, software/prompt and ICC indicators, plus some provenance-container hints. It does not verify C2PA signatures, infer AI authorship, detect pixel watermarks or guarantee removal of every possible embedded identifier. An adaptive background may require disabling metadata retention. Exact crops may require a smaller target or explicitly allowed upscaling.

Limits: single-frame images; up to 64 MiB/80 MP per input, 12,000 px per output edge/80 MP, 1,000 inputs per batch and 20 profiles.

## Technology

Electron · Node.js · Sharp/libvips. No image-processing service or AI model. The project is standalone and independent of RendoXar HQ.

## License and security

The project's own source code is licensed under [GNU GPL v3.0 only](LICENSE). Third-party components retain their own licenses; see [third-party notices](desktop/THIRD-PARTY-NOTICES.md) and [versioned dependency source information](THIRD-PARTY-SOURCES.md). The RendoXar name and branding do not grant permission to present forks as official RendoXar products.

See [SECURITY.md](SECURITY.md) for reporting security issues and [CHANGELOG.md](CHANGELOG.md) for release history.

<div align="center">

**RENDOXAR // DESKTOP STUDIO**

</div>
