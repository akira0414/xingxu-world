(() => {
  window.createAuthController = function (onAuthenticated) {
    const rules = window.XingxuAccountRules;
    const form = document.getElementById('auth-form');
    const dialog = document.getElementById('auth-dialog');
    const { nickname, email, code, password, passwordConfirm, acceptedTerms } = form.elements;
    const fieldList = [
      [nickname, 'auth-name-status'],
      [email, 'auth-email-status'],
      [code, 'auth-code-status'],
      [password, 'auth-password-status'],
      [passwordConfirm, 'auth-confirm-status'],
      [acceptedTerms, 'auth-terms-status'],
    ];
    const submit = document.getElementById('auth-submit');
    const sendCode = document.getElementById('auth-send-code');
    const error = document.getElementById('auth-error');
    const providerStatus = document.getElementById('auth-provider-status');
    const toggle = document.getElementById('password-toggle');
    const modeButtons = [...dialog.querySelectorAll('[data-auth-mode]')];
    const touched = new Set();
    const serverErrors = new Map();
    let approvedName = null;
    let mode = 'login',
      submitting = false,
      sending = false,
      sentEmail = '';

    function status(element, message) {
      if (element.dataset.message === message && element.textContent === t(message)) return;
      element.dataset.message = message;
      element.textContent = t(message);
    }

    nickname.addEventListener('blur', async () => {
      const name = nickname.value;
      if (mode !== 'register' || validation(nickname)) return;
      try {
        const result = await api('/nickname-availability?nickname=' + encodeURIComponent(name));
        if (nickname.value !== name || mode !== 'register') return;
        if (!result.available) serverErrors.set(nickname, result.message);
        approvedName = result.available ? name : null;
        render();
      } catch {
        /* Registration also checks availability. */
      }
    });
    function validation(input) {
      if (input === nickname) return rules.nicknameStatus(nickname.value).error;
      if (input === email) return rules.emailError(email.value);
      if (input === password) {
        if (!password.value) return '請輸入密碼。';
        if (mode === 'register') {
          return rules.passwordStatus(password.value).checks.find((check) => !check.passed)?.label || '';
        }
      }
      if (input === code && !/^\d{6}$/.test(code.value.trim())) return '請輸入六位數驗證碼。';
      if (input === passwordConfirm && (!input.value || input.value !== password.value))
        return '兩次密碼不一致。';
      if (input === acceptedTerms && !input.checked) return '請閱讀並同意使用條款與隱私說明。';
      return '';
    }

    function render() {
      const register = mode === 'register';
      for (const [input, id] of fieldList) {
        const active = register || input === email || input === password;
        const message =
          (active && (serverErrors.get(input) || (touched.has(input) && validation(input)))) || '';
        const node = document.getElementById(id);
        const notice =
          active && input === code && sentEmail && sentEmail === email.value.trim().toLowerCase()
            ? '驗證碼已寄出，請查收信箱。'
            : '';
        status(
          node,
          message ||
            notice ||
            (active && input === nickname && approvedName === nickname.value
              ? '這個帳號名稱可以使用。'
              : ''),
        );
        node.dataset.state = message ? 'invalid' : 'sent';
        input.setAttribute('aria-invalid', String(Boolean(message)));
        input.disabled = !active || (input === acceptedTerms && submitting);
        if (input !== acceptedTerms) input.readOnly = submitting || (input === email && sending);
      }

      dialog.setAttribute('aria-busy', String(submitting || sending));
      submit.disabled = submitting || sending;
      sendCode.disabled = submitting || sending || !!sendCode.dataset.wait;
      dialog.querySelector('[data-close]').disabled = submitting || sending;
      modeButtons.forEach((button) => (button.disabled = submitting || sending));
      submit.textContent = t(submitting ? '處理中…' : register ? '建立星序帳號' : '登入星序');
      sendCode.textContent = sendCode.dataset.wait
        ? sendCode.dataset.wait + ' s'
        : t(sending ? '處理中…' : '寄送驗證碼');
    }

    function renderPasswordToggle() {
      const visible = password.type === 'text';
      toggle.innerHTML = icon(visible ? 'eyeOff' : 'eye');
      toggle.setAttribute('aria-label', t(visible ? '隱藏密碼' : '顯示密碼'));
      toggle.setAttribute('aria-pressed', String(visible));
    }

    function setMode(next) {
      mode = next;
      const register = mode === 'register';
      touched.clear();
      serverErrors.clear();
      status(error, '');
      status(providerStatus, '');
      dialog.querySelector('#auth-heading').textContent = t(register ? '建立星序帳號' : '登入星序');
      dialog.querySelectorAll('[data-registration]').forEach((section) => (section.hidden = !register));
      password.autocomplete = register ? 'new-password' : 'current-password';
      modeButtons.forEach((button) => {
        const active = button.dataset.authMode === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      renderPasswordToggle();
      render();
    }

    modeButtons.forEach((button) =>
      button.addEventListener('click', () => setMode(button.dataset.authMode)),
    );
    dialog.querySelectorAll('[data-auth-provider]').forEach((button) =>
      button.addEventListener('click', () => {
        status(providerStatus, '此登入方式尚未啟用。');
      }),
    );
    form.addEventListener('input', (event) => {
      if (event.target === nickname) approvedName = null;
      touched.add(event.target);
      serverErrors.delete(event.target);
      if (event.target === email) {
        serverErrors.delete(code);
        if (sentEmail && sentEmail !== email.value.trim().toLowerCase()) {
          sentEmail = '';
          code.value = '';
          touched.delete(code);
        }
      }
      status(error, '');
      render();
    });
    form.addEventListener('focusout', (event) => {
      if (!fieldList.some(([input]) => input === event.target)) return;
      touched.add(event.target);
      render();
    });
    toggle.addEventListener('click', () => {
      password.type = passwordConfirm.type = password.type === 'password' ? 'text' : 'password';
      renderPasswordToggle();
    });
    dialog.addEventListener('cancel', (event) => {
      if (submitting || sending) event.preventDefault();
    });
    dialog.addEventListener('close', () => {
      sentEmail = '';
      form.reset();
      password.type = passwordConfirm.type = 'password';
      setMode('login');
    });
    document.addEventListener('xingxu-preference', (event) => {
      if (event.detail !== 'language') return;
      dialog.querySelector('#auth-heading').textContent = t(
        mode === 'register' ? '建立星序帳號' : '登入星序',
      );
      for (const node of [error, providerStatus]) status(node, node.dataset.message || '');
      renderPasswordToggle();
      render();
    });

    function countdown(button) {
      let seconds = 60;
      button.disabled = true;
      button.dataset.wait = '60';
      button.textContent = '60 s';
      const interval = setInterval(() => {
        if (--seconds > 0) {
          button.dataset.wait = String(seconds);
          button.textContent = seconds + ' s';
          return;
        }
        clearInterval(interval);
        delete button.dataset.wait;
        button.disabled = false;
        button.textContent = t('寄送驗證碼');
      }, 1000);
    }
    const recovery = document.getElementById('recovery');
    const reset = document.getElementById('reset-password');
    const send = document.getElementById('recover-send'),
      message = document.getElementById('recover-message');
    dialog.querySelector('[data-open="recovery"]').onclick = () => {
      reset.elements.email.value = email.value;
    };
    const recoveryFields = ['email', 'code', 'password', 'confirm'];
    const recoveryTouched = new Set();
    function recoveryError(name, problem) {
      reset.elements[name].setAttribute('aria-invalid', String(Boolean(problem)));
      status(document.getElementById('recover-' + name + '-error'), problem);
    }
    function recoveryProblem(name) {
      const value = reset.elements[name].value;
      if (name === 'email') return rules.emailError(value);
      if (name === 'code') return /^\d{6}$/.test(value.trim()) ? '' : '請輸入六位數驗證碼。';
      if (name === 'password') return value
        ? rules.passwordStatus(value).checks.find(check => !check.passed)?.label || ''
        : '請輸入密碼。';
      return value && value === reset.elements.password.value ? '' : '兩次密碼不一致。';
    }
    function validateRecovery(name) {
      const problem = recoveryProblem(name);
      recoveryError(name, problem);
      return !problem;
    }
    reset.addEventListener('input', ({ target }) => {
      if (!recoveryFields.includes(target.name)) return;
      recoveryTouched.add(target.name);
      validateRecovery(target.name);
      if (target.name === 'password' && recoveryTouched.has('confirm')) validateRecovery('confirm');
    });
    recovery.onclose = () => {
      reset.reset();
      recoveryTouched.clear();
      recoveryFields.forEach(name => recoveryError(name, ''));
      message.textContent = '';
    };
    send.onclick = async () => {
      if (!validateRecovery('email')) return reset.elements.email.focus();
      send.disabled = true;
      try {
        await api('/password/forgot', {
          method: 'POST',
          body: JSON.stringify({ email: reset.elements.email.value }),
        });
        message.textContent = t('若信箱已註冊，請於十分鐘內輸入驗證碼。');
        countdown(send);
      } catch (e) {
        message.textContent = t(e.message);
        send.disabled = false;
      }
    };
    reset.onsubmit = async (event) => {
      event.preventDefault();
      const invalid = recoveryFields.filter(name => !validateRecovery(name));
      if (invalid.length) return reset.elements[invalid[0]].focus();
      message.textContent = '';
      const data = Object.fromEntries(new FormData(reset));
      data.email = data.email.trim();
      data.code = data.code.trim();
      delete data.confirm;
      const button = reset.querySelector('[type=submit]');
      button.disabled = true;
      try {
        await api('/password/reset', { method: 'POST', body: JSON.stringify(data) });
        recovery.close();
        setMode('login');
        email.value = data.email;
        password.value = '';
        status(error, '密碼已重設，請重新登入。');
      } catch (e) {
        if (e.status === 422) {
          recoveryError('code', e.message);
          reset.elements.code.focus();
        } else message.textContent = t(e.message);
      } finally {
        button.disabled = false;
      }
    };
    sendCode.addEventListener('click', async () => {
      if (sending || submitting) return;
      touched.add(email);
      serverErrors.delete(email);
      serverErrors.delete(code);
      render();
      if (validation(email)) return email.focus();
      sending = true;
      render();
      try {
        await api('/registration-code', {
          method: 'POST',
          body: JSON.stringify({ email: email.value.trim() }),
        });
        sentEmail = email.value.trim().toLowerCase();
        countdown(sendCode);
        code.value = '';
        touched.delete(code);
      } catch (failure) {
        serverErrors.set(failure.status === 409 ? email : code, failure.message);
      } finally {
        sending = false;
        render();
      }
      if (!serverErrors.size) code.focus();
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting || sending) return;
      const inputs = mode === 'register' ? fieldList.map(([input]) => input) : [email, password];
      serverErrors.clear();
      inputs.forEach((input) => touched.add(input));
      render();
      const invalid = inputs.find(validation);
      if (invalid) return invalid.focus();
      const data = { email: email.value.trim(), password: password.value };
      if (mode === 'register')
        Object.assign(data, {
          nickname: nickname.value.trim(),
          code: code.value.trim(),
          acceptedTerms: acceptedTerms.checked,
        });
      submitting = true;
      status(error, '');
      render();
      let user;
      try {
        ({ user } = await api('/' + mode, { method: 'POST', body: JSON.stringify(data) }));
      } catch (failure) {
        const input = {
          401: password,
          409: failure.message.includes('名稱') ? nickname : email,
          422: code,
        }[failure.status];
        if (input) serverErrors.set(input, failure.message);
        else status(error, failure.message);
      } finally {
        submitting = false;
        render();
      }
      if (!user) return;
      dialog.close();
      await onAuthenticated(user);
    });
    setMode('login');
  };
})();
