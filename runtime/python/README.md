# Quant Desktop Embedded Python Runtime

This directory contains the Python trading engine sidecar specification and execution scripts.

## Architecture

- **Engine Core**: `runtime/python/engine/engine.py` is the execution entrypoint.
- **Protocol**: JSONL stdio IPC protocol v1.0.0.
- **Isolation**:
  - `DEMO_VNPY` / `PAPER_LOCAL`: Uses official `vnpy_paperaccount` + `LocalFixtureGateway` without touching live networks or secrets.
  - `BACKTEST_VNPY`: Uses vn.py CTA backtesting engine and dataset fixtures.
  - `LIVE_VNPY`: Connects to real counter gateways (e.g. CTP, TTS, XTP) using user-confirmed configurations.
- **Build**: Windows embedded CPython + vendored wheels generated via `scripts/desktop/build-python-runtime.ps1`.
