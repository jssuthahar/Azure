import type { SceneSpec } from '@msdevbuild/config/scenes';

/** SC-500: one scene per lesson (see az-900.ts for how they are shown). */
const IG = 'sc-500/identity-access-governance/';
const DN = 'sc-500/storage-databases-networking/';
const CP = 'sc-500/secure-compute/';
const PS = 'sc-500/security-posture/';

export const SC500_SCENES: Record<string, SceneSpec> = {
  /* -------- identity, access and governance -------- */
  [`${IG}app-registrations-and-consent`]: { scene: 'sc500-ig/sc500-app-consent', caption: 'An app asks to borrow your key, you read the request, and you allow the plants but not the whole house.' },
  [`${IG}azure-policy-security-controls`]: { scene: 'sc500-ig/sc500-policy-library', caption: 'A policy is a school rule: Deny stops the sandwich at the door, Audit writes it down, Modify fixes it for you.' },
  [`${IG}conditional-access-policies`]: { scene: 'sc500-ig/sc500-ca-bouncer', caption: 'The bouncer checks who you are, your device and where you come from, then lets you in or asks for one more proof.' },
  [`${IG}defender-for-cloud-standards-and-compliance`]: { scene: 'sc500-ig/sc500-report-card', caption: 'Every fixed recommendation lifts the secure score, and the standards show which rules pass.' },
  [`${IG}defender-for-key-vault-and-secret-scanning`]: { scene: 'sc500-ig/sc500-vault-guard', caption: 'One guard watches the strongbox and raises an alert for a secret tunnel or a sudden crowd.' },
  [`${IG}key-vault-deploy-and-access`]: { scene: 'sc500-ig/sc500-keybox-access', caption: 'The strongbox has a door for managing it and a door for its secrets, and each door needs its own badge.' },
  [`${IG}key-vault-keys-secrets-certificates`]: { scene: 'sc500-ig/sc500-library-card', caption: 'Renew the card before it expires: rotation swaps in a fresh version before the old one stops working.' },
  [`${IG}locks-and-backup-security`]: { scene: 'sc500-ig/sc500-two-key-vault', caption: 'The vault opens only when two different people turn their keys, so one person alone cannot delete the backup.' },
  [`${IG}managed-identities-security`]: { scene: 'sc500-ig/sc500-hotel-desk', caption: 'The front desk knows the guest by sight, so the app gets its key with no password in its code.' },
  [`${IG}mfa-and-passwordless`]: { scene: 'sc500-ig/sc500-secret-handshake', caption: 'A handshake face to face proves it is you, so a guessed password is not needed.' },
  [`${IG}privileged-identity-management`]: { scene: 'sc500-ig/sc500-pim-key', caption: 'Ask for the lab key, get it for one hour, and watch it fade and go back to the office.' },
  [`${IG}rbac-built-in-and-custom-roles`]: { scene: 'sc500-ig/sc500-role-keys', caption: 'The caretaker, teacher and pupil hold different key rings, and a custom role is a ring cut to one job.' },
  [`${IG}remediate-overprivileged-access`]: { scene: 'sc500-ig/sc500-key-copies', caption: 'Review who holds a copy of your key, take back the ones nobody uses, and keep only what is needed.' },
  [`${IG}security-as-code`]: { scene: 'sc500-ig/sc500-lego-instructions', caption: 'Build from the instruction sheet and you get the same model every time, in dev and in prod.' },

  /* -------- storage, databases and networking -------- */
  [`${DN}azure-firewall`]: { scene: 'sc500-dn/sc500-fw-envelope', caption: 'The firewall reads the name on the envelope, so it allows one address and blocks another behind the same door.' },
  [`${DN}azure-sql-security-and-auditing`]: { scene: 'sc500-dn/sc500-filing-room', caption: 'A door lock for who comes in, a safe around the whole room, and a locked envelope on one page.' },
  [`${DN}defender-for-databases`]: { scene: 'sc500-dn/sc500-playgrounds', caption: 'A monitor from the matching Defender plan watches each kind of database and shouts when something looks odd.' },
  [`${DN}entra-private-access`]: { scene: 'sc500-dn/sc500-guide-room', caption: 'A guide checks the ID, then walks the visitor to the one room they were invited to.' },
  [`${DN}network-watcher-effective-rules`]: { scene: 'sc500-dn/sc500-parcel-verify', caption: 'Ask whether parcel 7 would pass, and get back the name of the rule that stops it.' },
  [`${DN}nsg-and-asg`]: { scene: 'sc500-dn/sc500-nsg-doors', caption: 'Each door has a numbered list read from the top, and a group name keeps the list short.' },
  [`${DN}private-endpoints-and-private-link`]: { scene: 'sc500-dn/sc500-private-phone', caption: 'A private phone line reaches one service, and the public number can be switched off.' },
  [`${DN}storage-account-security`]: { scene: 'sc500-dn/sc500-master-key', caption: 'The account key opens every cupboard with no name, so prefer a named key or a short-lived ticket.' },
  [`${DN}storage-firewall-and-defender`]: { scene: 'sc500-dn/sc500-guest-list', caption: 'The guard keeps a guest list and turns away everyone who is not on it.' },
  [`${DN}virtual-network-manager-security-admin-rules`]: { scene: 'sc500-dn/sc500-principal-rule', caption: 'The principal adds a school-wide rule that is checked before every classroom list.' },
  [`${DN}virtual-wan-and-vpn-security`]: { scene: 'sc500-dn/sc500-airport-hub', caption: 'Every plane lands at the hub, where the firewall at the gate inspects it before it flies on.' },

  /* -------- secure compute -------- */
  [`${CP}ai-data-oversharing-and-dspm`]: { scene: 'sc500-cp/sc500-open-doors', caption: 'A scan finds the classroom doors left open with sensitive papers inside, so you lock them before an AI assistant finds them.' },
  [`${CP}ai-gateway-api-management`]: { scene: 'sc500-cp/sc500-icecream-queue', caption: 'A token limit at the gateway stops one hungry class from eating every scoop.' },
  [`${CP}app-service-functions-logic-apps-security`]: { scene: 'sc500-cp/sc500-front-back-door', caption: 'Lock the front door for customers and send the staff back door through the private network.' },
  [`${CP}azure-machine-configuration`]: { scene: 'sc500-cp/sc500-desk-check', caption: 'The teacher walks the rows, marks each desk, and can put a wrong one back as the rule says.' },
  [`${CP}bastion-and-just-in-time-access`]: { scene: 'sc500-cp/sc500-ladder-jit', caption: 'The ladder stays up until you ask, comes down for your address for a few hours, then goes back up.' },
  [`${CP}container-security`]: { scene: 'sc500-cp/sc500-toy-checker', caption: 'A checker scans every box at the dock and guards watch the shop floor for odd behaviour.' },
  [`${CP}copilot-studio-agent-protection`]: { scene: 'sc500-cp/sc500-robot-buttons', caption: 'A guard checks each button the robot presses and stops a sneaky note that says press everything.' },
  [`${CP}defender-for-ai-services`]: { scene: 'sc500-cp/sc500-water-balloon', caption: 'The door filter turns away the water balloon, and a second guard raises an alert for a jailbreak try.' },
  [`${CP}defender-for-servers`]: { scene: 'sc500-cp/sc500-three-buildings', caption: 'Three buildings with three walkie-talkies become one channel and one console.' },
  [`${CP}entra-agent-id`]: { scene: 'sc500-cp/sc500-robot-badge', caption: 'Every helper robot wears a badge with its own name, number and a sponsor who answers for it.' },
  [`${CP}foundry-agent-guardrails`]: { scene: 'sc500-cp/sc500-four-checkpoints', caption: 'Four checkpoints check the input, the tool call, the tool result and the output.' },
  [`${CP}vm-disk-encryption-and-trusted-launch`]: { scene: 'sc500-cp/sc500-night-cupboard', caption: 'A stolen disk reads as gibberish, and Trusted Launch checks the room before it opens.' },
  [`${CP}waf-and-api-management-security`]: { scene: 'sc500-cp/sc500-ticket-bag', caption: 'The ticket scanner only checks the ticket, while the WAF also looks inside the bag.' },

  /* -------- security posture -------- */
  [`${PS}defender-cspm-and-attack-paths`]: { scene: 'sc500-ps/sc500-900-problems', caption: 'Out of 900 small problems, an attack path shows the few that line up, so you cut the chain first.' },
  [`${PS}purview-audit-in-defender-xdr`]: { scene: 'sc500-ps/sc500-visitor-book', caption: 'The visitor book answers who opened that file and when.' },
  [`${PS}security-copilot-setup`]: { scene: 'sc500-ps/sc500-fast-helper', caption: 'Give the fast helper a desk and the right access, then review the draft before you act on it.' },
  [`${PS}sentinel-automation-and-playbooks`]: { scene: 'sc500-ps/sc500-mailroom', caption: 'An alert is routed by a rule to a playbook that does the boring steps, so nobody reads every letter.' },
  [`${PS}sentinel-content-hub-and-connectors`]: { scene: 'sc500-ps/sc500-board-game', caption: 'Pick a ready-made box from the shelf and its connector, rules and workbook arrive together.' },
  [`${PS}sentinel-custom-tables-and-retention`]: { scene: 'sc500-ps/sc500-desk-attic', caption: 'Recent logs stay on the desk, older ones move to the cheap attic, and a search job brings a box back.' },
  [`${PS}sentinel-syslog-cef-windows-events`]: { scene: 'sc500-ps/sc500-class-notes', caption: 'A collector gathers every class’s notes and posts them to one board.' },
  [`${PS}sentinel-workspaces-and-roles`]: { scene: 'sc500-ps/sc500-control-room', caption: 'Each person in the control room gets only the role their job needs.' },
  [`${PS}vulnerability-management-and-easm`]: { scene: 'sc500-ps/sc500-house-scan', caption: 'Check every latch from inside, then walk round the outside to see what a stranger sees.' },
  [`${PS}workload-protection-plans-and-multicloud`]: { scene: 'sc500-ps/sc500-three-schools', caption: 'Two more schools join, and one console covers all three with the same rules.' },

};
