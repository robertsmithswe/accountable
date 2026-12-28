// Sample data and small chart helpers shared by the three mockups.
// Every total is worked out from the deals below, so the figures agree on both screens.
const TODAY = new Date(2026, 11, 28), YEAR = 2026;
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const STAGES = [['New','#06D6A0'],['Qualified','#FFC145'],['Proposal','#F78C6B'],['Negotiation','#118AB2'],['Won','#073B4C'],['Lost','#8FA3AA']]
  .map(([name, color]) => ({ name, color }));
const OPEN = STAGES.slice(0, 4);
const deal = (stage, name, org, contact, value, prob, y, m, d, reached) =>
  ({ stage, name, org, contact, value, prob, date: new Date(y, m - 1, d), reached: reached ?? Math.min(stage, 4) });
const DEALS = [
  deal(0,'Fleet tracking pilot','Haldane Freight','Dana Whitlock',32000,10,2027,1,30),
  deal(0,'Annual support plan','Brightwater Pools','Owen Achebe',9600,10,2026,12,18),
  deal(0,'Warehouse sensors','Fennimore Foods','Marcus Bell',24000,10,2027,2,26),
  deal(0,'Website refresh','Larkspur Dental','Elena Voss',12500,15,2027,2,12),
  deal(0,'Staff scheduling','Copper Kettle Cafes','Joel Tran',18000,10,2027,3,5),
  deal(1,'Inventory system','Osprey Outdoor','Nadia Karim',46000,25,2027,2,20),
  deal(1,'Store lighting upgrade','Juniper Home','Tom Ferrall',27500,25,2026,12,22),
  deal(1,'Payroll migration','Tolland & Price','Grace Liu',38000,30,2027,2,6),
  deal(1,'Booking portal','Meridian Physio','Sam Okafor',21000,25,2027,1,28),
  deal(2,'Dispatch software','Haldane Freight','Dana Whitlock',72000,50,2027,1,30),
  deal(2,'Clinic records upgrade','Larkspur Dental','Elena Voss',54000,50,2027,1,23),
  deal(2,'Point of sale','Copper Kettle Cafes','Joel Tran',41000,50,2027,1,9),
  deal(2,'Client portal','Tolland & Price','Grace Liu',33000,60,2027,1,16),
  deal(3,'Cold chain monitoring','Fennimore Foods','Marcus Bell',86000,75,2027,1,8),
  deal(3,'Site safety program','Ridgeway Builders','Priya Raman',48000,75,2026,12,19),
  deal(3,'Loyalty app','Osprey Outdoor','Nadia Karim',39500,80,2027,1,14),
  // Won, newest first
  deal(4,'Route planning','Haldane Freight','Dana Whitlock',64000,100,2026,12,21),
  deal(4,'Pump maintenance','Brightwater Pools','Owen Achebe',38000,100,2026,12,15),
  deal(4,'Project tracker','Ridgeway Builders','Priya Raman',29000,100,2026,12,4),
  deal(4,'Showroom displays','Juniper Home','Tom Ferrall',42000,100,2026,11,26),
  ...[[1,18,24],[2,31],[3,22,36,14],[4,28,19],[5,44,26,17],[6,52,21],[7,33,29,12],[8,38],[9,47,31,24],[10,36,58,19],[11,27,35,16]]
    .reverse().flatMap(([m, ...v]) => v.map((k, i) => deal(4,'Earlier deal','','',k * 1000,100,2026,m,20 - i * 6))),
  // Lost, newest first; the last figure is the furthest stage each one reached
  deal(5,'Kiosk rollout','Meridian Physio','Sam Okafor',26000,0,2026,12,10,2),
  deal(5,'Data backup','Tolland & Price','Grace Liu',14000,0,2026,11,18,1),
  deal(5,'Trade portal','Juniper Home','Tom Ferrall',57000,0,2026,10,30,3),
  deal(5,'Menu boards','Copper Kettle Cafes','Joel Tran',19500,0,2026,10,2,0),
  deal(5,'Earlier deal','','',44000,0,2026,8,14,2), deal(5,'Earlier deal','','',62000,0,2026,6,9,1),
  deal(5,'Earlier deal','','',35000,0,2026,5,20,0), deal(5,'Earlier deal','','',48000,0,2026,3,11,1),
];
const fu = (type, text, who, on, m, d, y = 2026) => ({ type, text, who, on, date: new Date(y, m - 1, d) });
const FOLLOWUPS = [
  fu('Call','Go over the revised quote','Priya Raman','Site safety program',12,23), fu('Email','Ask for a new start date','Tom Ferrall','Store lighting upgrade',12,24),
  fu('Call','Agree the contract terms','Marcus Bell','Cold chain monitoring',12,28), fu('Email','Send the updated proposal','Elena Voss','Clinic records upgrade',12,28),
  fu('Call','Confirm the pilot depots','Dana Whitlock','Dispatch software',12,29), fu('Email','Share two references','Grace Liu','Client portal',12,30),
  fu('Call','Check the budget is approved','Nadia Karim','Loyalty app',1,4,2027), fu('Email','Send the hardware list','Joel Tran','Point of sale',1,5,2027),
];
const ACTIVITY = [
  ['Stage','Moved from Proposal to Negotiation','Loyalty app','Today, 9:40 AM'], ['Call','Talked through delivery dates with Marcus Bell','Cold chain monitoring','Today, 9:15 AM'],
  ['Email','Sent pricing for 14 depots','Dispatch software','Dec 24, 3:20 PM'], ['Note','Needs sign-off from both partners','Client portal','Dec 23, 11:05 AM'],
  ['Stage','Moved from Negotiation to Won','Route planning','Dec 21, 4:30 PM'], ['Call','First call with Sam Okafor','Booking portal','Dec 21, 10:00 AM'],
].map(([type, text, on, when]) => ({ type, text, on, when }));

const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
const usdK = n => n === 0 ? '$0' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + Math.round(n / 1000) + 'K';
const day = d => MONTHS[d.getMonth()] + ' ' + d.getDate() + (d.getFullYear() !== YEAR ? ', ' + d.getFullYear() : '');
const daysLate = d => Math.round((TODAY - d) / 864e5);
const isLate = d => d.stage < 4 && daysLate(d.date) > 0;
const inStage = i => DEALS.filter(d => d.stage === i);
const value = a => sum(a, d => d.value), expected = a => sum(a, d => d.value * d.prob / 100);
const openDeals = DEALS.filter(d => d.stage < 4), won = inStage(4), lost = inStage(5);
const byMonth = MONTHS.map((_, m) => won.filter(d => d.date.getMonth() === m));
const FUNNEL = STAGES.slice(0, 5).map((s, i) => ({ ...s, value: value(DEALS.filter(d => d.reached >= i)) }));
const T = { open: value(openDeals), exp: expected(openDeals), won: value(won), nWon: won.length, winRate: Math.round(won.length / (won.length + lost.length) * 100),
  late: openDeals.filter(isLate).length };
const due = { overdue: FOLLOWUPS.filter(f => daysLate(f.date) > 0), today: FOLLOWUPS.filter(f => daysLate(f.date) === 0), next: FOLLOWUPS.filter(f => daysLate(f.date) < 0) };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const ICON = Object.fromEntries(Object.entries({
  Dashboard:'<path d="M4 19V11M10 19V5M16 19v-6M21 19H3"/>', Organizations:'<path d="M5 20V5h9v15M14 10h5v10M8 9h3M8 13h3M3 20h18"/>',
  Contacts:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-4 3.4-6 7-6s6.400 2 7 6"/>', Deals:'<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>', Pipeline:'<path d="M5 5v14M12 5v9M19 5v5" stroke-width="4"/>',
  Call:'<path d="M6 4h3l2 5-2 1.500c1 2 2.500 3.500 4.500 4.500L15 13l5 2v3c0 1-1 2-2 2C11 20 4 13 4 6c0-1 1-2 2-2z"/>', Email:'<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
  Note:'<path d="M6 4h12v16H6zM9 9h6M9 13h6"/>', Stage:'<path d="M4 12h15M13 6l6 6-6 6"/>' }).map(([k, v]) =>
  [k, `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${v}</svg>`]));
const nav = () => ['Dashboard','Organizations','Contacts','Deals','Pipeline'].map(n => {
  const live = n === 'Dashboard' || n === 'Pipeline';
  return `<a ${live ? `href="#${n.toLowerCase()}"` : 'title="Not in this mockup"'} data-nav="${n.toLowerCase()}">${ICON[n]}<span>${n}</span></a>`; }).join('');
const lateTag = d => isLate(d) ? `<span class="late">${plural(daysLate(d.date), 'day')} late</span>` : '';

function lineChart(el, { height = 240, color = '#118AB2' } = {}) {
  const w = el.clientWidth, L = 48, R = 34, top = 26, B = 28, v = byMonth.map(value), max = Math.ceil(Math.max(...v) / 5e4) * 5e4;
  const x = i => L + 12 + i * (w - L - R - 12) / 11, y = n => top + (height - top - B) * (1 - n / max), band = (w - L - R) / 11;
  const line = v.map((n, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(n)).join(''), peak = v.lastIndexOf(Math.max(...v));
  let s = [0, max / 2, max].map(n => `<path d="M${L} ${y(n)}H${w}" stroke="#E3EAEC"/><text x="0" y="${y(n) + 4}">${usdK(n)}</text>`).join('');
  s += `<path d="${line}L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z" fill="${color}" opacity=".1"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>`;
  v.forEach((n, i) => {
    const show = i === peak || i === 11;
    if (show) s += `<circle cx="${x(i)}" cy="${y(n)}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/><text class="strong" text-anchor="middle" x="${x(i)}" y="${y(n) - 12}">${usdK(n)}</text>`;
    s += `<text text-anchor="middle" x="${x(i)}" y="${height - 6}">${MONTHS[i]}</text><rect class="hit" rx="6" x="${x(i) - band / 2}" y="${top}" width="${band}" height="${height - top - B}" data-tip="${MONTHS[i]} ${YEAR}: ${usd(n)} won"/>`;
  });
  el.innerHTML = `<svg width="${w}" height="${height}" role="img" aria-label="Revenue won each month in ${YEAR}">${s}</svg>`;
}
function barChart(el, { height = 200, color = '#06D6A0' } = {}) {
  const w = el.clientWidth, top = 22, B = 28, v = byMonth.map(a => a.length), max = Math.max(...v), band = w / 12, bw = Math.min(24, band * .6);
  const h = n => (height - top - B) * n / max, base = height - B;
  el.innerHTML = `<svg width="${w}" height="${height}" role="img" aria-label="Deals won each month in ${YEAR}"><path d="M0 ${base}H${w}" stroke="#CDD8DB"/>` + v.map((n, i) => {
    const x = i * band + (band - bw) / 2, t = base - h(n);
    return `<path d="M${x} ${base}V${t + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${base}Z" fill="${color}"/><text class="strong" text-anchor="middle" x="${x + bw / 2}" y="${t - 7}">${n}</text>
      <text text-anchor="middle" x="${x + bw / 2}" y="${height - 8}">${band < 32 ? MONTHS[i][0] : MONTHS[i]}</text><rect class="hit" rx="6" x="${i * band}" y="${top}" width="${band}" height="${base - top}" data-tip="${MONTHS[i]} ${YEAR}: ${plural(n, 'deal')} won"/>`;
  }).join('') + '</svg>';
}
const segBar = () => `<div class="seg">${OPEN.map((s, i) => { const v = value(inStage(i));
  return `<div style="flex:${v};background:${s.color};color:${i === 3 ? '#fff' : '#073B4C'}" class="num" data-tip="${s.name}: ${usd(v)} open, ${usd(expected(inStage(i)))} expected">${usdK(v)}</div>`; }).join('')}</div>`;

const $ = id => document.getElementById(id);
function start(drawCharts) {
  document.querySelectorAll('nav').forEach(n => n.innerHTML = nav());
  document.body.insertAdjacentHTML('beforeend', '<div id="tip"></div>');
  const show = () => { const v = location.hash === '#pipeline' ? 'pipeline' : 'dashboard'; document.body.className = v;
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === v)); if (v === 'dashboard') drawCharts(); scrollTo(0, 0); };
  addEventListener('hashchange', show); addEventListener('resize', show); show();
  addEventListener('mousemove', e => { const t = e.target.closest?.('[data-tip]'), tip = $('tip'); tip.style.opacity = t ? 1 : 0; if (!t) return;
    tip.textContent = t.dataset.tip; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = e.clientY - 38 + 'px'; });
}
