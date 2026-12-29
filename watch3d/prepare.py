from pathlib import Path
import shutil
import sys
gui=Path('Software/App/TouchGFX-GUI')
p=gui/'simulator/Backend.hpp'
original=Path('/work/backend.orig')
if not original.exists(): shutil.copyfile(p,original)
s=original.read_text()
s='#include <unistd.h>\n#include <png.h>\n#include "TreDati.hpp"\n'+s
s=s.replace('    Backend()\n','    #include "/lab/bridge.inc"\n    Backend()\n')
s=s.replace('        updGps();','        update41();\n        updGps();')
s=s.replace('mDeviceInfo.swVersion = "1.0.23";','mDeviceInfo.swVersion = "1.9.0-it1";')
s=s.replace('mBatteryLevel = 73','mBatteryLevel = 80').replace('mSteps = 5000','mSteps = 8420').replace('mHeartRate = 83.1f','mHeartRate = 68.f')
s=s.replace('        // Initial setup','''        mLocalSettings.watchfaceAppId=face41;
        sendToGui(B2GEvent::AppSurfaceConfig{AppSurfaceInfo{pixels41,240,240,&generation41,&owner41}});
        select41(face41);
        // Initial setup''')
s=s.replace('        // Final','        update41();\n        // Final')
s=s.replace('mApps { 6 }','mApps { 9 }')
s=s[:s.index('            mApps[i].type =')] + '''            const auto &def=apps41[i];
            mApps[i].type=def.utility?App::Type::kUtility:App::Type::kActivity;
            mApps[i].pidService=100+i; mApps[i].pidGUI=200+i;
            mApps[i].appId=def.id;
            snprintf(mApps[i].name,App::kNameLen,"%s",def.name);
            mAppIcons[i].appId=def.id;
            icon41(mAppIcons[i].icon.data(),def.name,60);
            icon41(mAppIcons[i].smallIcon.data(),def.name,30);
        }

''' + s[s.index('        // Glances\n        for (uint32_t i = 0; i < skGlancesCount;'):]
s=s[:s.index('                    if (value.type == App::Type::kActivity)')] + '''                    rsp.list=std::make_shared<std::vector<App::Item>>();
                    for(const auto& item:mApps) if(item.type==value.type) rsp.list->push_back(item);
                    sendToGui(rsp);
                } else if constexpr (std::is_same_v<T,G2BEvent::UserAppIdsReq>){
                    auto ids=std::make_shared<std::vector<uint64_t>>();
                    if(value.type==App::Type::kClockface) ids->push_back(face41);
                    sendToGui(B2GEvent::UserAppIds{value.type,ids});
                } else if constexpr (std::is_same_v<T,G2BEvent::WatchFacePreview>){
                    select41(value.showAppId);
                } else if constexpr (std::is_same_v<T,G2BEvent::WatchFacePreviewEnd>){
                    select41(value.keepAppId);
''' + s[s.index('                } else if constexpr (std::is_same_v<T, G2BEvent::UserAppIconWindow>'):]
s=s.replace('                        sendToGui(B2GEvent::UserAppStartReq{ item->pidGUI,','''                        active41=item->pidGUI;
                        unlink("app.frame");
                        if(auto f=fopen("start.tmp","w")){
                            fprintf(f,"%s",apps41[active41-200].name);fclose(f);
                            rename("start.tmp","start");
                        }
                        sendToGui(B2GEvent::UserAppStartReq{ item->pidGUI,''')
if sys.argv[1]=='stock':
    # Keep the built-in kernel face and the original city names.
    s=s.replace('1.9.0-it1','1.9.0').replace('watchfaceAppId=face41','watchfaceAppId=0')
    s=s.replace('select41(face41);','select41(0);')
    s=s.replace('if(value.type==App::Type::kClockface) ids->push_back(face41);','')
assert 'select41(' in s and 'update41();' in s and 'active41=item' in s
p.write_text(s)
icons=Path('/out/icons')
icons.mkdir(exist_ok=True)
for path in Path('SDK/Examples/Apps').glob('*/Resources/icon_*x*.png'):
    size=path.name.split('_')[1].split('x')[0]
    shutil.copyfile(path,icons/(path.parents[1].name+size+'.png'))
