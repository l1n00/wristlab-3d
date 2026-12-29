# WristLab 3D

Simulatore indipendente per sviluppare e provare interfacce per **UNA Watch** su PC. Ruota la cassa, aziona i quattro pulsanti e confronta tre profili. Ciascuno è compilato per Linux e invia al browser i pixel del display circolare da 240 × 240.

[English quick start](docs/english.md) · [Componenti e attribuzioni](NOTICE.md)

![WristLab 3D con il quadrante Tre dati 41](docs/preview.png)

## Avvio

Servono Git, Node.js 20 o successivo con npm, Docker con container Linux amd64 e un browser con WebGL 2. Il primo avvio richiede accesso a Internet, spazio per i sorgenti e diversi minuti per compilare il simulatore e le nove app. Su Windows avvia prima Docker Desktop.

```sh
git clone https://github.com/l1n00/wristlab-3d.git
cd wristlab-3d
npm start
```

Quando compare l’indirizzo apri [127.0.0.1:8041](http://127.0.0.1:8041/). Chiudi il simulatore con `npm stop`. La chiusura del browser lascia il container in esecuzione. Il server ascolta solo in locale.

Se la porta è occupata, in PowerShell imposta `$env:WRISTLAB_PORT='8141'` prima di `npm start` e apri il nuovo indirizzo. Mantieni la stessa variabile durante il test delle app.

## Scegli il firmware

| [Originale](http://127.0.0.1:8041/#stock) | [Custom](http://127.0.0.1:8041/#custom) | [Zephyr](http://127.0.0.1:8041/#zephyr) |
| --- | --- | --- |
| ![Quadrante integrato](docs/stock.png) | ![Tre dati 41](docs/custom.png) | ![Quadrante digitale Zephyr](docs/zephyr.png) |
| GUI UNA 1.9.0, quadrante integrato | GUI UNA 1.9.0-it1, Roma e Tre dati 41 | UNA Watch on Zephyr 4.5.0, LVGL |

Usa il selettore in alto. **Custom** è il profilo predefinito. Ogni profilo si avvia alla prima apertura e continua a funzionare quando passi a un altro. Puoi aprire i tre collegamenti in schede diverse. Le schede dello stesso profilo condividono pulsanti e stato. **Riavvia** riguarda solo il profilo selezionato. Zephyr conserva le sue impostazioni nella flash simulata fino a `npm stop`.

### Zephyr

Il progetto [UNA Watch on Zephyr](https://github.com/ast/una) viene compilato per `native_sim/native/64`. Premi **1** o **2** per scorrere le pagine e **4** per tornare indietro. Sul quadrante tieni premuto **3** per almeno 0,7 secondi, scegli con **1** o **2** e torna al quadrante con **4**. Una pressione breve di **3** sul quadrante non fa nulla. Da lì premi **2** per Record, due volte per Messages, tre per Pulse, quattro per Compass. I cursori comandano batteria, passi, frequenza cardiaca e bussola. Le app SDK e Tre dati 41 appartengono all’ambiente UNA.

### Originale e Custom

Trascina per ruotare l’orologio e usa la rotella per lo zoom. Puoi cliccare sui tasti della cassa, usare il pannello laterale o la tastiera.

| Posizione | Tasto | Sul quadrante | Nei menu |
| --- | --- | --- | --- |
| Sinistra in alto | 1 o ↑ | Menu | Su |
| Sinistra in basso | 2 o ↓ | Widget | Giù |
| Destra in alto | 3 o Invio | Attività | Seleziona |
| Destra in basso | 4 o Esc | Resta sul quadrante | Indietro |

Dal quadrante premi **3 → 3** per aprire Running. Con Start selezionato premi **4 → 4** per tornare al quadrante. Con **1 → 3 → 3** apri le impostazioni dell’ora. Prova i cursori di batteria, passi, battito e temperatura sul quadrante. Le app SDK usano i propri dati di prova.

![Vista laterale del cinturino con fori passanti](docs/profile.png)

## Cosa viene simulato

- I due profili TouchGFX condividono gli adattamenti per PC e i servizi simulati. La build Originale precede l’applicazione della patch 1.9.0-it1 che mostra Roma per Europe/Rome nella build Custom. I menu mantengono le diciture inglesi.
- Tre dati 41 condivide il renderer C++ con il quadrante per dispositivo. La cartella `custom/tre41` contiene il renderer e i dati grafici necessari alla simulazione.
- Running, Cycling, Hiking, HRMonitor, Treadmill, Workout, Alarm, Stopwatch e Timer sono processi SDK compilati per PC. Il server collega il display e i pulsanti al processo attivo.
- Alcuni widget sono segnaposto. Sensori, radio, notifiche, salvataggi e servizi in background hanno limiti diversi dall’orologio fisico. La simulazione non esegue OTA, FreeRTOS o pacchetti ARM e non effettua flash.
- Il cinturino è una ricostruzione grafica. I componenti meccanici e le rispettive attribuzioni sono descritti in [NOTICE.md](NOTICE.md).

## Sviluppo e test

| Comando | Risultato |
| --- | --- |
| `npm start` | Installa i moduli bloccati, genera il CAD mancante, compila i componenti mancanti e avvia il server |
| `npm test` | Verifica geometria, apertura dei 24 fori e spessore in 850 punti per il modello condiviso dai due lati |
| `npm run test:apps` | Con server attivo, riavvia più volte la GUI e verifica l’avvio delle nove app. Azzera lo stato della sessione |
| `npm run test:profiles` | Con server attivo, riavvia i tre profili e controlla display, navigazione Zephyr, pressione lunga e isolamento tra app e sensori |
| `npm run build` | Ferma il simulatore e ricompila. Esegui poi `npm start` |
| `npm stop` | Ferma il container di questa copia del progetto |

Per le modifiche a HTML, CSS e JavaScript basta ricaricare la pagina. Per Python riavvia il container. Per C++ usa la ricompilazione. I sorgenti fissati in [versions.json](versions.json) vengono scaricati in `upstream/`. La compilazione lavora su copie temporanee. In caso di problemi controlla `docker logs --tail 80 wristlab-3d` e i log in `artifacts/watch3d/`.

Questo progetto indipendente non è affiliato a UNA Watch Ltd.
