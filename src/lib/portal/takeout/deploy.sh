#!/usr/bin/env bash
# Deploys this practice design to your own Azure subscription.
# It shows the subscription, checks the files, shows a preview, and asks before it creates anything.
set -euo pipefail
cd "$(dirname "$0")"

TAG='msdevbuild-practice'
say() { printf '%s\n' "$*"; }
stop() { printf '\nStopped. %s\n' "$*" >&2; exit 1; }
ask() { local reply=''; printf '%s ' "$1"; read -r reply || true; REPLY_TEXT=$reply; }
param() { sed -n "s/^param $1 = '\([^']*\)'.*$/\1/p" main.bicepparam | head -n 1; }

command -v az >/dev/null 2>&1 || stop 'The Azure CLI is not installed. See "What you need" in README.md.'
VERSION=$(az version --query '"azure-cli"' -o tsv 2>/dev/null | tr -d '\r')
MAJOR=${VERSION%%.*}; REST=${VERSION#*.}; MINOR=${REST%%.*}
case "$MAJOR$MINOR" in ''|*[!0-9]*) stop 'Could not read the Azure CLI version. Run: az version' ;; esac
if [ "$MAJOR" -lt 2 ] || { [ "$MAJOR" -eq 2 ] && [ "$MINOR" -lt 76 ]; }; then stop "Azure CLI $VERSION is too old. Run: az upgrade"; fi

GROUP=$(param resourceGroupName)
LOCATION=$(param location)
case "$GROUP" in ''|*[!A-Za-z0-9_.\(\)-]*|*.) stop 'resourceGroupName in main.bicepparam is missing or not a valid name.' ;; esac
case "$LOCATION" in ''|*[!a-z0-9]*) stop 'location in main.bicepparam is missing or not a valid region.' ;; esac

# 1. The subscription
SUB=$(az account show --query id -o tsv 2>/dev/null | tr -d '\r') || SUB=''
[ -n "$SUB" ] || stop 'You are not signed in. Run: az login'
SUB_NAME=$(az account show --query name -o tsv | tr -d '\r')
say "Subscription:    $SUB_NAME ($SUB)"
say "Resource group:  $GROUP"
say "Region:          $LOCATION"
ask 'Is this the right subscription? Type yes to go on:'
[ "$REPLY_TEXT" = 'yes' ] || stop 'Nothing was created. To change it, run: az account set --subscription "<name>"'

# A group with the same name that did not come from here is never touched.
EXISTS=$(az group exists --subscription "$SUB" --name "$GROUP" | tr -d '\r')
if [ "$EXISTS" = 'true' ]; then
  OWNER=$(az group show --subscription "$SUB" --name "$GROUP" --query 'tags.createdBy' -o tsv | tr -d '\r')
  [ "$OWNER" = "$TAG" ] || stop "You already have a resource group named $GROUP, and it isn't a practice group. Change resourceGroupName in main.bicepparam."
  say "The practice group $GROUP exists already. This run updates it."
elif [ "$EXISTS" != 'false' ]; then
  stop 'Could not check if the resource group exists.'
fi

# 2. Your SSH public key, only when the design has a VM. The private key is never read.
if grep -q '^param sshPublicKey' main.bicepparam; then
  KEY_FILE=${SSH_PUBLIC_KEY_FILE:-}
  if [ -z "$KEY_FILE" ]; then
    for f in "$HOME/.ssh/id_ed25519.pub" "$HOME/.ssh/id_rsa.pub"; do if [ -f "$f" ]; then KEY_FILE=$f; break; fi; done
  fi
  [ -n "$KEY_FILE" ] && [ -f "$KEY_FILE" ] || stop 'No SSH public key found. Make one with: ssh-keygen -t ed25519'
  case "$KEY_FILE" in *.pub) ;; *) stop "$KEY_FILE is not a .pub file. Use the public key, never the private one." ;; esac
  # The type and the key only. The comment at the end often holds your name or computer.
  SSH_PUBLIC_KEY=$(awk 'NR == 1 { print $1 " " $2 }' "$KEY_FILE")
  case "$SSH_PUBLIC_KEY" in 'ssh-ed25519 AAAA'*|'ssh-rsa AAAA'*) ;; *) stop "$KEY_FILE is not an ED25519 or RSA public key. Azure accepts only those two." ;; esac
  export SSH_PUBLIC_KEY
  say "SSH public key:  $KEY_FILE"
fi

# 3. Check, then preview. Neither one creates anything.
NAME="msdevbuild-practice-$LOCATION"
say ''; say 'Checking the files with Azure...'
az deployment sub validate --subscription "$SUB" --name "$NAME" --location "$LOCATION" --parameters main.bicepparam --output none || stop 'Azure found a problem. Nothing was created.'
say 'Here is what would change:'
az deployment sub what-if --subscription "$SUB" --name "$NAME" --location "$LOCATION" --parameters main.bicepparam || stop 'The preview failed. Nothing was created.'

# 4. Ask, then deploy
say ''; say 'These resources can cost money until you run cleanup.sh. A budget alert does not stop spending.'
ask 'Type deploy to create them:'
[ "$REPLY_TEXT" = 'deploy' ] || stop 'Nothing was created.'
az deployment sub create --subscription "$SUB" --name "$NAME" --location "$LOCATION" --parameters main.bicepparam --output none || stop "The deployment failed, and some resources may exist. Run: bash cleanup.sh"
say ''; say 'Done. Your addresses and names:'
az deployment sub show --subscription "$SUB" --name "$NAME" --query 'properties.outputs' -o json
say 'Next: try the tests in README.md. When you finish, run: bash cleanup.sh'
