FROM ubuntu:24.04 AS builder
ENV DEBIAN_FRONTEND=noninteractive ZEPHYR_TOOLCHAIN_VARIANT=host ZEPHYR_BASE=/src/zephyr PATH=/opt/z/bin:$PATH
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates curl cmake ninja-build python3-venv python3-dev build-essential device-tree-compiler libsdl2-dev pkg-config file xz-utils && rm -rf /var/lib/apt/lists/*
WORKDIR /src
RUN python3 -m venv /opt/z && pip install --no-cache-dir west
RUN mkdir zephyr && curl --fail -L --retry 3 https://codeload.github.com/zephyrproject-rtos/zephyr/tar.gz/41d10b59730406bbab4ca9f1fbbe9e96aafb4966 | tar -xz --strip-components=1 -C zephyr
RUN pip install --no-cache-dir -r zephyr/scripts/requirements-base.txt
RUN mkdir lvgl && curl --fail -L --retry 3 https://codeload.github.com/zephyrproject-rtos/lvgl/tar.gz/c9ffd4692de246eb911c7ba49b78a331b2c63c74 | tar -xz --strip-components=1 -C lvgl
RUN mkdir una && curl --fail -L --retry 3 https://codeload.github.com/ast/una/tar.gz/7394a2dafb7838241e4d41b81f069d4f02719988 | tar -xz --strip-components=3 -C una --wildcards '*/zephyr/una/*'
COPY display.h /src/display.h
RUN sed -i '/^#include <SDL.h>/a #include "/src/display.h"' zephyr/drivers/display/display_sdl_bottom.c
RUN cmake -GNinja -S una/app -B build -DBOARD=native_sim/native/64 -DZEPHYR_MODULES="/src/una;/src/lvgl" && ninja -C build -j6
FROM scratch
COPY --from=builder /src/build/zephyr/zephyr.exe /zephyr
