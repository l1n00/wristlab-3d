# WristLab 3D

A local simulator for UNA Watch development. The browser presents the native desktop build of the TouchGFX system UI on a Three.js model. The lab controls are in Italian and the watch menus are in English.

Install Git, Node.js 20+ with npm and Docker with Linux amd64 support. Start Docker, then run the following in a terminal.

```sh
git clone https://github.com/l1n00/wristlab-3d.git
cd wristlab-3d
npm start
```

The first run downloads pinned dependencies and compiles the desktop UI and nine SDK apps. Allow several minutes. Open [localhost](http://127.0.0.1:8041/) in a WebGL 2 browser. Use `npm stop` to stop the server. To select a different local port, set `WRISTLAB_PORT` before starting and testing.

Drag the model to rotate it and scroll to zoom. Click a case button or press **1** for up, **2** for down, **3** to select, and **4** to go back. From face 41 try **3 → 3** to open Running and **4 → 4** to return. Sliders control simulated watch face data. SDK apps have separate mock services.

Run `npm test` after setup to check the strap. With the server running, `npm run test:apps` resets the session and checks app launch. After editing native code, run `npm run build` followed by `npm start`.

This is a desktop development aid. It does not execute ARM firmware, connect to a real watch or reproduce radio, sensor and power behavior. Some widgets are placeholders. See [attribution and dependency terms](../NOTICE.md). This project is independent of UNA Watch Ltd.
