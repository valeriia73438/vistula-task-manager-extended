let configPromise;

async function loadConfig() {
  const response = await fetch('./config.json', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Could not load config.json.');
  const config = await response.json();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.supabaseUrl) ||
      !config.supabasePublishableKey?.startsWith('sb_publishable_')) {
    throw new Error('Set the Supabase Project URL and public publishable key in config.json.');
  }
  return config;
}

export async function request(table, { query = {}, method = 'GET', body } = {}) {
  const config = await (configPromise ??= loadConfig().catch(error => { configPromise = undefined; throw error; }));
  const url = new URL(`/rest/v1/${encodeURIComponent(table)}`, config.supabaseUrl);
  url.search = new URLSearchParams(query);
  const headers = { apikey: config.supabasePublishableKey };
  if (method !== 'GET') headers.Prefer = 'return=representation';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, {
    method, headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.code === '23505' ? 'A category with this name already exists.' : error.message || `Supabase request failed (HTTP ${response.status}).`);
  }
  return response.status === 204 ? [] : response.json();
}

export async function listRows(table, select = '*', filters = {}) {
  const rows = [];
  let lastId = '0';
  while (true) {
    const page = await request(table, {
      query: { ...filters, select, id: `gt.${lastId}`, order: 'id.asc', limit: '500' }
    });
    if (!Array.isArray(page)) throw new Error('The API returned an invalid list.');
    if (!page.length) return rows;
    rows.push(...page);
    lastId = String(page.at(-1).id);
  }
}
