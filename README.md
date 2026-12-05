# Bartender
Creating a Smart Bartender ... Drink dispenser using Raspberry Pi. The end product should be a Bartender that could be controlled via an android app.  

## Layout (2026 rebuild)

- `mobile/`: React Native (Expo) app for iPhone + Android that talks to the Pi over WiFi. It replaces `Android_App/`.
- `docs/API.md`: the HTTP API the Pi service implements.
- `Bartender_RPI/`, `Android_App/`, `*.ino`: original 2020 code, kept for reference.
