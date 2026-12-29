static constexpr uint64_t face41=0xB417DE00F9500A41ULL;
    struct AppDef {const char* name; uint64_t id; bool utility;};
    static constexpr AppDef apps41[]={
        {"Running",0xA12E9F4C8B7D3A65ULL,false},{"Timer",0xA1D74A3F0CFF98D3ULL,true},
        {"Cycling",0xA1B7D4E29C8F105AULL,false},{"Alarm",0xA19C2A7E4F8B6D31ULL,true},
        {"Stopwatch",0xA159B1C005CFD2A5ULL,true},{"Hiking",0xA1F3C92B7E4D8A10ULL,false},
        {"HRMonitor",0xA14B7E9C2F8D6A53ULL,false},{"Treadmill",0xA1D7E4B92C8F6035ULL,false},
        {"Workout",0x1430B92A76961A29ULL,false}};
    std::atomic<uint32_t> generation41{0},owner41{0};
    uint8_t pixels41[240*240]{},temp41[240*240]{};
    uint32_t active41=0;
    bool use41=true;
    int degrees41=18;
    void select41(uint64_t face) {
        use41=face==face41;
        owner41=0;
        sendToGui(B2GEvent::WatchFaceRunning{use41?41u:0u});
    }
    void update41() {
        if(auto f=fopen("/tmp/values","r")){
            int bat,steps,hr,deg;
            if(fscanf(f,"%d%d%d%d",&bat,&steps,&hr,&deg)==4){
                mBatteryLevel=bat; mSteps=steps; mHeartRate=hr; degrees41=deg;
                sendToGui(B2GEvent::BatteryLevel{float(bat)});
                sendToGui(B2GEvent::DailyHealth{mSteps,mFloors,mActivityMinutes,mRestingHeartRate,mAverageHeartRate});
                sendToGui(B2GEvent::HeartRate{mHeartRate});
            }
            fclose(f); unlink("/tmp/values");
        }
        if(active41) {
            if(unlink("/tmp/done")==0) {
                sendToGui(B2GEvent::UserAppStopped{active41});
                active41=0;owner41=0;
            } else if(auto f=fopen("/tmp/app.frame","rb")){
                if(fread(temp41,1,sizeof temp41,f)==sizeof temp41 && (owner41!=active41 || memcmp(temp41,pixels41,sizeof pixels41))){
                    memcpy(pixels41,temp41,sizeof pixels41);
                    ++generation41; owner41=active41;
                }
                fclose(f);
            }
            return;
        }
        if(!use41) return;
        struct Clock {int hour,minute,mday,wday,mon;};
        struct Style {bool is12h,monthFirst;};
        const auto &c=mLocalSettings.clock;
        const Clock t{mTime.tm_hour,mTime.tm_min,mTime.tm_mday,mTime.tm_wday,mTime.tm_mon};
        const Style style{c.format==WatchSettingsLocal::Clock::FMT_12H,c.dateOrder==WatchSettingsLocal::Clock::DATE_MDY};
        auto fill=[this](int x,int y,int w,int h,int tone) {
            for(int j=y;j<y+h;++j) memset(temp41+240*j+x,192+21*tone,w);
        };
        TreDati::render(fill,0,240,t,style,mBatteryLevel,mSteps,static_cast<uint16_t>(mHeartRate),degrees41);
        if(owner41!=41 || memcmp(temp41,pixels41,sizeof pixels41)){
            memcpy(pixels41,temp41,sizeof pixels41);
            ++generation41; owner41=41;
        }
    }
    static void icon41(uint8_t *dst,const char* name,int size){
        char file[128];
        snprintf(file,sizeof file,"/out/icons/%s%d.png",name,size);
        png_image img{};img.version=PNG_IMAGE_VERSION;
        if(!png_image_begin_read_from_file(&img,file))return;
        if(img.width!=unsigned(size)||img.height!=unsigned(size)){png_image_free(&img);return;}
        img.format=PNG_FORMAT_RGBA;
        uint8_t data[60*60*4];
        if(png_image_finish_read(&img,nullptr,data,0,nullptr)){
            for(int i=0;i<size*size;++i){
                auto p=data+4*i;
                dst[i]=(p[0]>>6)|((p[1]>>6)<<2)|((p[2]>>6)<<4)|(p[3]&192);
            }
        }
        png_image_free(&img);
    }
