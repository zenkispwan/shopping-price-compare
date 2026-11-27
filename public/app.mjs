import { currencies, convert, compare, parseRates } from './math.mjs';

const el = id => document.getElementById(id);
const inputs = ['location','usPrice','caPrice','usDiscount','usExtra','caDiscount','caExtra'];
const keys = ['usd','cad','seattle','tulalip','vancouver','fee'];
const defaults = { usd:33.04, cad:23.28, seattle:10.55, tulalip:9.10, vancouver:12, fee:1.5 };
const prefix = 'us-ca-shopping-compare:';
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; }
  catch { return false; }
}
let config = { ...defaults, ...read('config', {}) };
let latest = read('rates', null);
let records = read('records', []);
let activeCurrency = 'USD';
let requestPending = false;
let rateNotice = '';
el('auto').checked = read('auto', true);

const price = id => {
  const field = el(id);
  return field.validity.valid && Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : null;
};
const money = (amount, currency) => new Intl.NumberFormat('zh-TW', {
  style:'currency', currency, minimumFractionDigits:2, maximumFractionDigits:2
}).format(amount);

function showConfig() {
  for (const key of keys) el(key).value = config[key];
  for (const key of ['usd','cad']) el(key).disabled = el('auto').checked;
}

function rateInfo() {
  const values = 'USD 1 = ' + config.usd.toFixed(4) + ' TWD / CAD 1 = ' + config.cad.toFixed(4) + ' TWD';
  const source = !el('auto').checked ? '手動匯率' : latest
    ? '公布日 USD ' + latest.usdDate + '、CAD ' + latest.cadDate
    : '前次報告參考值（2026/11/27 帶入，原始報價日未載明）';
  el('rateLabel').textContent = values + '｜' + source + (rateNotice ? '｜' + rateNotice : '');
}

function render() {
  const fee = config.fee;
  const result = compare(
    { price:price('usPrice'), tax:config[el('location').value], fee, discount:price('usDiscount') ?? 0, extra:price('usExtra') ?? 0 },
    { price:price('caPrice'), tax:config.vancouver, fee, discount:price('caDiscount') ?? 0, extra:price('caExtra') ?? 0 },
    config
  );
  for (const [side, currency] of [['us','USD'], ['ca','CAD']]) {
    const total = result[side + 'Total'];
    el(side + 'Total').textContent = total === null ? '—' : money(total,'TWD');
    el(side + 'Local').textContent = total === null ? '' : money(result[side + 'Local'],currency);
  }
  const { usTotal, caTotal, usLimit, caLimit } = result;
  const gap = Math.abs(Math.round(usTotal * 100) - Math.round(caTotal * 100)) / 100;
  el('verdict').textContent = usTotal === null || caTotal === null ? '輸入任一地標價即可試算'
    : gap === 0 ? '兩地成本相同' : (usTotal < caTotal ? '美國' : '加拿大') + '省 ' + money(gap,'TWD');
  el('usThreshold').textContent = usLimit !== null ? '美國損益平衡 ' + money(usLimit,'USD')
    : caTotal !== null ? (caTotal > 0 ? '美國全額折抵，任何標價皆較低' : '兩地成本皆為零') : '';
  el('caThreshold').textContent = caLimit !== null ? '加拿大損益平衡 ' + money(caLimit,'CAD')
    : usTotal !== null ? (usTotal > 0 ? '加拿大全額折抵，任何標價皆較低' : '兩地成本皆為零') : '';
  const amount = price('convert' + activeCurrency);
  for (const currency of currencies) {
    if (currency !== activeCurrency) {
      el('convert' + currency).value = amount === null ? '' : convert(amount,activeCurrency,currency,config).toFixed(2);
    }
  }
  rateInfo();
  return result;
}

function applyLatest() {
  if (latest) {
    config.usd = latest.usd;
    config.cad = latest.cad;
  }
  showConfig();
  render();
}

async function refresh() {
  if (!el('auto').checked || requestPending) return;
  requestPending = true;
  el('refresh').disabled = true;
  rateNotice = '更新中';
  rateInfo();
  try {
    const response = await fetch((location.hostname === 'shopping-compare.zenkispwan.com' || location.hostname.endsWith('.workers.dev')) ? './rates' : 'https://api.frankfurter.dev/v2/rates?base=TWD&quotes=USD,CAD', {
      cache:'no-store', signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Rate request failed');
    latest = parseRates(await response.json());
    write('rates', latest);
    rateNotice = '';
    if (el('auto').checked) applyLatest();
  } catch {
    rateNotice = latest ? '更新失敗，沿用上次取得的匯率' : '更新失敗，沿用備用參考值';
  } finally {
    requestPending = false;
    el('refresh').disabled = false;
    rateInfo();
  }
}

el('prices').addEventListener('submit', event => event.preventDefault());
el('assumptions').addEventListener('submit', event => event.preventDefault());
el('prices').addEventListener('input', render);
el('assumptions').addEventListener('input', event => {
  const key = event.target.id;
  if (!keys.includes(key) || price(key) === null) return;
  config[key] = price(key);
  write('config',config);
  render();
});
el('auto').addEventListener('change', () => {
  write('auto', el('auto').checked);
  rateNotice = '';
  if (el('auto').checked) {
    if (!latest) Object.assign(config, { usd:defaults.usd, cad:defaults.cad });
    applyLatest();
    refresh();
  } else {
    write('config',config);
    showConfig();
    render();
  }
});
el('refresh').addEventListener('click', () => {
  if (!el('auto').checked) {
    el('auto').checked = true;
    el('auto').dispatchEvent(new Event('change'));
  } else refresh();
});
window.addEventListener('online', refresh);
setInterval(() => { if (!document.hidden) refresh(); }, 15 * 60 * 1000);

for (const currency of currencies) {
  el('convert' + currency).addEventListener('input', () => {
    activeCurrency = currency;
    render();
  });
}

function drawRecords() {
  const list = el('recordList');
  list.replaceChildren();
  if (!records.length) {
    const empty = document.createElement('li');
    empty.textContent = '目前沒有紀錄。';
    list.append(empty);
  }
  for (const record of records) {
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = record.name;
    const info = document.createElement('div');
    const location = record.inputs.location === 'seattle' ? 'Seattle' : 'Tulalip';
    info.textContent = new Date(record.savedAt).toLocaleString('zh-TW') + ' · ' +
      [ [location, 'USD', record.inputs.usPrice, record.usTotal], ['Vancouver', 'CAD', record.inputs.caPrice, record.caTotal] ]
        .filter(([, , , total]) => total !== null)
        .map(([place, currency, amount, total]) => place + ' ' + money(Number(amount), currency) + '（約 ' + money(total,'TWD') + '）')
        .join(' / ');
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.textContent = '載回試算';
    restore.onclick = () => {
      for (const key of inputs) el(key).value = record.inputs[key];
      config = { ...record.config };
      el('auto').checked = false;
      write('auto',false);
      write('config',config);
      rateNotice = '載入紀錄時的設定';
      showConfig();
      render();
      el('compare').scrollIntoView();
      el('usPrice').focus({ preventScroll:true });
    };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '刪除';
    remove.onclick = () => {
      if (!window.confirm('刪除「' + record.name + '」的紀錄？')) return;
      const remaining = records.filter(item => item.id !== record.id);
      if (write('records',remaining)) {
        records = remaining;
        drawRecords();
        el('recordStatus').textContent = '紀錄已刪除。';
      } else el('recordStatus').textContent = '無法更新本機紀錄。';
    };
    row.append(title,info,restore,remove);
    list.append(row);
  }
}

el('saveForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = el('itemName').value.trim();
  if (!name || !el('prices').reportValidity() || (price('usPrice') === null && price('caPrice') === null)) {
    el('recordStatus').textContent = '請填商品名稱與至少一地的有效標價。';
    return;
  }
  const { usTotal, caTotal } = render();
  const updated = [{
    id:crypto.randomUUID(), name, savedAt:new Date().toISOString(), usTotal, caTotal,
    inputs:Object.fromEntries(inputs.map(key => [key,el(key).value])),
    config:{ ...config }
  }, ...read('records',records)];
  if (write('records',updated)) {
    records = updated;
    el('itemName').value = '';
    el('recordStatus').textContent = '已儲存到這台裝置。';
    drawRecords();
  } else el('recordStatus').textContent = '瀏覽器無法儲存紀錄。';
});

if (el('auto').checked && !latest) Object.assign(config, {usd:defaults.usd, cad:defaults.cad});
if (el('auto').checked) applyLatest();
else { showConfig(); render(); }
drawRecords();
refresh();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => { el('offline').textContent = '已準備離線使用，可從瀏覽器選單加入主畫面。'; })
    .catch(() => { el('offline').textContent = '此瀏覽器目前無法啟用離線模式。'; });
}