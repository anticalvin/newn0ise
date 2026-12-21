/* Catch failures that happen before the model's own loader can run, including
   a blocked module dependency or a WebGL renderer constructor that throws. */
(() => {
  const {entry, status} = document.currentScript.dataset;
  import(new URL(entry, document.baseURI).href).catch(error => {
    console.error('Character preview startup:', error);
    const notice = document.getElementById(status);
    notice.hidden = false;
    notice.classList.remove('off');
    notice.classList.add('err');
    notice.setAttribute('role', 'alert');
    document.body.dataset.fstate = 'failed';
    document.body.classList.remove('ready');
    for (const el of document.querySelectorAll('#panel, .views, #fundo, #fredo, #fface'))
      el.inert = true;
    const graphics = /webgl|graphics context/i.test(String(error));
    const message = graphics
      ? '3D preview unavailable. This browser could not start WebGL. Try a browser with hardware graphics enabled.'
      : 'The character preview could not start. Check your connection and retry.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = status === 'load' ? 'rt' : 'b glass';
    retry.textContent = 'Retry';
    retry.onclick = () => location.reload();
    notice.replaceChildren(document.createTextNode(message), retry);
    retry.focus();
  });
})();
