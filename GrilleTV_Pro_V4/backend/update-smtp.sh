#!/bin/bash
cd /home/ubuntu/GrilleTV_Pro_V4
while IFS='=' read -r key value; do
  if [[ $key =~ ^SMTP_|^EMAIL_ ]]; then
    if [[ ! -z "$value" && "$value" != "..." ]]; then
      sed -i "s|^${key}=.*|${key}=${value}|" backend/.env
    fi
  fi
done < <(grep -E "^SMTP_|^EMAIL_" frontend/.env | grep -v "^#")
echo "✅ Variables SMTP mises à jour"
