#!/bin/bash
set -eo pipefail
export UNA_SDK=/work/SDK
mkdir -p "$UNA_SDK" /out/apps
tar xf /src/sdk.tar -C "$UNA_SDK"
python3 /lab/panel.py "$UNA_SDK/ThirdParty/touchgfx"
for app in Running Timer Stopwatch Alarm Cycling Hiking HRMonitor Treadmill Workout; do
    echo "$app"
    cd "$UNA_SDK/Examples/Apps/$app/Software/Apps/TouchGFX-GUI"
    make -f simulator/gcc/Makefile -j6 > "/out/$app.log" 2>&1 || { tail -12 "/out/$app.log"; exit 1; }
    cp build/bin/simulator.out "/out/apps/$app"
done
