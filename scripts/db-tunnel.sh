#!/usr/bin/env bash
# Exposes the production PostgreSQL on localhost:5433 for local development.
# The app's .env points PG_HOST=127.0.0.1 / PG_PORT=5433.
#
# Usage:
#   SSH_HOST=103.119.92.51 SSH_USER=user ./scripts/db-tunnel.sh
#
# SSH prompts for the password. Keep this running while developing locally.
set -euo pipefail

: "${SSH_HOST:?set SSH_HOST, e.g. SSH_HOST=103.119.92.51}"
SSH_USER="${SSH_USER:-user}"
LOCAL_PORT="${LOCAL_PORT:-5433}"
REMOTE_HOST="${REMOTE_HOST:-127.0.0.1}"
REMOTE_PORT="${REMOTE_PORT:-5432}"

exec ssh -N \
  -o ServerAliveInterval=30 \
  -o ExitOnForwardFailure=yes \
  -L "${LOCAL_PORT}:${REMOTE_HOST}:${REMOTE_PORT}" \
  "${SSH_USER}@${SSH_HOST}"
