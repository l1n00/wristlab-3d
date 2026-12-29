/* Linux host adapter for the native_sim SDL backend. */
#include <stdio.h>
#include <string.h>

static void wristlab_present(SDL_Renderer *renderer)
{
    static unsigned char rgba[240*240*4], out[240*240], previous[240*240];
    const SDL_Rect region={0,0,240,240};
    if (SDL_RenderReadPixels(renderer,&region,SDL_PIXELFORMAT_RGBA32,rgba,240*4)==0) {
        for (size_t i=0;i<sizeof out;i++) {
            const unsigned char *p=rgba+i*4;
            out[i]=192|(p[0]>>6)|((p[1]>>6)<<2)|((p[2]>>6)<<4);
        }
        if (memcmp(out,previous,sizeof out)) {
            FILE *f=fopen("system.frame.new","wb");
            if (f) {
                size_t written=fwrite(out,1,sizeof out,f);
                if (fclose(f)==0 && written==sizeof out && rename("system.frame.new","system.frame")==0)
                    memcpy(previous,out,sizeof out);
            }
        }
    }
    SDL_RenderPresent(renderer);
}
#define SDL_RenderPresent wristlab_present
