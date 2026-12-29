#!/bin/bash
set -eo pipefail
cd /work
tar xf /src/kernel.tar
mkdir -p SDK
tar xf /src/sdk.tar -C SDK
git apply /custom/kernel.patch
python3 /lab/panel.py Software/App/TouchGFX-GUI/touchgfx
python3 /lab/prepare.py
cmake -G Ninja -S /lab -B /work/b
ninja -C /work/b -j6 > /out/build.log 2>&1 || { tail -30 /out/build.log; exit 1; }
cp /work/b/una /out/una
