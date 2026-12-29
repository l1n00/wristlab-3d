#ifndef TREDATI_HPP
#define TREDATI_HPP
#include <cstdint>

namespace TreDati {
#include "Artwork.inc"

inline int code(char c)
{
    if (c >= '0' && c <= '9') return c-'0';
    if (c >= 'A' && c <= 'Z') return 10+c-'A';
    return c=='%' ? 36 : c==':' ? 37 : c=='-' ? 38 : 39; // '*' is the degree glyph
}

inline char* number(char* out, unsigned n, unsigned digits = 1)
{
    if (n >= 10 || digits > 1) out = number(out, n/10, digits > 1 ? digits-1 : 1);
    *out++ = char('0'+n%10);
    *out = 0;
    return out;
}

// Dimensions are rounded once at the grid edges. Small text stays crisp even at 240 px.
template<class Paint>
void text(Paint& paint, const char* s, int cx, int cy, int width, int height, int color, int gap=0)
{
    int cols = -1;
    for (auto p=s; *p; ++p) cols += *p==' ' ? 4 : *p==':' ? 2 : *p=='*' ? 4 : 6;
    if (cols <= 0) return;
    auto x = [&](int i){ return cx-width/2+(i*width+cols/2)/cols; };
    auto y = [&](int i){ return cy-height/2+(i*height+3)/7; };
    int pos=0;
    while (*s) {
        char c=*s++;
        if (c==' ') { pos+=4; continue; }
        const int size=c==':' ? 1 : c=='*' ? 3 : 5;
        auto bits=glyphs[code(c)];
        for(int j=0;j<7;++j) {
            for(int i=0;i<size;++i) {
                if (!(bits[j] & (1<<(size-1-i)))) continue;
                int a=i;
                while (!gap && i+1<size && (bits[j] & (1<<(size-2-i)))) ++i;
                paint(x(pos+a),y(j),x(pos+i+1)-x(pos+a)-gap,y(j+1)-y(j)-gap,color);
            }
        }
        pos += size+1;
    }
}

template<class Paint, class Clock, class Style>
void render(Paint& paint, int top, int bottom, const Clock& t, const Style& style,
            uint8_t level, uint32_t steps, uint16_t bpm, int temperature)
{
    constexpr const char* days[]={"DOM","LUN","MAR","MER","GIO","VEN","SAB"};
    constexpr const char* months[]={"GEN","FEB","MAR","APR","MAG","GIU","LUG","AGO","SET","OTT","NOV","DIC"};
    char buf[18]{};
    paint(0,top,240,bottom-top,3);
    if (top < 36 && bottom > 18) {
        const int shift=level==100 ? -4 : 0;
        paint(93+shift,22,17,10,0);
        paint(95+shift,24,13,6,3);
        paint(110+shift,25,2,4,0);
        if (level<=100) {
            if(level) paint(96+shift,25,1+(level*10+50)/100,4,0);
            *number(buf,level)='%';
        } else {
            buf[0]=buf[1]='-'; buf[2]='%';
        }
        text(paint,buf,129,27,level==100 ? 32 : level<10 ? 16 : 24,10,0);
    }
    if (top<135 && bottom>39) {
        paint(49,43,142,20,0);
        int start=style.is12h ? 107 : 120;
        char day[3]{};
        number(day,t.mday%100,2);
        text(paint,days[t.wday%7],start-29,53,25,10,3);
        text(paint,day,start+(style.monthFirst ? 33 : 0),53,16,10,3);
        text(paint,months[t.mon%12],start+(style.monthFirst ? 3 : 29),53,25,10,3);
        if(style.is12h) text(paint,t.hour>=12 ? "PM" : "AM",164,53,16,10,3);
        unsigned hour=style.is12h ? (t.hour+11)%12+1 : t.hour;
        char digits[6]{};
        number(digits,hour,2);
        digits[2]=':';
        number(digits+3,t.minute,2);
        text(paint,digits,digits[0]=='1'?116:120,102,190,54,0,1);
    }
    if (top<166 && bottom>139) {
        paint(24,141,192,2,0);
        text(paint,"PASSI",58,159,37,9,0);
        text(paint,"BPM",120,159,22,9,0);
        text(paint,"TEMP",182,159,29,9,0);
    }
    if (top<189 && bottom>168) {
        char value[14]{};
        if (steps==UINT32_MAX) text(paint,"--",58,179,22,14,0);
        else {
            // Reserve enough room for five/six digits without crossing the adjacent field.
            auto count=number(value,steps>999999 ? 999999 : steps)-value;
            text(paint,value,58,179,int(count)*12-2,14,0);
        }
        if (bpm && bpm<=999) {
            auto count=number(value,bpm)-value;
            text(paint,value,120,179,int(count)*12-2,14,0);
        } else text(paint,"--",120,179,22,14,0);
        if (temperature>=-99 && temperature<=99) {
            char* p=value;
            if(temperature<0) *p++='-';
            p=number(p,temperature<0 ? -temperature : temperature);
            *p='*'; p[1]=0;
            text(paint,value,182,179,int(p-value)*12+6,14,0);
        } else text(paint,"--",182,179,22,14,0);
    }
    if (bottom>192) {
        for(const auto& r:mountains)
            if(r.y>=top && r.y<bottom) paint(r.x,r.y,r.w,1,r.tone);
    }
}
}
#endif
