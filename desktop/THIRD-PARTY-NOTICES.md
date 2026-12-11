# Licensing and third-party components

GFX Studio's own source code is licensed under GNU GPL version 3 only (GPL-3.0-only). See LICENSE.txt in this directory and LICENSE at the source repository root. The RendoXar name and branding are not licensed as trademarks or official product identity by this grant. Third-party components retain their own licenses.

Source and build instructions: https://github.com/RendoXar/GFX-Studio

- Electron 45.6.2: MIT; bundled Chromium and other third-party notices are provided by the Electron distribution (LICENSE and LICENSES.chromium.html).
- Sharp 0.35.5: Apache-2.0; source https://github.com/lovell/sharp/tree/v0.35.5
- Prebuilt libvips and its dependencies: separate licenses including LGPL; source/build configuration https://github.com/lovell/sharp-libvips/releases/tag/v1.3.4

Retain license files in the installed dependency tree. This notice does not replace the individual upstream license terms. The project's JavaScript source is directly present in the portable distribution. For release builds, the matching tagged source and build instructions must be available; review the native dependency license/source obligations before publishing binaries.
