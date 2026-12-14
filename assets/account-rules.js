(function (root, factory) {
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.XingxuAccountRules = rules;
})(typeof window === 'object' ? window : globalThis, function () {
  const passwordRules = [
    { id: 'length', label: '10～128 個字元', test: value => value.length >= 10 && value.length <= 128 },
    { id: 'upper', label: '至少一個英文大寫字母（A–Z）', test: value => /[A-Z]/.test(value) },
    { id: 'lower', label: '至少一個英文小寫字母（a–z）', test: value => /[a-z]/.test(value) },
    { id: 'number', label: '至少一個數字（0–9）', test: value => /[0-9]/.test(value) },
    { id: 'symbol', label: '至少一個特殊符號（例如 ! @ # $）', test: value => /[\p{P}\p{S}]/u.test(value) },
    { id: 'spaces', label: '不可包含空白或控制字元', test: value => value.length > 0 && !/[\s\p{C}]/u.test(value) }
  ];

  function passwordStatus(input) {
    const value = typeof input === 'string' ? input : '';
    const checks = passwordRules.map(rule => ({ id: rule.id, label: rule.label, passed: rule.test(value) }));
    const valid = checks.every(check => check.passed);
    let strength = value ? (checks.filter(check => check.passed).length >= 5 && value.length >= 10 ? 2 : 1) : 0;
    if (valid) {
      const predictable = /(password|qwerty|12345|abcde)/i.test(value) || /(.)\1{3}/u.test(value);
      strength = predictable ? 2 : value.length >= 16 && new Set(value).size >= 10 ? 4 : 3;
    }
    return { valid, checks, strength, label: ['尚未輸入', '弱', '普通', '良好', '強'][strength] };
  }

  function nicknameStatus(input) {
    const value = typeof input === 'string' ? input : '';
    const name = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
    const key = name.toLowerCase();
    const valid = name.length >= 2 && name.length <= 24 && !/\p{C}/u.test(value);
    return { valid, name, key, error: valid ? '' : '帳號名稱需 2～24 個字元，且不可包含隱藏控制字元。' };
  }

  function emailError(input) {
    const email = typeof input === 'string' ? input.trim() : '';
    if (!email) return '請輸入電子信箱。';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '請輸入有效的電子信箱。';
    return '';
  }

  return { passwordStatus, nicknameStatus, emailError };
});
