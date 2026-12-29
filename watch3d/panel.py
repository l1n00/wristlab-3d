from pathlib import Path
import sys
path=Path(sys.argv[1])/'framework/source/platform/hal/simulator/sdl2/HALSDL2.cpp'
s=path.read_text()
if 'labPresent(' not in s:
    assert 'bool HALSDL2::sampleKey(uint8_t& key)\n{' in s
    s=s.replace('SDL_RenderPresent(simulatorRenderer);','labPresent(simulatorRenderer);').replace('bool HALSDL2::sampleKey(uint8_t& key)\n{','bool HALSDL2::sampleKey(uint8_t& key)\n{\n    if (labKey(key)) return true;')
    path.write_text('#include "/lab/panel.hpp"\n'+s)
