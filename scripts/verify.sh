#!/usr/bin/env bash
# Offscreen wallpaper checks: real pixels and real settings pages. Exits non-zero on failure.
set -euo pipefail
cd "$(dirname "$0")/.."
runner=$(command -v qmltestrunner || echo /usr/lib/qt6/bin/qmltestrunner)
# OpenGL so that the shader flame is really drawn.
# The sprite test reads the shipped files.
QML_XHR_ALLOW_FILE_READ=1 QSG_RHI_BACKEND=opengl QT_QUICK_BACKEND=rhi QT_QPA_PLATFORM=offscreen timeout 300 "$runner" -input tests/wallpaper
