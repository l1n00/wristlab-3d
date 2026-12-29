#pragma once
#include <ctime>
#include <chrono>
#include <cstdio>
#include <cstring>
inline uint64_t GetTickCount64() {return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now().time_since_epoch()).count();}
inline uint32_t GetTickCount() {return GetTickCount64();}
inline int localtime_s(tm* res,const time_t* t) {return localtime_r(t,res)?0:1;}
template<size_t N, class... Args> int sprintf_s(char (&b)[N],const char* fmt,Args...args) {return snprintf(b,N,fmt,args...);}
