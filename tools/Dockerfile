FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive SDL_AUDIODRIVER=dummy UNA_SDK=/work/SDK
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential git cmake ninja-build libsdl2-dev libsdl2-image-dev \
    libjpeg-dev libpng-dev ruby ruby-nokogiri python3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /work
