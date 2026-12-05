// ReelX trends: collects what people search and read, lets the AI pick the 5 topics
// that suit ReelX formats, writes a script for each and stores the result in KV.
export const REGIONS = {
  KZ: { name: 'Казахстан', geos: ['KZ'], wiki: 'kk' },
  RU: { name: 'Россия', geos: ['RU'], wiki: 'ru' },
  FI: { name: 'Финляндия', geos: ['FI'], wiki: 'fi' },
  WORLD: { name: 'Весь мир', geos: ['US', 'GB', 'IN'], wiki: 'en' }
};
export const PERIODS = ['day', 'week'];
export const TEMPLATES = ['5 фактов', '10 фактов', 'ТОП-5', 'Викторина', 'Миф или правда', 'А вы знали?', 'История', 'Этот день в истории', 'Сравнение', 'Новости'];
const UA = 'ReelX-AI-trends/1.0 (https://aslipixel.github.io/ty-aika/reelx-ai/)';

async function get(url, type = 'json') {
  const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: type === 'json' ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(url + ' → HTTP ' + response.status);
  return type === 'json' ? response.json() : response.text();
}
const decode = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const tag = (xml, name) => { const m = new RegExp('<' + name + '>([\\s\\S]*?)</' + name + '>').exec(xml); return m ? decode(m[1]) : ''; };

async function googleTrends(geo) {
  const xml = await get('https://trends.google.com/trending/rss?geo=' + geo, 'text');
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 20).map(([, item]) => ({
    title: tag(item, 'title'),
    news: tag(item, 'ht:news_item_title'),
    metric: (tag(item, 'ht:approx_traffic') || '').replace(/\+$/, '+') + ' запросов в Google (' + geo + ')',
    source: 'Google Trends'
  })).filter(x => x.title);
}

function dayParts(date) {
  return [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, '0'), String(date.getUTCDate()).padStart(2, '0')];
}
async function wikiMostRead(lang, days) {
  const totals = new Map();
  for (let i = 1; i <= days; i++) {
    const [y, m, d] = dayParts(new Date(Date.now() - i * 86400000));
    try {
      const data = await get(`https://api.wikimedia.org/feed/v1/wikipedia/${lang}/featured/${y}/${m}/${d}`);
      for (const a of data.mostread?.articles || []) {
        const title = a.titles?.normalized || a.title;
        if (!title || title.includes(':')) continue;
        const prev = totals.get(title) || { title, views: 0, about: a.description || '' };
        prev.views += a.views || 0;
        totals.set(title, prev);
      }
    } catch (e) { /* one missing day must not stop the build */ }
  }
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' млн' : n >= 1e3 ? Math.round(n / 1e3) + ' тыс.' : String(n);
  return [...totals.values()].sort((a, b) => b.views - a.views).slice(0, 25).map(a => ({
    title: a.title, news: a.about, metric: fmt(a.views) + ' просмотров в Википедии (' + lang + ') за ' + (days === 1 ? 'сутки' : days + ' дней'), source: 'Википедия'
  }));
}

async function pickWithAI(env, region, period, candidates) {
  const list = candidates.map((c, i) => `${i}. ${c.title}${c.news ? ' — ' + c.news : ''} [${c.source}]`).join('\n').slice(0, 9000);
  const prompt = `Ты редактор коротких познавательных роликов (Reels, Shorts, TikTok) приложения ReelX.
Вот что сейчас ищут и читают: регион «${REGIONS[region].name}», период «${period === 'week' ? 'неделя' : 'сутки'}».
${list}

Выбери 5 тем, из которых получится лучший познавательный ролик на 30 секунд.
Нельзя: смерти и трагедии, войны и политика, преступления, болезни конкретных людей, 18+, азартные игры, реклама брендов.
Предпочитай: науку, природу, космос, историю, технологии, игры и кино, спорт, праздники, рекорды.
Для каждой темы выбери шаблон строго из списка: ${TEMPLATES.join(', ')}.
Правила: новость или наука → «5 фактов»; игра, фильм, слух → «Миф или правда» или «Викторина»; дата или праздник → «Этот день в истории»; рейтинг → «ТОП-5».
Ответ — только JSON: {"items":[{"id":номер из списка,"title":"короткое название по-русски","template":"шаблон","hook":"цепляющая первая фраза до 10 слов","script":"текст диктора на 30 секунд, 60–75 слов, по-русски, факты отдельными строками","query":"2–4 английских слова для поиска фонового видео на Pixabay"}]}`;
  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { Authorization: 'Bearer ' + env.DEEPSEEK_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: env.DEEPSEEK_MODEL || 'deepseek-chat', response_format: { type: 'json_object' }, max_tokens: 3000, messages: [{ role: 'user', content: prompt }] })
  });
  if (!response.ok) throw new Error('DeepSeek HTTP ' + response.status);
  const data = await response.json();
  const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
  return (parsed.items || []).filter(x => candidates[x.id] && TEMPLATES.includes(x.template) && x.script).slice(0, 5);
}

async function pixabayVideo(env, query) {
  if (!env.PIXABAY_API_KEY || !query) return null;
  try {
    const url = new URL('https://pixabay.com/api/videos/');
    url.search = new URLSearchParams({ key: env.PIXABAY_API_KEY, q: String(query).slice(0, 100), per_page: '3', safesearch: 'true' });
    const hit = (await get(url.toString())).hits?.[0];
    return hit ? { url: hit.videos?.small?.url || hit.videos?.tiny?.url, page: hit.pageURL, author: hit.user } : null;
  } catch (e) { return null; }
}

export async function buildTrends(env, region, period) {
  const cfg = REGIONS[region];
  const days = period === 'week' ? 7 : 1;
  const sources = await Promise.allSettled([...cfg.geos.map(googleTrends), wikiMostRead(cfg.wiki, days)]);
  const seen = new Set(), candidates = [];
  for (const s of sources) if (s.status === 'fulfilled') for (const c of s.value) {
    const key = c.title.toLowerCase();
    if (!seen.has(key)) { seen.add(key); candidates.push(c); }
  }
  if (!candidates.length) throw new Error('Источники трендов не ответили');
  const picked = await pickWithAI(env, region, period, candidates);
  const items = [];
  for (const p of picked) {
    const c = candidates[p.id];
    items.push({ title: String(p.title).slice(0, 80), template: p.template, hook: String(p.hook || '').slice(0, 120), script: String(p.script).slice(0, 1500), query: String(p.query || '').slice(0, 60), trend: c.title, source: c.source, metric: c.metric, video: await pixabayVideo(env, p.query) });
  }
  const result = { region, regionName: cfg.name, period, generatedAt: new Date().toISOString(), items };
  await env.TRENDS.put(`trends:${region}:${period}`, JSON.stringify(result));
  return result;
}

export async function readTrends(env, region, period) {
  return env.TRENDS.get(`trends:${region}:${period}`, 'json');
}

// One cron entry per region keeps each run well under the Workers subrequest limit.
export const CRON_REGION = { '0 3 * * *': 'RU', '10 3 * * *': 'KZ', '20 3 * * *': 'FI', '30 3 * * *': 'WORLD' };
