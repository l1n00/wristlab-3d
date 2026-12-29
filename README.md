# WristLab 3D

Simulatore indipendente per sviluppare e provare interfacce per **UNA Watch** su PC. Ruota la cassa, aziona i quattro pulsanti e passa dal quadrante **Tre dati 41** ai menu e alle app. L’interfaccia del kernel viene compilata in C++ per Linux e invia al browser i pixel del display circolare da 240 × 240.

[English quick start](docs/english.md) · [Componenti e attribuzioni](NOTICE.md)

![WristLab 3D con il quadrante Tre dati 41](docs/preview.png)

## Avvio

Servono Git, Node.js 20 o successivo con npm, Docker con container Linux amd64 e un browser con WebGL 2. Il primo avvio richiede accesso a Internet, spazio per i sorgenti e diversi minuti per compilare il simulatore e le nove app. Su Windows avvia prima Docker Desktop.

```sh
git clone https://github.com/l1n00/wristlab-3d.git
cd wristlab-3d
npm start
```

Quando compare l’indirizzo apri [127.0.0.1:8041](http://127.0.0.1:8041/). Chiudi il simulatore con `npm stop`. La chiusura del browser lascia il container in esecuzione. Il server ascolta solo in locale e tutte le schede condividono la stessa sessione.

Se la porta è occupata, in PowerShell imposta `$env:WRISTLAB_PORT='8141'` prima di `npm start` e apri il nuovo indirizzo. Mantieni la stessa variabile durante il test delle app.

## Prova i quattro tasti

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

- La GUI TouchGFX usa il kernel 1.9.0 con la patch locale 1.9.0-it1 che mostra Roma per Europe/Rome. I menu mantengono le diciture inglesi.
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
| `npm run build` | Ferma il simulatore e ricompila. Esegui poi `npm start` |
| `npm stop` | Ferma il container di questa copia del progetto |

Per le modifiche a HTML, CSS e JavaScript basta ricaricare la pagina. Per Python riavvia il container. Per C++ usa la ricompilazione. I sorgenti fissati in [versions.json](versions.json) vengono scaricati in `upstream/`. La compilazione lavora su copie temporanee. In caso di problemi controlla `docker logs --tail 80 wristlab-3d` e i log in `artifacts/watch3d/`.

Questo progetto indipendente non è affiliato a UNA Watch Ltd.
