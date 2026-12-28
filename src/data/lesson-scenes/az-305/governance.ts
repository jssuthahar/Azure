import type { SceneSpec } from '@msdevbuild/config/scenes';

const IG = 'az-305/identity-governance-monitoring/';

/** Key = az-305/<module>/<slug>. Each scene must truly fit its lesson. */
export const SCENES: Record<string, SceneSpec> = {
  [`${IG}design-logging-solution`]: { scene: 'az104-mb/az104-kql-bricks', caption: 'All the logs go into one box; you pick out the pieces you need with a query.' },
  [`${IG}design-log-routing`]: { scene: 'az104-mb/az104-metrics-logs', caption: 'Metrics are counted for you; a diagnostic setting sends resource logs where you choose.' },
  [`${IG}design-monitoring-solution`]: { scene: 'az104-mb/az104-alert-rule', caption: 'The rule fires when the condition holds; the action group says who gets told.' },
  [`${IG}design-authentication-solution`]: { scene: 'az-arch-d/az-ca-gate', caption: 'A smart gate: allow, ask for MFA, or block, depending on who, when and which device.' },
  [`${IG}design-identity-management`]: { scene: 'az-arch-d/az-guest-sticker', caption: 'Guests sign in with their own account and get a visitor sticker for allowed rooms.' },
  [`${IG}design-azure-resource-authorization`]: { scene: 'sc500-ig/sc500-hotel-desk', caption: 'The front desk knows the app by sight, so it gets its key with no password in its code.' },
  [`${IG}design-secrets-keys-certificates`]: { scene: 'sc500-ig/sc500-keybox-access', caption: 'The strongbox has a door for managing it and a door for its secrets, and each needs its own badge.' },
  [`${IG}design-management-groups-and-subscriptions`]: { scene: 'az104-ig/az104-scope-folders', caption: 'Access given at a big folder applies to every folder inside it.' },
  [`${IG}design-resource-tagging-strategy`]: { scene: 'az-mgmt/az-tags-stickers', caption: 'Name stickers on resources let you sort them by owner or who pays.' },
  [`${IG}design-compliance-solution`]: { scene: 'az104-ig/az104-policy-effects', caption: 'Deny blocks it, Audit notes it in a report, Modify fixes it for you.' },
  [`${IG}design-identity-governance`]: { scene: 'sc500-ig/sc500-pim-key', caption: 'Ask for the key, get it for one hour, and watch it go back to the office.' },
  'az-305/identity-governance-monitoring/design-on-premises-authorization': { scene: 'az305-arch/arc-helper-phones-out', caption: 'The connector phones out to Entra ID, so people reach the app and the front door stays locked.' },
};
