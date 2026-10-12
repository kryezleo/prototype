# SofiaCare functional prototype

SofiaCare is a responsive, buildless demonstration of the proposed adolescent diabetes companion. It uses synthetic data only and stores demo entries in browser `localStorage`.

## Run locally

```bash
cd prototype/dist
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Demonstrated workflows

- CGM dashboard with steady, low, high and sensor-offline scenarios
- colour-independent urgent action guidance
- meal, insulin, activity, ketone and symptom logging
- persistent education checklist and sharing choices
- sick-day guidance and failure-state handling
- synthetic insights, downloadable appointment summary and clinician view

This is an educational prototype, not a medical device. It does not calculate insulin doses, connect to a live CGM/EHR, provide continuous monitoring, or replace a care plan and emergency services.

