import { childMode } from './childMode';
childMode(() => import('./bus327.js'));

// Refresh an already controlled menu after an update. Never reset a drive
// or reload the page when a first-time install claims this tab.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  let controller = sw.controller;
  sw.addEventListener('controllerchange', () => {
    const previous = controller;
    controller = sw.controller;
    if (previous && controller && document.getElementById('menu')?.offsetHeight) {
      location.reload();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && controller) {
      void sw.getRegistration().then(reg => reg?.update()).catch(() => {});
    }
  });
}
