#!/bin/bash
set -eo pipefail
cd /work
tar xf /src/kernel.tar
mkdir -p SDK
tar xf /src/sdk.tar -C SDK
python3 /lab/panel.py Software/App/TouchGFX-GUI/touchgfx
python3 /lab/prepare.py stock
cmake -G Ninja -S /lab -B /work/b
echo "Building UNA 1.9.0 with the built-in watch face"
ninja -C /work/b -j6 > /out/stock.log 2>&1 || { tail -30 /out/stock.log; exit 1; }
cp /work/b/una /out/stock.new
git apply /custom/kernel.patch
python3 /lab/prepare.py custom
echo "Building UNA 1.9.0-it1 with Tre dati 41"
ninja -C /work/b -j6 > /out/build.log 2>&1 || { tail -30 /out/build.log; exit 1; }
cp /work/b/una /out/una.new
mv /out/una.new /out/una
mv /out/stock.new /out/stock
