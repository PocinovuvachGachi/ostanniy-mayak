/* Передумова браузерних перевірок «спливні повідомлення не перекривають сцену».
   p.addStyleTag живе лише до перезавантаження сторінки, тож після p.reload() повідомлення поверталися
   й іноді перекривали ціль (#225). Тут стиль ставиться одразу і через addInitScript — після кожного reload/goto. */
const CSS = '#toast{display:none!important}';
const done = new WeakSet();
module.exports = async function hideToasts(p) {
  if (!done.has(p)) {
    done.add(p);
    await p.addInitScript(css => {
      const put = () => { const st = document.createElement('style'); st.dataset.test = 'toast-off'; st.textContent = css; document.head.append(st); };
      if (document.head) put(); else document.addEventListener('DOMContentLoaded', put, { once: true });
    }, CSS);
  }
  if (!await p.$('style[data-test="toast-off"]')) await p.addStyleTag({ content: CSS }).then(h => h.evaluate(e => { e.dataset.test = 'toast-off'; }));
};
