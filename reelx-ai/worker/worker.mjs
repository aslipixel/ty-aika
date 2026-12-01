import { resolveCredential, AccessError } from './credentials.mjs';
const origin = 'https://aslipixel.github.io';
async function upstream(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(55000) });
  if (!response.ok) throw new AccessError('Сервис ' + new URL(url).pathname + ' вернул HTTP ' + response.status + '. Проверьте ключ и квоту.', response.status === 429 ? 429 : response.status === 503 ? 503 : 502);
  return response.json();
}
export default {
  async fetch(request, env) {
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Provider-Key', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
    const reply = (data, status = 200) => Response.json(data, { status, headers });
    try {
      if (request.headers.has('Origin') && request.headers.get('Origin') !== origin) return reply({ error: 'Доступ запрещён.' }, 403);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      if (request.method === 'GET') return reply({ service: 'ReelX AI', status: 'ready' });
      if (request.method !== 'POST' || new URL(request.url).pathname !== '/api') return reply({ error: 'Маршрут не найден.' }, 404);
      if (!(await env.API_RATE.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' })).success) return reply({ error: 'Слишком много запросов. Повторите через минуту.' }, 429);
      const raw = await request.text();
      if (raw.length > 12000) return reply({ error: 'Слишком длинный запрос.' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return reply({ error: 'Некорректный JSON.' }, 400); }
      if (!body || !['script', 'ideas', 'media', 'models'].includes(body.action)) return reply({ error: 'Неизвестное действие.' }, 400);
      const provider = body.action === 'media' ? 'pixabay' : body.provider || 'deepseek';
      const credential = await resolveCredential(request, env, provider);
      if (provider === 'pixabay') {
        const url = new URL(body.kind === 'video' ? 'https://pixabay.com/api/videos/' : 'https://pixabay.com/api/');
        url.search = new URLSearchParams({ key: credential.key, q: String(body.topic || '').slice(0,100), per_page: '6', safesearch: 'true' });
        const result = await upstream(url, { cf: { cacheTtl: 86400, cacheEverything: true } });
        return reply({ provider, media: result.hits.map(item => ({ url: item.videos?.small?.url || item.webformatURL, page: item.pageURL, author: item.user, kind: item.videos ? 'video' : 'image' })) });
      }
      if (!['deepseek', 'gemini'].includes(provider)) throw new AccessError('Выберите DeepSeek или Gemini.', 400);
      const prompt = 'Ответь по-русски. ' + (body.action === 'ideas' ? 'Предложи пять идей ролика.' : 'Напиши готовый сценарий ролика с репликами и описанием кадров.') + '\nТема: ' + String(body.topic || '').slice(0,4000) + '\nФормат: ' + String(body.preset || '').slice(0,200) + '\nДлительность: ' + Math.min(600, Math.max(10, Number(body.duration) || 30)) + ' секунд. Сложность: ' + String(body.difficulty || '').slice(0,100);
      let text;
      if (provider === 'deepseek') {
        const data = await upstream('https://api.deepseek.com/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + credential.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: env.DEEPSEEK_MODEL || 'deepseek-chat', messages: [{ role: 'user', content: prompt }], max_tokens: 1800 }) });
        text = data.choices?.[0]?.message?.content;
      } else {
        const models = await upstream('https://generativelanguage.googleapis.com/v1beta/models', { headers: { 'x-goog-api-key': credential.key } });
        if (body.action === 'models') return reply({ models: models.models?.map(item => item.name) });
        const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
        if (!model) throw new AccessError('Для ключа Gemini нет доступной текстовой модели.', 502);
        const data = await upstream('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': credential.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 2400 } }) });
        text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('');
      }
      if (!text) throw new AccessError('Сервис вернул пустой ответ. Попробуйте другую тему.', 502);
      return reply({ text, provider });
    } catch (error) {
      return reply({ error: error instanceof AccessError ? error.message : 'Запрос не выполнен. Повторите позже.' }, error.status || 502);
    }
  }
};


