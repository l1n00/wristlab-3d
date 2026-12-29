# Componenti e attribuzioni

WristLab 3D è un progetto indipendente compatibile con UNA Watch. I nomi UNA e UNA Watch appartengono a UNA Watch Ltd. [Nota sul marchio](https://github.com/UNAWatch/una-sdk/blob/sdk-v1.9.0/TRADEMARK.md).

## Modello meccanico

Cassa, ghiera, fondello e pulsanti derivano dai [file STEP di UNA Watch Ltd](https://github.com/UNAWatch/una-hardware/tree/21fafbe3b2a4a6c9ee95969121550c8081ce4b93/una-watch/mechanical), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I componenti sono triangolati in locale, orientati, assemblati e dotati di materiali. Abbiamo aggiunto scritte, viti, display e cinturino. Le immagini in `docs/` mostrano questo adattamento.

## Sorgenti e componenti esterni

- Il profilo Zephyr compila in locale [UNA Watch on Zephyr di ast](https://github.com/ast/una/tree/7394a2dafb7838241e4d41b81f069d4f02719988), [Zephyr RTOS 4.5.0](https://github.com/zephyrproject-rtos/zephyr/tree/41d10b59730406bbab4ca9f1fbbe9e96aafb4966) e [LVGL](https://github.com/zephyrproject-rtos/lvgl/tree/c9ffd4692de246eb911c7ba49b78a331b2c63c74). Il [Dockerfile](watch3d/zephyr/Dockerfile) integra nella copia temporanea del driver SDL un adattatore per leggere il display. Il codice e i binari di questi progetti restano esterni alla repository. Consulta gli avvisi dei rispettivi autori prima di ridistribuirli.

- [Kernel 1.9.0](https://github.com/UNAWatch/una-kernel-public/tree/v1.9.0) e [SDK 1.9.0](https://github.com/UNAWatch/una-sdk/tree/sdk-v1.9.0). Per le porzioni di codice UNA e le modifiche relative si conserva la [licenza MIT di UNA Watch Ltd](notices/UNA-MIT.txt).
- Le dipendenze del [kernel](https://github.com/UNAWatch/una-kernel-public/blob/v1.9.0/THIRD-PARTY-LICENSES.md) e dell’[SDK](https://github.com/UNAWatch/una-sdk/blob/sdk-v1.9.0/THIRD-PARTY-LICENSES.md) mantengono le condizioni dei rispettivi titolari. Il simulatore è destinato allo sviluppo per il dispositivo STM32. Consultare in particolare [TouchGFX e SLA0048](https://github.com/UNAWatch/una-sdk/blob/sdk-v1.9.0/ThirdParty/touchgfx/LICENSE.txt).
- [Three.js](https://github.com/mrdoob/three.js/tree/r180) e [occt-import-js](https://github.com/kovacsv/occt-import-js) sono installati in locale tramite npm. Le versioni sono nel [lockfile](watch3d/package-lock.json).

La repository non contiene il firmware binario, le librerie TouchGFX, i file STEP o eseguibili precompilati. Gli avvisi dei componenti esterni riguardano i rispettivi materiali. Nessuna licenza generale è stata assegnata al codice originale e alla grafica di WristLab 3D.
