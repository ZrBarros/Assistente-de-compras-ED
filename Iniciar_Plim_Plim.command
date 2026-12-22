#!/bin/zsh
cd -- "$(dirname -- "$0")" || exit 1
export ERVA_DOCE_HTTPS_PORT="${ERVA_DOCE_HTTPS_PORT:-8443}"
if /usr/bin/curl -ks --max-time 3 "https://localhost:${ERVA_DOCE_HTTPS_PORT}/api/v1/status" >/dev/null; then
  echo "Plim Plim já está ativo na porta ${ERVA_DOCE_HTTPS_PORT}."
else
  /usr/bin/python3 servidor_https.py
fi
