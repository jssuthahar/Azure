#!/usr/bin/env bash
# Deletes the practice resource group from main.bicepparam, and nothing else.
# It lists what is inside, and deletes only after you type the group's name.
set -euo pipefail
cd "$(dirname "$0")"

TAG='msdevbuild-practice'
say() { printf '%s\n' "$*"; }
stop() { printf '\nStopped. %s\n' "$*" >&2; exit 1; }

command -v az >/dev/null 2>&1 || stop 'The Azure CLI is not installed. See "What you need" in README.md.'
GROUP=$(sed -n "s/^param resourceGroupName = '\([^']*\)'.*$/\1/p" main.bicepparam | head -n 1)
case "$GROUP" in ''|*[!A-Za-z0-9_.\(\)-]*|*.) stop 'resourceGroupName in main.bicepparam is missing or not a valid name.' ;; esac

SUB=$(az account show --query id -o tsv 2>/dev/null | tr -d '\r') || SUB=''
[ -n "$SUB" ] || stop 'You are not signed in. Run: az login'
say "Subscription:    $(az account show --query name -o tsv | tr -d '\r') ($SUB)"
say "Resource group:  $GROUP"

EXISTS=$(az group exists --subscription "$SUB" --name "$GROUP" | tr -d '\r')
if [ "$EXISTS" = 'false' ]; then say 'This group does not exist in this subscription. Nothing to delete.'; exit 0; fi
[ "$EXISTS" = 'true' ] || stop 'Could not check if the resource group exists. Nothing was deleted.'
OWNER=$(az group show --subscription "$SUB" --name "$GROUP" --query 'tags.createdBy' -o tsv | tr -d '\r')
[ "$OWNER" = "$TAG" ] || stop "This group doesn't have the tag createdBy=$TAG, so it may not be yours to lose. Nothing was deleted."

say ''; say 'This deletes the group and everything in this list:'
az resource list --subscription "$SUB" --resource-group "$GROUP" --query '[].{Name:name, Type:type}' -o table || stop 'Could not list the resources. Nothing was deleted.'
say ''
TYPED=''
printf 'Type the name of the resource group to delete it: '
read -r TYPED || true
[ "$TYPED" = "$GROUP" ] || stop 'The name does not match. Nothing was deleted.'

say 'Deleting. This can take a few minutes...'
az group delete --subscription "$SUB" --name "$GROUP" --yes || stop 'Azure could not delete the group. Look at it in the Azure portal, because it can still cost money.'
[ "$(az group exists --subscription "$SUB" --name "$GROUP" | tr -d '\r')" = 'false' ] || stop 'The group still exists. Look at it in the Azure portal, because it can still cost money.'
say "Deleted. $GROUP is gone. Check Cost Management again tomorrow, because costs show up late."
