import { film } from '../../lib/explainer/film';

export default film({
  id: 'arc-three-doors', lesson: 'design-identity-management',
  main: 'Employee, partner, customer: <em>three doors.</em>', sub: 'Members, B2B guests and External ID.',
  summary: 'An employee is a member of the workforce tenant, created from the HR system. A partner signs in with their own company account as a B2B guest. A customer registers in a separate external tenant, so customers never sit next to employees.',
  nodes: { hr: 'file|HR system|starts and leavers|0,0', emp: 'user|Ravi, employee|new starter|1,0', wt: 'building|Workforce tenant|staff and guests|2,0', par: 'users|Mei, partner|works at Fabrikam|0,1', fab: 'building|Fabrikam tenant|checks her sign-in|1,1', cus: 'user|Omar, shopper|has an email|0,2', shop: 'app|Shop app|sign up here|1,2', ext: 'globe|External tenant|customers only|2,2' },
  steps: [
    { title: 'Three people at the door', key: 'Three people', desc: 'The first question is where each identity should live.', status: 'employee · partner · customer', say: "Three people need access today. Ravi just joined the company. Mei works for a partner. Omar wants to buy shoes. Putting all three in one directory is the classic mistake.", on: 'emp par cus' },
    { title: 'Ravi is a member', key: 'member', desc: 'Employees are created from HR or synced from Active Directory.', status: 'HR → workforce tenant', say: "Ravi is an employee, so he's a member of the workforce tenant. The HR system creates his account when he starts and switches it off the day he leaves.", on: 'hr wt', ok: 'emp', send: ['hr>emp new starter', 'emp>wt member!ok'] },
    { title: 'Mei brings her own badge', key: 'own badge', desc: 'B2B collaboration: a guest signs in with their own organization.', status: 'B2B guest · no new password', say: "Mei already has an account at Fabrikam. With B2B collaboration she comes in as a guest, and her own company checks her password. When she leaves Fabrikam, that sign-in stops working.", on: 'fab', ok: 'par', send: ['par>fab signs in', 'fab>wt guest!ok'] },
    { title: 'Omar goes somewhere else', key: 'somewhere else', desc: 'Customers register in a separate external tenant.', status: 'External ID · external tenant', say: "Omar is a customer, and there may be a million like him. They sign up in a separate external tenant, with an email code or a social account and your own branding.", on: 'shop ext', ok: 'cus', send: ['cus>shop sign up', 'shop>ext customer!ok'] },
    { title: 'Why keep them apart?', key: 'apart', desc: 'Different sign-up, rules, scale and risk.', status: 'customers ≠ employees', say: "Keeping them apart matters. A problem in the shop's sign-up can't touch staff accounts, and customers can never look up your employees.", hot: 'ext wt', tag: { wt: 'staff side!ok', ext: 'shop side!ok' } },
    { title: 'Watch for the old name', key: 'old name', desc: 'Azure AD B2C is no longer sold to new customers.', status: 'new design → External ID', say: "One exam trap. Azure AD B2C is no longer sold to new customers. For a new customer app, recommend Microsoft Entra External ID.", ok: 'ext', tag: { ext: 'choose this!ok' } },
  ],
  end: ['Decide where each identity lives', 'Employees: members. Partners: B2B guests. Customers: an external tenant.'],
});
