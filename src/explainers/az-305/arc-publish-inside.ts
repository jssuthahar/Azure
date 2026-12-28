import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-publish-inside', lesson: 'design-on-premises-authorization',
  main: 'Reach the office app <em>without opening the door.</em>', sub: 'Application proxy, Private Access and Domain Services.',
  summary: 'A VPN gives a remote user the whole network. A private network connector instead dials out from the office to Microsoft Entra, so one web app or one port is published with Conditional Access and no inbound firewall rule. Domain Services helps legacy apps that moved to Azure.',
  nodes: { nia: 'user|Nia, at home|needs the HR app|0,0', entra: 'shield|Entra ID|checks who and how|1,0', vm: 'server|Legacy app in Azure|wants Kerberos|2,0', fw: 'lock|Office firewall|no inbound rule|1,1', ds: 'building|Domain Services|managed domain|2,1', hr: 'app|HR web app|on-premises|0,2', con: 'plug|Connector|dials out only|1,2', sql: 'db|Files and RDP|not web apps|2,2' },
  through: 'fw',
  frames: ['On-premises|0,2,2,2'],
  steps: [
    { title: 'VPN gives too much', key: 'too much', desc: 'One stolen laptop can reach the whole network.', status: 'VPN · whole network', say: "Nia works from home and needs one HR page. A classic VPN puts her laptop on the whole office network. If that laptop is infected, everything inside can be reached.", on: 'nia fw hr sql', warn: 'hr sql', send: ['nia>fw VPN!warn', 'fw>sql everything!bad'] },
    { title: 'A connector dials out', key: 'dials out', desc: 'It makes only outbound connections, so no inbound port is opened.', status: 'outbound 443 only', say: "Instead, install a small private network connector inside the office. It only calls out to Microsoft Entra, so the firewall stays closed to the outside.", on: 'con entra', ok: 'fw', hot: 'con', tag: { fw: 'stays closed!ok' }, send: ['con>entra calls out!ok'] },
    { title: 'Publish one web app', key: 'web app', desc: 'Application proxy gives the HR site an address Nia can open in a browser.', status: 'Entra application proxy', say: "For a web app, use application proxy. Nia opens a normal address in her browser, signs in to Entra ID, and the connector fetches just that one site.", ok: 'nia hr', send: ['nia>entra sign in', 'entra>con one app', 'con>hr open!ok'] },
    { title: 'Conditional Access applies', key: 'Conditional Access', desc: 'The old app gets MFA without changing its code.', status: 'MFA + healthy device', say: "Because sign-in happens at Entra ID, an old app gets modern rules for free. You can ask for MFA or a healthy device without touching its code.", hot: 'entra', send: ['nia>entra MFA!ok'], tag: { entra: 'MFA!ok' } },
    { title: 'Not a web app? Private Access', key: 'Private Access', desc: 'Files, RDP, SSH and other ports, app by app, in place of a VPN.', status: 'Entra Private Access', say: "File shares and remote desktop aren't web pages. For those, choose Microsoft Entra Private Access. It uses the same connector, and opens one app or port at a time in place of the VPN.", ok: 'sql', send: ['nia>entra RDP', 'entra>con one port', 'con>sql allowed!ok'] },
    { title: 'Old app, now in Azure', key: 'now in Azure', desc: 'Domain Services offers Kerberos, NTLM and LDAP without domain controllers to run.', status: 'Entra Domain Services', say: "And a legacy app that moved to an Azure VM but still wants Kerberos? Microsoft Entra Domain Services gives it a managed domain, so you don't run domain controllers for it.", on: 'vm ds', ok: 'vm', send: ['vm>ds Kerberos', 'ds>vm ticket!ok'] },
  ],
  end: ['Publish the app, not the network', 'Web app: application proxy. Other ports: Private Access. Legacy in Azure: Domain Services.'],
});
