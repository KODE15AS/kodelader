# Peker fra raven-platform til kodelader (13.12.2026): norm «rutr»

Jørn besluttet 13.12.2026 norm «rutr» (`raven-platform/README.md`): all
trafikk mellom drengene (Øst-Vest) går via `rutr-gateway`, og drengen
`apparatr` overtar `enhetsnett` og alle fysiske enheter.

Det som berører kodelader:

- `kodelader-app` står på `enhetsnett` for Modbus TCP mot DEFA-laderne
  (10.10.0.16 og 10.10.0.21). Målbildet er at styringen går via
  `apparatr`, og at kodelader forlater `enhetsnett`. Om Modbus-logikken
  blir her eller flyttes til `apparatr` er et åpent spørsmål i
  `apparatr/handover/HANDOVER.md`.
- Shelly Pro 3EM kobler seg selv ut til appen via WebSocket og påvirkes
  ikke.
- `/ocpp/*` på `lading.kode15.app` er Nord-Sør og er uendret.
