#!/bin/sh
set -eu

if [ "${ENABLE_HTTPS:-false}" = "true" ]; then
  source_template=/etc/nginx/source-templates/https.conf.template
else
  source_template=/etc/nginx/source-templates/http.conf.template
fi

mkdir -p /etc/nginx/templates
cp "$source_template" /etc/nginx/templates/default.conf.template
