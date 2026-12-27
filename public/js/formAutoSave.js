function registerFormAutoSave(formId, save) {
  const form = document.getElementById(formId);
  const recordId = form.elements.namedItem('id');
  let timer;
  let pending = false;
  let manual = false;
  let saving = false;
  const lastInput = new WeakMap();

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (saving || !pending) return;
    const automatic = !manual;
    pending = manual = false;
    saving = true;
    try {
      await save({ automatic });
    } finally {
      saving = false;
      if (pending && !timer) flush();
    }
  }

  function onEdit(event) {
    const field = event.target;
    if (!recordId.value || !field.matches('input:not([type=file]):not([type=hidden]), textarea, select')) return;
    if (event.type === 'input') {
      lastInput.set(field, field.value);
      pending = true;
      clearTimeout(timer);
      if (!event.isComposing) timer = setTimeout(flush, 600);
    } else {
      // Le changement de focus peut suivre une sauvegarde déjà terminée.
      if (lastInput.get(field) !== field.value) pending = true;
      lastInput.delete(field);
      flush();
    }
  }

  function saveNow(event) {
    event.preventDefault();
    pending = manual = true;
    flush();
  }

  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.addEventListener('submit', saveNow);
  document.getElementById('btSave').addEventListener('click', saveNow);
  window.addEventListener('pagehide', flush);
}
