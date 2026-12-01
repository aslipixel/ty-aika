const secretNames = { deepseek: 'DEEPSEEK_API_KEY', gemini: 'GEMINI_API_KEY', pixabay: 'PIXABAY_API_KEY' };

export class AccessError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.status = status;
  }
}

async function digest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

async function matches(a, b) {
  const [left, right] = await Promise.all([digest(a), digest(b)]);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

// Personal credentials always take precedence. An invalid personal key must
// never silently fall back to a server credential, including on provider errors.
export async function resolveCredential(request, env, provider) {
  const secretName = secretNames[provider];
  if (!secretName) throw new AccessError('Неизвестный сервис.', 400);
  const personal = request.headers.get('X-Provider-Key');
  if (personal !== null) {
    if (!personal.trim() || personal.length > 512 || /[\r\n]/.test(personal)) {
      throw new AccessError('Введите личный API-ключ.', 400);
    }
    return { key: personal.trim(), owner: false, provider };
  }
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!env.OWNER_ACCESS_TOKEN || token.length < 32 || token.length > 512 ||
      !await matches(token, env.OWNER_ACCESS_TOKEN)) {
    throw new AccessError('Добавьте свой API-ключ или войдите как владелец.');
  }
  if (!env[secretName]) throw new AccessError('Ключ сервиса ещё не настроен.', 503);
  return { key: env[secretName], owner: true, provider };
}
