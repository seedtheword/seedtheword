/* ============================================================
   stwToast — shared non-blocking toast notifications
   Usage: stwToast('Message here', 'success') 
   Types: 'success' | 'error' | 'info' | '' (default dark)
   Duration: optional 3rd arg in ms (default 3500)
   ============================================================ */
(function () {
  'use strict';

  function getStack() {
    var stack = document.getElementById('stw-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'stw-toast-stack';
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      stack.setAttribute('aria-atomic', 'false');
      document.body.appendChild(stack);
    }
    return stack;
  }

  window.stwToast = function (message, type, duration) {
    var stack = getStack();
    var toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' toast--' + type : '');
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    stack.appendChild(toast);

    var ms = duration || 3500;
    setTimeout(function () {
      toast.style.animation = 'toast-out 0.2s ease both';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, ms);
  };
})();
