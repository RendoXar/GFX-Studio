# Third-party source and license information — 1.4.0

GFX Studio's application source is licensed under GPL-3.0-only. The Windows portable directory contains the application source in `resources/app/desktop` and `resources/app/engine`; the matching tagged project source and build instructions are available at [v1.4.0](https://github.com/RendoXar/GFX-Studio/tree/v1.4.0). The executable is an unmodified Electron runtime.

## Packaged components (verified Windows x64 build)

| Component | Version | License | Source |
|---|---|---|---|
| Electron | 45.6.2 | MIT + bundled third-party licenses | [Electron v45.6.2](https://github.com/electron/electron/tree/v45.6.2) |
| sharp | 0.35.5 | Apache-2.0 | [sharp v0.35.5](https://github.com/lovell/sharp/tree/v0.35.5) |
| @img/sharp-win32-x64 | 0.35.5 | Apache-2.0 AND LGPL-3.0-or-later | [sharp native package build](https://github.com/lovell/sharp/tree/v0.35.5/npm/win32-x64) |
| @img/colour | 1.1.0 | MIT | [npm package and source link](https://www.npmjs.com/package/@img/colour/v/1.1.0) |
| detect-libc | 2.1.2 | Apache-2.0 | [npm package and source link](https://www.npmjs.com/package/detect-libc/v/2.1.2) |
| semver | 7.8.6 | ISC | [npm package and source link](https://www.npmjs.com/package/semver/v/7.8.6) |

Electron's license and Chromium third-party notice files are distributed in the portable folder. The installed npm packages retain their upstream license files. See also `resources/app/desktop/THIRD-PARTY-NOTICES.md`.

## Native image library sources

Sharp 0.35.5 uses the upstream libvips 8.18.7 build. The precise upstream Windows packaging configuration, versioned dependency source links, patches and build instructions are available from:

- [sharp-libvips v1.3.4](https://github.com/lovell/sharp-libvips/tree/v1.3.4)
- [sharp-libvips third-party notices](https://github.com/lovell/sharp-libvips/blob/v1.3.4/THIRD-PARTY-NOTICES.md)
- [sharp-libvips exact dependency versions](https://github.com/lovell/sharp-libvips/blob/v1.3.4/versions.properties)
- [Windows libvips v8.18.7 build recipes and exact upstream source links](https://github.com/libvips/build-win64-mxe/tree/v8.18.7)
- [libvips v8.18.7 source](https://github.com/libvips/libvips/tree/v8.18.7)

The original upstream native binaries are redistributed without application-specific modifications. The native DLLs and addon are not embedded into a proprietary application executable. Users may inspect, replace or rebuild compatible library components under the applicable license terms. The manual updater's code manifest protects the installed application code; it is not intended to restrict legally permitted modification or debugging of library components. For modified installations, build from source instead of using the standard updater.

The GPLv3 and LGPLv3 texts are included in the repository and release documentation. Upstream projects retain copyright and their own license conditions. See their versioned source and build instructions for the native dependencies.

The RendoXar name and logo identify the official project; the software license does not grant trademark rights or imply endorsement of modified distributions.
