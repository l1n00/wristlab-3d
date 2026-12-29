#pragma once
#include <SDL2/SDL.h>
#include <fcntl.h>
#include <unistd.h>
#include <cstdio>
#include <cstdlib>
#include <cstring>

// Linux simulator only. One ABGR2222 byte per display pixel, committed atomically.
static void labPresent(SDL_Renderer *renderer) {
    static uint8_t rgba[240*240*4], out[240*240], last[240*240];
    const SDL_Rect region{0,0,240,240};
    if (!SDL_RenderReadPixels(renderer,&region,SDL_PIXELFORMAT_RGBA32,rgba,240*4)) {
        for (int i=0;i<240*240;i++) {
            const auto *p=rgba+4*i;
            out[i]=192|(p[0]>>6)|((p[1]>>6)<<2)|((p[2]>>6)<<4);
        }
        if (memcmp(out,last,sizeof out)) {
            const char *path=getenv("UNA_OUT");
            char tmp[90];
            snprintf(tmp,sizeof tmp,"%s.tmp",path);
            if(auto f=fopen(tmp,"wb")){
                fwrite(out,1,sizeof out,f); fclose(f);
                rename(tmp,path); memcpy(last,out,sizeof out);
            }
        }
    }
    SDL_RenderPresent(renderer);
}
static bool labKey(uint8_t& key) {
    static int fd=open(getenv("UNA_KEYS"),O_RDWR|O_NONBLOCK);
    return read(fd,&key,1)==1;
}
