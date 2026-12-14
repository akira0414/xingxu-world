(() => {
  window.createAuthController = function (onAuthenticated) {
    const rules = window.XingxuAccountRules;
    const form = document.getElementById('auth-form');
    const dialog = document.getElementById('auth-dialog');
    const fields = form.elements;
    const nameInput = fields.nickname;
    const password = fields.password;
    const confirmation = fields.passwordConfirm;
    const submit = document.getElementById('auth-submit');
    const error = document.getElementById('auth-error');
    const nameStatus = document.getElementById('nickname-status');
    const confirmStatus = document.getElementById('confirm-password-status');
    const retry = document.getElementById('nickname-retry');
    const toggle = document.getElementById('password-toggle');
    const modeButtons = [...document.querySelectorAll('[data-auth-mode]')];
    let mode = 'login', submitting = false, checkTimer, requestNumber = 0;
    let checkedKey = '', availability = 'idle';

    const ruleList = document.getElementById('password-rules');
    const ruleElements = rules.passwordStatus('').checks.map(check => {
      const item = document.createElement('li');
      item.textContent = check.label;
      item.dataset.rule = check.id;
      item.dataset.passed = 'false';
      ruleList.append(item);
      return item;
    });

    function status(element, text, state) {
      element.textContent = text;
      element.dataset.state = state;
    }

    function render() {
      const register = mode === 'register';
      const name = rules.nicknameStatus(nameInput.value);
      const policy = rules.passwordStatus(password.value);
      ruleElements.forEach((item, index) => item.dataset.passed = String(policy.checks[index].passed));
      const meter = document.getElementById('password-strength');
      meter.dataset.strength = policy.strength;
      meter.setAttribute('aria-valuenow', String(policy.strength));
      meter.setAttribute('aria-valuetext', policy.label);
      document.getElementById('password-strength-label').textContent = policy.label;
      password.setAttribute('aria-invalid', String(register && password.value.length > 0 && !policy.valid));
      const confirmed = confirmation.value.length > 0 && confirmation.value === password.value;
      status(confirmStatus, confirmation.value ? (confirmed ? '✓ 兩次密碼一致。' : '兩次密碼不一致。') : '', confirmed ? 'match' : 'mismatch');
      confirmation.setAttribute('aria-invalid', String(register && confirmation.value.length > 0 && !confirmed));
      nameInput.setAttribute('aria-invalid', String(register && nameInput.value.length > 0 && (!name.valid || availability === 'taken')));
      const available = availability === 'available' && checkedKey === name.key;
      const ready = name.valid && available && policy.valid && confirmed && fields.email.validity.valid && fields.email.value.length > 0;
      submit.disabled = submitting || (register && !ready);
      modeButtons.forEach(button => button.disabled = submitting);
      for (const input of [nameInput, password, confirmation, fields.email]) input.readOnly = submitting;
      retry.hidden = availability !== 'error';
      retry.disabled = submitting;
      const hint = document.getElementById('registration-status');
      hint.textContent = ready ? '✓ 名稱與密碼檢查通過，可以建立帳號。' : '請填妥信箱、使用可用名稱，並完成所有密碼規則與確認。';
    }

    async function checkName() {
      clearTimeout(checkTimer);
      if (mode !== 'register') return;
      const name = rules.nicknameStatus(nameInput.value);
      const request = ++requestNumber;
      if (!name.valid) {
        availability = 'invalid'; checkedKey = '';
        status(nameStatus, nameInput.value ? name.error : '', 'invalid'); render(); return;
      }
      availability = 'checking'; checkedKey = '';
      status(nameStatus, '正在確認名稱是否可用…', 'checking'); render();
      try {
        const result = await api('/nickname-availability?' + new URLSearchParams({ nickname: name.name }));
        if (request !== requestNumber || mode !== 'register' || name.key !== rules.nicknameStatus(nameInput.value).key) return;
        availability = result.available ? 'available' : 'taken'; checkedKey = name.key;
        status(nameStatus, result.available ? '✓ ' + result.message : result.message, availability);
      } catch (failure) {
        if (request !== requestNumber || mode !== 'register') return;
        availability = 'error'; checkedKey = '';
        status(nameStatus, '目前無法檢查名稱，請按「重新檢查名稱」再試。', 'error');
      }
      render();
    }

    function setMode(next) {
      clearTimeout(checkTimer); requestNumber++;
      mode = next; availability = 'idle'; checkedKey = '';
      const register = mode === 'register';
      nameInput.required = register; nameInput.disabled = !register;
      confirmation.required = register; confirmation.disabled = !register;
      document.getElementById('nickname-field').hidden = !register;
      document.getElementById('confirm-password-field').hidden = !register;
      document.getElementById('password-feedback').hidden = !register;
      document.getElementById('registration-status').hidden = !register;
      document.getElementById('auth-heading').textContent = register ? '加入想像的旅程' : '歡迎回到星序';
      submit.textContent = register ? '建立星序帳號' : '登入星序';
      password.autocomplete = register ? 'new-password' : 'current-password';
      password.placeholder = register ? '設定符合下方規則的密碼' : '輸入你的密碼';
      password.setAttribute('aria-describedby', register ? 'password-help password-rules password-strength-label' : 'password-help');
      document.getElementById('password-help').textContent = register ? '密碼在你的瀏覽器即時檢查；不會為了評分而傳送至伺服器。' : '輸入註冊時設定的密碼。';
      error.textContent = ''; status(nameStatus, '', 'idle');
      modeButtons.forEach(button => {
        const active = button.dataset.authMode === mode;
        button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
      });
      render();
      if (register && nameInput.value) checkName();
    }

    modeButtons.forEach(button => button.addEventListener('click', () => { if (!submitting) setMode(button.dataset.authMode); }));
    form.addEventListener('input', event => {
      error.textContent = '';
      if (event.target === nameInput && mode === 'register') {
        clearTimeout(checkTimer); requestNumber++; checkedKey = ''; availability = 'idle';
        const name = rules.nicknameStatus(nameInput.value);
        if (name.valid) { availability = 'checking'; status(nameStatus, '正在確認名稱是否可用…', 'checking'); checkTimer = setTimeout(checkName, 350); }
        else status(nameStatus, nameInput.value ? name.error : '', 'invalid');
      }
      render();
    });
    nameInput.addEventListener('blur', () => {
      const name = rules.nicknameStatus(nameInput.value);
      if (mode === 'register' && !(checkedKey === name.key && ['available', 'taken'].includes(availability))) checkName();
    });
    retry.addEventListener('click', checkName);
    toggle.addEventListener('click', () => {
      const visible = password.type === 'password';
      password.type = confirmation.type = visible ? 'text' : 'password';
      toggle.textContent = visible ? '隱藏' : '顯示';
      toggle.setAttribute('aria-label', visible ? '隱藏密碼' : '顯示密碼');
      toggle.setAttribute('aria-pressed', String(visible));
    });
    dialog.addEventListener('close', () => {
      clearTimeout(checkTimer); requestNumber++;
      form.reset(); password.type = confirmation.type = 'password';
      toggle.textContent = '顯示'; toggle.setAttribute('aria-label', '顯示密碼'); toggle.setAttribute('aria-pressed', 'false');
      setMode('login');
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting) return;
      render();
      if (submit.disabled || !form.reportValidity()) return;
      const route = mode, data = Object.fromEntries(new FormData(form));
      delete data.passwordConfirm;
      submitting = true; render();
      let user;
      try {
        const result = await api('/' + route, { method: 'POST', body: JSON.stringify(data) });
        user = result.user;
      } catch (failure) {
        error.textContent = failure.message;
        if (route === 'register' && failure.status === 409) checkName();
      } finally { submitting = false; render(); }
      if (!user) return;
      dialog.close();
      await onAuthenticated(user);
    });
    setMode('login');
  };
})();
