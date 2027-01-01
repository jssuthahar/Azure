/** Small helpers for the classroom pages. */
import { clearDevice } from '../assign';
export function download(name: string, text: string, type: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
/** "Clear this device": asks once on the button itself, then removes everything this site saved in this browser. */
export function wireClear() {
  document.querySelectorAll<HTMLButtonElement>('[data-clear-device]').forEach((b) => {
    const was = b.textContent!; let armed = 0;
    b.addEventListener('click', () => {
      if (!armed) {
        let signedIn = false; try { signedIn = !!localStorage.getItem('msdb-user'); } catch { /* storage blocked */ }
        b.textContent = signedIn ? 'You’re signed in. Sign out first, or press again to clear' : 'Press again to remove all saved work';
        armed = window.setTimeout(() => { armed = 0; b.textContent = was; }, 6000); return;
      }
      clearTimeout(armed); clearDevice(); b.textContent = 'Cleared'; setTimeout(() => { location.href = '/portal/'; }, 900);
    });
  });
}
