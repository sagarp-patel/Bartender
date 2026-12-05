# Bartender HTTP API

The contract between the mobile app (`/mobile`) and the service on the Raspberry Pi.
The app sends plain HTTP over the local WiFi. The default address is `bartender.local:8000`.

All bodies are JSON. Errors return a non-2xx status with `{ "error": "human readable message" }`.

## `GET /api/status`

```json
{ "ok": true, "busy": false, "pumps": 6, "version": "0.1.0" }
```

`busy` is true while any pump is running. The app polls this every 5 seconds while the Menu screen is open.

## `POST /api/pour`

```json
{
  "drink": "Margarita",
  "pours": [
    { "pump": 2, "ml": 50 },
    { "pump": 4, "ml": 25 },
    { "pump": 5, "ml": 25 }
  ]
}
```

- `pump` is 1–6 and `ml` is a positive number. Each pump appears at most once.
- The app sends **millilitres**, not seconds. The Pi converts ml to run time using its own per-pump calibration (ml/sec), because every pump flows differently.
- All listed pumps run at the same time. A pump stops when its own amount is done.
- Response `202 { "job_id": "..." }`.
- `409` if a pour, prime or clean is already running.
- `400` if the input is invalid: unknown pump, ml ≤ 0, or a total over 400 ml.

## `POST /api/stop`

Body `{}`. Turns every pump off right away and cancels the current job. Always `200`.

## `POST /api/prime`

```json
{ "pump": 3, "seconds": 3 }
```

Runs one pump to fill its tube. Capped at 10 seconds. `202`, or `409` if busy.

## `POST /api/clean`

```json
{ "seconds": 20 }
```

Runs all pumps together to flush the lines. Capped at 60 seconds. `202`, or `409` if busy.

## Rules the Pi service must follow

- **Pumps are OFF at boot.** The relay board is active-low, so set every pin HIGH *before* switching it to output. The 2020 code didn't do this, which would turn all 6 pumps on at startup.
- There is a hard maximum run time per pump, even if a request asks for more.
- Every pump is turned off when the service exits, crashes or gets SIGTERM.
- Only one job runs at a time.
