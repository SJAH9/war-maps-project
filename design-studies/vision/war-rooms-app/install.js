'use strict';
(() => {
  const button = document.querySelector('#room-install');
  const help = document.querySelector('#room-install-help');
  const standalone = matchMedia('(display-mode: standalone)');
  let prompt;

  function showInstall() {
    button.hidden = standalone.matches || navigator.standalone === true;
  }

  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    showInstall();
  });

  addEventListener('appinstalled', () => {
    prompt = null;
    button.hidden = true;
    help.close();
  });

  button.addEventListener('click', async () => {
    const request = prompt;
    if (!request) {
      help.showModal();
      return;
    }
    prompt = null;
    try {
      const choice = await request.prompt();
      if (choice.outcome === 'accepted') button.hidden = true;
    } catch {
      help.showModal();
    }
  });

  standalone.addEventListener('change', showInstall);
  showInstall();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
})();
