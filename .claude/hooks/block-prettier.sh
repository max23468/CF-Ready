#!/bin/sh
# Blocca solo invocazioni o installazioni reali di Prettier (non testi/commit che citano la parola):
# il formattatore del repository è oxfmt (`npm run format`).
command=$(jq -r '.tool_input.command // ""')
if printf '%s' "$command" | grep -Eiq '(^|[;&|(`][[:space:]]*)((npx|pnpx|bunx|yarn|pnpm)[[:space:]]+([^;&|]*[[:space:]])?)?(node_modules/\.bin/)?prettier([[:space:]@;&|)`]|$)' \
  || printf '%s' "$command" | grep -Eiq '(^|[;&|(`][[:space:]]*)(npm|pnpm|yarn|bun)[[:space:]]+(i|install|add|exec|dlx)[[:space:]]+[^;&|]*prettier([[:space:]@;&|)`]|$)'; then
  echo "Prettier è vietato: usa npm run format o npx --ignore-scripts oxfmt." >&2
  exit 2
fi
exit 0
