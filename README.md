# SofiaCare functional prototype

SofiaCare is a responsive, buildless demonstration of the proposed adolescent diabetes companion. It uses synthetic data only and stores demo entries in browser `localStorage`.

Live demo: https://sofiacare-dighealth.vercel.app/

Demonstration video: https://sofiacare-dighealth.vercel.app/demo.html

Sharing preferences do not send alerts, grant remote access or transmit a school plan. The clinician queue, access log and 14-day metrics are mock examples. Local storage is unencrypted; the proposed production cache, authorisation and notification services are not implemented. Sensor-offline is a scripted scenario; there is no service worker or guaranteed network-offline startup.

## Run locally

```bash
cd prototype/dist
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Test and record

```bash
npm install
npx playwright install chromium
npx playwright test --config playwright.config.js
node scripts/record-demo.js
./scripts/add-voiceover.sh
```

The recording script writes a WebM master to `output/`. The voice-over script uses the female `en-GB-SoniaNeural` voice through `edge-tts` and combines it with `dist/media/sofiacare-demo-silent.mp4`. The resulting presentation-ready MP4 is stored as `dist/media/sofiacare-demo.mp4` and is used by `dist/demo.html`.

## Demonstrated workflows

- CGM dashboard with steady, low, high and sensor-offline scenarios
- scenario-specific icons, text and next-check guidance
- meal, insulin, activity, ketone and symptom logging
- persistent education checklist and sharing choices
- sick-day guidance and failure-state handling
- synthetic insights, downloadable appointment summary and clinician view

This is a synthetic educational demo; medical-device qualification has not been assessed. It does not calculate insulin doses, connect to a live CGM/EHR, provide continuous monitoring, or replace a care plan and emergency services.
