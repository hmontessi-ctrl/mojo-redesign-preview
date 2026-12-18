export function initSecurityNotice({page = document, schedule = setTimeout, cancel = clearTimeout} = {}) {
  const notice = page.querySelector('[data-security-notice]');
  const launcher = page.querySelector('[data-security-launcher]');
  if (!notice || !launcher) return;
  let timer;
  const open = () => {
    cancel(timer);
    notice.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    cancel(timer);
    const hadFocus = notice.contains(page.activeElement);
    notice.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    if (hadFocus) launcher.focus();
  };
  notice.querySelector('[data-security-close]').addEventListener('click', close);
  notice.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  launcher.addEventListener('click', open);
  launcher.hidden = false;
  launcher.setAttribute('aria-expanded', 'false');
  // Every page load gets a fresh notice, regardless of earlier dismissals.
  timer = schedule(open, 4500);
}
