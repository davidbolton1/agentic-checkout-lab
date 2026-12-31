'use strict';
const $ = (id) => document.getElementById(id);
const strokes = {
  sliders:
    '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  code: '<path d="m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-1Z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  user: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-2a6 5 0 0 1 6-5h3a6 5 0 0 1 6 5v2"/>',
  agent:
    '<path d="M7 18 3 21V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7Z"/><path d="M7.5 8.5h9m-9 4h5.5"/>',
  store:
    '<path d="M4 12v9h16v-9M2 9l2-6h16l2 6a3.35 3.35 0 0 1-6.68 0 3.33 3.33 0 0 1-6.64 0A3.35 3.35 0 0 1 2 9ZM9 21v-5h6v5M9.5 3 8.68 9m5.82-6 .82 6"/>',
  bank: '<path d="m2 8 10-6 10 6H2Zm1 13h18M5 11v7m4.7-7v7m4.6-7v7m4.7-7v7"/>',
  shield: '<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 12l2 2 4-5"/>',
  reset: '<path d="M3 4v6h6M3.5 10a9 9 0 1 1 .4 6"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  bag: '<path d="M4 7h16l1 14H3ZM8 8V6a4 4 0 0 1 8 0v2"/>',
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
  strokes[k] +
  '</svg>';
document.querySelectorAll('[data-i]').forEach((i) => (i.innerHTML = icon(i.dataset.i)));
const btn = (action, label, cls = '') =>
  '<button class="' + cls + '" data-do="' + action + '">' + label + '</button>';
const card = (ico, heading, id, body) =>
  '<div class="card"><div class="cardTop"><span>' +
  icon(ico) +
  heading +
  '</span><small>' +
  id +
  '</small></div><div class="cardBody">' +
  body +
  '</div></div>';
const badge = (label, ico = 'check', warn = false) =>
  '<span class="badge ' + (warn ? 'warn' : '') + '">' + icon(ico) + label + '</span>';
const item =
  '<div class="item"><img src="item.webp" alt=""><div><strong>Merino Trail Socks</strong><small>Burnt orange · Medium · 1 pair</small></div></div>';
const seal = '<div class="seal">' + icon('check') + '</div>';
const chat = (you, reply, extra = '', id = '') =>
  card(
    'agent',
    'Shopping agent',
    id,
    '<div class="bubble">' + you + '</div><div class="answer">' + reply + '</div>' + extra,
  );
const pair = (risk, title, cost, orders) =>
  '<div class="pair ' +
  (risk ? 'risk' : '') +
  '"><div class="row"><strong>' +
  title +
  '</strong><b>' +
  cost +
  '</b></div><small>' +
  orders +
  '</small></div>';
const cases = [
  {
    label: 'Processing',
    code: 'complete_in_progress',
    reply: 'Cedar & Pine is still processing it. I don’t have an order number yet.',
    status: 'Waiting on Cedar & Pine',
    reason:
      'There’s nothing else for me to do here. I’d give the store a few seconds and have my agent check C-014 again.',
    action: 'Check again',
    next: 'check',
  },
  {
    label: 'Confirmed',
    code: 'completed',
    reply: 'Yep, you’re getting one pair for $24. Your order number is CP-8472.',
    status: 'Order CP-8472',
    reason:
      'I know I bought the socks. If I ask when they’ll get here, my agent will need the shipping details.',
    action: 'View receipt',
    next: 'receipt',
  },
  {
    label: 'Action needed',
    code: 'requires_escalation',
    reply: 'Looks like you still need to verify the payment on Cedar & Pine’s site.',
    status: 'Verification required',
    reason:
      'I closed the tab too early. My agent can pull the store’s page back up and check C-014 once I’m done.',
    action: 'Verify payment',
    next: 'verify',
  },
  {
    label: 'Canceled',
    code: 'canceled',
    reply: 'Cedar & Pine canceled this checkout. Do you still want the socks?',
    status: 'Checkout closed',
    reason:
      'I might still see a hold on my card. The checkout status won’t tell me when my bank will release it.',
    action: 'Review new order',
    next: 'new',
  },
  {
    label: 'No response',
    code: 'Read timed out',
    reply: 'I couldn’t reach Cedar & Pine. Your order might’ve gone through.',
    status: 'Outcome unknown',
    reason: 'My agent timed out asking about my order. I’d have it look up C-014 again.',
    action: 'Check again',
    next: 'check',
  },
];
const replyCard = (i) =>
  chat(
    'Did my order go through?',
    cases[i].reply,
    badge(cases[i].status, i === 1 ? 'check' : i === 3 ? 'x' : 'clock', i !== 1),
    'C-014',
  );
const review = (id) =>
  card(
    'lock',
    'Review purchase',
    id,
    item +
      '<div class="row mini">Standard shipping <strong>Free</strong></div><div class="money">Total incl. tax <b>$24.00</b></div>' +
      badge(
        id === 'C-014' ? 'Purchase approved' : 'Waiting for approval',
        id === 'C-014' ? 'check' : 'clock',
      ),
  );
const verification = () =>
  card(
    'lock',
    'cedar-pine.example',
    'C-014',
    seal + '<h3>Payment verified</h3><p>You can go back to your shopping agent now.</p>',
  );
const moment = (ico, title, desc, time) =>
  '<div class="event"><i>' +
  icon(ico) +
  '</i><div><strong>' +
  title +
  '</strong><small>' +
  desc +
  '</small></div><span class="time">' +
  time +
  '</span></div>';
const price = (n) => '$' + n * 24 + '.00';
const receipt = (run) =>
  card(
    'store',
    'Cedar & Pine',
    'Receipt',
    '<h3>' +
      (run.orders.length === 2 ? 'Two orders confirmed' : 'Order confirmed') +
      '</h3>' +
      run.orders
        .map((c, i) => pair(i === 1, c.order, '$24', 'Checkout ' + c.id + ' · 1 pair'))
        .join('') +
      '<div class="money">Total paid <b>' +
      price(run.orders.length) +
      '</b></div>',
  );
const sheet = $('sheet');
const pretty = (ms) => '+' + Math.round(ms / 10) / 100 + 's';
const seconds = (ms) => '+' + (ms / 1000).toFixed(2) + 's';
const actors = { user: 'Shopper', agent: 'Agent', store: 'Store', bank: 'Bank' };
const stageNames = [
  'Shopping',
  'Checkout',
  'Verification',
  'Back in chat',
  'Order status',
  'Your call',
  'Order history',
  'Receipt',
];
// The decision waits for the shopper. The receipt is the end of playback.
const lengths = [8, 10, 10, 8, 10, 0, 13, 0];
const sumTo = (n) => lengths.slice(0, n).reduce((a, b) => a + b, 0);
const clock = (value) =>
  Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
const total = clock(sumTo(lengths.length));
let mode = 'home',
  step = 0,
  branch = null,
  run,
  running = false,
  elapsed = 0,
  started = 0,
  frame,
  scene = 0;
const defaultLab = () => ({ bank: 6, back: 2, fault: 'none', member: false });
let lab = defaultLab();
const sandboxNames = ['processing', 'confirmed', 'action', 'canceled', 'timeout'];
// Share the scenario and timings. Keep the shopper's choice out of the URL.
function syncRoute(settings = {}, state = null) {
  if (location.protocol === 'file:') {
    if (state || history.state) history.replaceState(state, '');
    return;
  }
  const url = new URL(location.href);
  for (const key of ['case', 'back', 'bank', 'member', 'scenario']) url.searchParams.delete(key);
  for (const [key, value] of Object.entries(settings)) url.searchParams.set(key, value);
  if (url.href !== location.href || state || history.state) history.replaceState(state, '', url);
}
function timingSettings(fault, back, bank) {
  const settings = { case: fault, back, bank };
  if (lab.member) settings.member = 1;
  return settings;
}
function enterTiming() {
  const receipt = history.state?.receipt;
  if (!receipt) return;
  lab = defaultLab();
  history.pushState({ fromReceipt: receipt }, '');
}
function syncTiming(fault, back, bank) {
  const settings = timingSettings(fault, back, bank);
  const fromReceipt = history.state?.fromReceipt;
  // Sliders and individual events stay in the same entry, one Back away from the receipt.
  syncRoute(settings, fromReceipt ? { fromReceipt, settings } : null);
}
function receiptReturn() {
  return history.state?.fromReceipt
    ? btn('backToReceipt', icon('left') + 'Back to my receipt', 'plain receiptReturn')
    : '';
}
let previousEvent = null,
  latestChoice = -1,
  labStarted = false,
  manualCheck = false;
const focusButton = (act) =>
  document.querySelector('[data-do="' + act + '"]')?.focus({ preventScroll: true });
const topPage = () => window.scrollTo({ top: 0, behavior: 'instant' });
function layout(where) {
  pause();
  mode = where;
  previousEvent = null;
  manualCheck = false;
  $('demo').className = mode === 'home' ? 'wrap' : 'wrap active ' + mode;
  $('guide').setAttribute('aria-pressed', ['tour', 'quick', 'home'].includes(where));
  $('sandbox').setAttribute('aria-pressed', where === 'sandbox');
  $('lab').setAttribute('aria-pressed', where === 'lab' || where === 'compare');
  $('player').hidden = mode !== 'tour';
  document.querySelector('.reset').hidden = mode === 'home';
  $('path').innerHTML = '';
  $('stage').innerHTML = '';
  $('story').innerHTML = '';
  $('announce').textContent = '';
  topPage();
}
function transfer(event, host = $('path')) {
  const ids = Object.keys(actors),
    f = ids.indexOf(event.from),
    t = ids.indexOf(event.to);
  const nodes = ids
    .map((id, n) => {
      const moving = n > Math.min(f, t) && n <= Math.max(f, t);
      const offset = t > f ? n - 1 - f : f - n;
      const wire = `<span style="--delay:${offset * 0.28}s" class="wire ${moving ? 'live' : ''} ${f > t ? 'back' : ''}"></span>`;
      return (
        (n ? wire : '') +
        `<div class="node ${n === t ? 'on' : ''} ${n === f ? 'origin' : ''}"><i>${icon(id)}</i>${actors[id]}</div>`
      );
    })
    .join('');
  const caption =
    mode === 'home'
      ? ''
      : `<div class="signal"><span>${event.name}</span><small>${event.kind === 'ucp' ? 'UCP' : event.kind === 'bank' ? 'Webhook' : event.kind === 'browser' ? 'Browser' : event.kind === 'poppy' ? 'Poppy' : event.kind === 'timeout' ? 'Timeout' : 'Chat'}</small></div>`;
  host.innerHTML = `<div class="network">${nodes}</div>` + caption;
  host.setAttribute(
    'aria-label',
    actors[event.from] + ' to ' + actors[event.to] + '. ' + event.name,
  );
}
function home() {
  layout('home');
  syncRoute();
  lab = defaultLab();
  comparison = null;
  labStarted = resumeBranch = resumeLive = false;
  scene = elapsed = 0;
  latestChoice = -1;
  branch = null;
  step = 0;
  run = null;
  $('story').innerHTML =
    `<div class="eyebrow">Checkout with Poppy and UCP</div><h1>Did my order<br>go through?</h1><p class="intro">I verified my payment and got back to the chat before the store heard from my bank. So how many pairs of socks am I about to get?</p><div class="actions">${btn('start', icon('play') + 'Play demo <small>' + total + '</small>', 'primary')}${btn('manual', 'Step by step', 'plain')}</div><p class="protocols">Poppy is the Personal Agent Protocol my agent uses for its session and UCP is the Universal Commerce Protocol it uses for checkout.</p>`;
  transfer({ from: 'store', to: 'agent', name: 'Order status' });
}
function buildTour(n) {
  run = new CheckoutRun({ auto: false });
  if (n < 3) {
    const end = ['Create Checkout', 'Complete Checkout', 'Payment verified'][n];
    run.log.length = run.log.findIndex((e) => e.name === end) + 1;
    return;
  }
  run.advance(n === 3 ? 2000 : 2350);
  if (n >= 5) run.clarifyRetry();
  if (n >= 6) {
    run.advance(3000);
    run.answerRetry(branch);
    if (n === 7) {
      run.advance(8300);
      run.send(
        'agent',
        'user',
        'Order confirmation',
        'My agent can now tell me what Cedar & Pine confirmed.',
        { orders: run.orders.map((c) => c.order) },
        price(run.orders.length),
        'chat',
      );
    }
  }
}
function timeline() {
  const delivered = run.orders.some((o) => o.id === 'C-014');
  const original = run.agent.get('C-014')?.order;
  const second = run.agent.get('C-015')?.order;
  const seen = run.orders.find((o) => o.id === 'C-015');
  const rows =
    step === 3
      ? moment('bank', 'Payment verified', 'My part is done', '+0s') +
        moment('user', 'Back in chat', 'My agent checks C-014', '+2s') +
        moment('clock', 'Bank notification', 'Still on the way', '…')
      : moment('agent', 'First check', 'Still processing', '+2s') +
        (branch === 'buy'
          ? moment(
              'bag',
              'New checkout',
              seen ? 'CP-8473 created' : 'I approved C-015',
              seen ? '+4.3s' : '+3s',
            )
          : '') +
        moment(
          'bank',
          'Bank update',
          delivered ? 'CP-8472 created' : 'On the way',
          delivered ? '+6s' : '…',
        ) +
        moment(
          'agent',
          'Agent checks again',
          second ? 'Both orders confirmed' : original ? 'Found CP-8472' : 'Waiting to check again',
          original ? (second ? '+8.05s' : '+7.35s') : '…',
        );
  return card(
    'clock',
    step === 3 ? 'Payment status' : 'Order history',
    step === 3 ? 'C-014' : seconds(run.now),
    rows,
  );
}
function sceneData(n) {
  const twice = branch === 'buy';
  switch (n) {
    case 0:
      return [
        'I only need one pair',
        'I’m checking out as a guest. How does Cedar & Pine know these requests go together? My agent sends the same Poppy session ID each time.',
        chat(
          'Can you find me a pair of merino hiking socks for under $30? I wear a medium.',
          'How about these? They’re $24 and shipping’s free.',
          item,
        ),
      ];
    case 1:
      return [
        'I’m good with $24',
        'I approve the purchase through UCP. My agent saves the checkout ID so it can look up C-014 later.',
        review('C-014'),
      ];
    case 2:
      return [
        'Is it really me?',
        'I open Cedar & Pine’s link in my browser to verify the payment. My agent doesn’t send its Poppy session header to that page.',
        verification(),
      ];
    case 3:
      return [
        'I beat the webhook',
        'I’m back in the chat two seconds later. My bank still hasn’t told Cedar & Pine I’m done.',
        timeline(),
      ];
    case 4:
      return [
        'Did my order go through?',
        'My agent asked about C-014. At this point I’d rather hear “I don’t know yet” than have it tell me the order failed.',
        replyCard(0),
      ];
    case 5:
      return [
        'What does “try\u00a0again” mean?',
        'I’d want my agent to ask before it spent another $24.',
        chat(run.last.input, run.last.output, item, 'C-014'),
      ];
    case 6:
      return twice
        ? [
            'I approved a second purchase',
            'Cedar & Pine gave me a new checkout, C-015. The second order actually goes through before the first one.',
            timeline(),
          ]
        : [
            'I’d check C-014 again',
            'At 3s I ask my agent to check again. It waits four seconds, looks up C-014 and gets my order number at 7.35s.',
            timeline(),
          ];
    case 7:
      return twice
        ? [
            'I’m getting two pairs',
            'The second order went through first. My original order cleared 1.7 seconds later so I just spent $48 on socks.',
            receipt(run),
          ]
        : [
            'One pair for $24',
            'My agent checked C-014 again and got order number CP-8472. I’m getting the one pair I asked for.',
            receipt(run),
          ];
  }
}
const choices = () =>
  btn('safe', 'Check my order', 'primary') + btn('buy', 'Buy another pair', 'outline');

function receiptOptions() {
  const option = (choice, label, pairs) => {
    const selected = branch === choice;
    const count = selected ? run.orders.length : pairs;
    return `<div class="outcome${selected ? ' selected' : ''}">
      <span>${label}</span>
      <strong>$${count * 24}</strong><small>${count} ${count === 1 ? 'pair' : 'pairs'}</small>
      ${selected ? '<b>' + icon('check') + ' My choice</b>' : ''}
    </div>`;
  };
  return `<div class="outcomes" role="group" aria-label="What each answer costs">
    ${option('safe', 'Check my order', 1)}
    ${option('buy', 'Buy another pair', 2)}
    </div><div class="decision">
    ${btn('receiptTiming', icon('clock') + 'Compare timing', 'primary')}
    ${btn(mode === 'quick' ? 'again' : 'retryChoice', 'Choose again', 'plain')}
    </div>`;
}

function focusReceipt() {
  focusButton('receiptTiming');
  $('story').querySelector('.decision').scrollIntoView({ block: 'nearest', behavior: 'instant' });
}

// A direct link to the same decision and receipt as the full walkthrough.
function quickChoice(choice = null) {
  layout('quick');
  branch = choice;
  step = choice ? 7 : 5;
  syncRoute({ case: 'try-again' }, choice ? { receipt: { mode, branch } } : null);
  buildTour(step);
  $('demo').classList.toggle('active', Boolean(choice));
  $('demo').classList.toggle('finished', Boolean(choice));
  const [title, description, art] = sceneData(step);
  const body = choice
    ? description
    : 'I approved $24 for one pair of socks but the store still says it’s processing. What should my shopping agent do?';
  const actions = choice
    ? receiptOptions() + btn('start', icon('play') + 'Play full demo', 'plain fullDemo')
    : '<div class="decision">' + choices() + '</div>';
  if (choice) $('stage').innerHTML = art;
  $('story').innerHTML =
    `<div class="eyebrow">${choice ? 'Cedar & Pine receipt' : 'Checkout with Poppy and UCP'}</div><h1>${title}</h1><p class="intro">${body}</p>${actions}`;
  transfer(run.last);
  $('announce').textContent = title + ' ' + body;
}
function tour(auto, receiptChoice = null) {
  layout('tour');
  branch = receiptChoice;
  $('player').innerHTML =
    '<div class="segments" role="group" aria-label="Walkthrough chapters">' +
    stageNames
      .map(
        (name, i) =>
          `<button data-do="jump" data-step="${i}" title="${name}" aria-label="Step ${i + 1}, ${name}"></button>`,
      )
      .join('') +
    '</div><div class="controls"><div class="time"></div>' +
    btn('back', 'Back', 'outline') +
    btn('toggle', '', 'primary') +
    btn('next', 'Next', 'outline') +
    '<span class="prompt">Choose above</span>' +
    '</div>';
  showStep(receiptChoice ? 7 : 0, auto);
  if (!receiptChoice) focusButton(auto ? 'toggle' : 'next');
}
let resumeBranch = false;
function showStep(n, auto = false) {
  pause();
  const fromReceipt = step === 7 && n !== 7;
  step = n;
  elapsed = 0;
  if (n <= 5) branch = null;
  if (n === 5) resumeBranch = auto;
  if (n === 7 || fromReceipt || n === 0)
    syncRoute({}, n === 7 ? { receipt: { mode, branch } } : null);
  $('demo').classList.toggle('finished', n === 7);
  buildTour(n);
  if (n === 6 && !auto) run.advance(8300);
  const [title, body, art] = sceneData(n);
  $('stage').innerHTML = art;
  const actions =
    n === 5 ? '<div class="decision">' + choices() + '</div>' : n === 7 ? receiptOptions() : '';
  $('story').innerHTML =
    `<div class="animate"><div class="eyebrow">${n + 1} of 8 <span>${stageNames[n]}</span></div><h1>${title}</h1><p class="intro">${body}</p></div>${actions}`;
  $('announce').textContent = stageNames[n] + '. ' + body;
  previousEvent = run.last;
  transfer(run.last);
  document.querySelectorAll('.segments button').forEach((b, i) => {
    b.disabled = i > 5 && !branch;
    b.style.setProperty('--progress', i < n ? '100%' : '0%');
    if (i === n) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  const back = document.querySelector('[data-do=back]'),
    next = document.querySelector('[data-do=next]');
  back.disabled = n === 0;
  next.hidden = n === 5 || n === 7;
  document.querySelector('[data-do=toggle]').hidden = n === 5;
  $('player').classList.toggle('choosing', n === 5);
  progress();
  if (auto && lengths[n]) play();
  else transport();
  if ((n === 0 || fromReceipt) && window.matchMedia('(max-width: 760px)').matches) {
    // On short phones align with the navigation or the artwork, keeping the player in reach.
    const overflow =
      $('player').getBoundingClientRect().bottom + window.scrollY + 10 - window.innerHeight;
    const nav = document.querySelector('nav').getBoundingClientRect().top + window.scrollY;
    const poster = $('poster').getBoundingClientRect().top + window.scrollY;
    const top = overflow <= 0 ? 0 : overflow <= nav ? nav : poster;
    window.scrollTo({ top, behavior: 'instant' });
  }
  if (n === 5) focusButton('safe');
  if (n === 7) focusReceipt();
}
function transport() {
  if (mode === 'lab') {
    labControls();
    return;
  }
  if (mode !== 'tour') return;
  const b = document.querySelector('[data-do=toggle]');
  b.innerHTML = running
    ? icon('pause') + 'Pause'
    : step === 7
      ? icon('reset') + 'Replay'
      : icon('play') + 'Play';
  $('demo').classList.toggle('paused', !running);
}
function progress() {
  const t = sumTo(step) + elapsed;
  const seg = document.querySelector('[aria-current=step]');
  seg.style.setProperty('--progress', lengths[step] ? (elapsed / lengths[step]) * 100 + '%' : '100%');
  const display = document.querySelector('.controls .time');
  display.innerHTML = clock(t) + '<span> / ' + total + '</span>';
}
function tick(now) {
  if (!running) return;
  if (mode !== 'tour') {
    advanceLive(now);
    return;
  }
  const old = Math.floor(elapsed);
  elapsed = Math.min(lengths[step], Math.max(0, (now - started) / 1000));
  if (step === 6) {
    run.advance(3000 + Math.min(5300, elapsed * 490));
    if (previousEvent !== run.last) {
      previousEvent = run.last;
      transfer(run.last);
      $('stage').innerHTML = timeline();
    } else $('stage').querySelector('.cardTop small').textContent = seconds(run.now);
  }
  if (old !== Math.floor(elapsed)) progress();
  else
    document
      .querySelector('[aria-current=step]')
      .style.setProperty('--progress', (elapsed / lengths[step]) * 100 + '%');
  if (elapsed >= lengths[step]) {
    showStep(step + 1, true);
    return;
  }
  frame = requestAnimationFrame(tick);
}
function play() {
  if (running || mode === 'home' || (mode === 'tour' && !lengths[step])) return;
  if (mode === 'tour' && step === 6 && elapsed === 0 && run.now >= 8300) {
    buildTour(6);
    $('stage').innerHTML = timeline();
    previousEvent = null;
  }
  running = true;
  started = performance.now() - (mode === 'tour' ? elapsed * 1000 : run.now);
  transport();
  frame = requestAnimationFrame(tick);
}
function pause() {
  if (!running) return;
  running = false;
  cancelAnimationFrame(frame);
  transport();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

const tests = [
  [
    'none',
    'Timing',
    'Set when I get back to chat and when the store hears from the bank. If it’s a tie, the bank goes first.',
  ],
  [
    'duplicate',
    'Duplicate webhook',
    'What happens if the bank sends the same webhook twice? I’d check the event ID before filling another order.',
  ],
  [
    'stale',
    'Out of order',
    'The bank says “paid” and then an older message says “pending.” Which one does the store keep?',
  ],
  [
    'read',
    'Status timeout',
    'My agent asks about C-014 but the first reply gets lost. The store might already have my order.',
  ],
  [
    'submit',
    'Lost purchase reply',
    'My agent loses the reply to Complete Checkout. It tries to check twice and both requests time out.',
  ],
];
const outcome = (r) => cases.findIndex((c) => c.code === r.agent.get('C-014')?.status);
function observation(r) {
  const e = r.log.findLast(
    (x) =>
      x.name === 'Complete Checkout · same key' ||
      (x.to === 'agent' && ['Checkout response', 'Status read timed out'].includes(x.name)),
  );
  if (e?.kind === 'timeout') return 4;
  if (!e && r.cfg.scenario !== 'action' && !r.recovered) return -1;
  return outcome(r);
}
function sandbox(i = 0) {
  layout('sandbox');
  syncRoute({ case: 'sandbox', scenario: sandboxNames[i] });
  scene = i;
  latestChoice = -1;
  run = new CheckoutRun({
    bank: i === 1 ? 1 : 10,
    auto: false,
    fault: i === 4 ? 'read' : 'none',
    scenario: ['race', 'race', 'action', 'canceled', 'race'][i],
  });
  run.advance(i === 4 ? 2600 : 2350);
  $('story').innerHTML =
    `<div class="eyebrow">Checkout C-014</div><h1>What did the store say?</h1><div class="options" role="group" aria-label="Simulated response">${cases.map((c, j) => '<button data-do="case" data-case="' + j + '" aria-pressed="' + (j === i) + '">' + c.label + '</button>').join('')}</div><div class="response" id="response"></div><div class="actions" id="caseActions"></div>`;
  updateSandbox();
  if (run.queue.length) play();
}
function updateSandbox() {
  const i = observation(run),
    c = cases[i];
  const changed = latestChoice !== i;
  const merchant = run.store.get('C-014');
  const arrived = !!merchant.order && i !== 1;
  const awaiting = merchant.status === 'complete_in_progress';
  if (changed || (manualCheck && !run.pending)) {
    latestChoice = i;
    $('stage').innerHTML =
      '<div class="caseStack">' + replyCard(i) + '<div id="merchant"></div></div>';
    document
      .querySelectorAll('[data-case]')
      .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.case === i));
    $('caseActions').innerHTML =
      btn(c.next, c.action, 'primary') + btn('lab', 'Open timing lab', 'plain');
  }
  $('merchant').innerHTML =
    `<div class="caseInfo">${icon('store')}<b>Store</b><span>${merchant.order || ['Processing', '', 'Waiting for me', 'Canceled', 'Processing'][i]}</span></div>${awaiting ? '<div class="caseInfo">' + icon('bank') + 'Bank update <span id="countdown"></span></div>' : ''}`;
  const reason = arrived
    ? 'Cedar & Pine has my order now. My agent won’t know that until it checks C-014 again.'
    : run.attempts > 1 && i === 0
      ? 'I checked a little early. Cedar & Pine is still waiting on the bank.'
      : c.reason;
  $('response').innerHTML =
    '<div class="row"><code>' +
    c.code +
    '</code><small>Check ' +
    run.attempts +
    '</small></div><p>' +
    reason +
    '</p>';
  $('announce').textContent = (changed ? c.reply + ' ' : '') + reason;
  previousEvent = run.last;
  updateTime();
}
function check() {
  if (run.pending || !run.read()) return;
  manualCheck = true;
  const b = $('caseActions').querySelector('button');
  if (b) {
    b.disabled = true;
    b.textContent = 'Checking C-014…';
  }
  $('announce').textContent = 'Checking C-014 again';
  play();
}
function slider(id, name, value, max) {
  return `<label class="setting" for="${id}"><span>${name}</span><output id="${id}Out">${value}s</output><input type="range" min="0" max="${max}" id="${id}" step="1" value="${value}"></label>`;
}
let comparison;
const atTime = (ms) => ms / 1000 + 's';
const retryExplanation =
  'In the walkthrough I ask my agent to check again at 3s. It waits four seconds and gets my order number at 7.35s. In the lab it checks on its own. With chat at 2s and the bank at 6s, the check at 5.7s just misses the update. The next check starts at 10.05s and confirms my order at 10.4s.';
function compareTiming(back, bank) {
  layout('compare');
  const choice = history.state?.fromReceipt?.branch;
  const question =
    choice === 'buy'
      ? 'I paid $48 for two pairs. What if I’d checked on that first $24 order a second later?'
      : choice === 'safe'
        ? 'What if I’d checked on my $24 order a second later?'
        : 'I came back to chat a second later';
  $('stage').innerHTML = `<div class="slip">
    <div class="ledgerTop"><b>${icon('clock')} ${choice === 'buy' ? 'First order' : 'Same order'} · $24</b><span id="bankMark"></span></div>
    <div id="tracks"></div>
    <div class="legend"><span>Agent checks</span><span>Bank update</span><span>Confirmed</span></div>
  </div>`;
  $('story').innerHTML = `${receiptReturn()}<div class="eyebrow">${question}</div>
    <h1 id="verdict"></h1><p class="intro" id="why"></p>
    <div class="compareSettings">
      ${slider('firstBack', 'Back in chat', back, 7)}
      ${slider('bankAt', 'Bank tells the store', bank, 12)}
    </div>
    <div class="decision">${btn('singleRun', '', 'primary')}${btn('copyComparison', 'Copy link', 'plain')}</div>
    <input id="copyFallback" aria-label="Comparison link" readonly hidden>
    <details class="scheduleNote"><summary>Why 7.35s in the walkthrough?</summary><p>${retryExplanation}</p></details>`;
  $('firstBack').oninput = $('bankAt').oninput = renderComparison;
  renderComparison();
  if (choice) $('announce').textContent = question + ' ' + $('announce').textContent;
}
function explainTiming({ first, second, bankAt, difference }) {
  const before = first.checks.at(-2);
  const after = first.checks.at(-1);
  const later = second.checks.at(-1);
  if (!before)
    return `The store already had my order when I got back at ${first.back}s. My agent got the order number on its first try both times.`;
  if (before.received >= bankAt)
    return `My agent checked at ${atTime(before.asked)}. By the time “processing” came back at ${atTime(before.received)}, the store already had my order. Coming back later moved that check to ${atTime(later.asked)}, after the bank update.`;
  if (difference < 0)
    return `The check at ${atTime(before.asked)} came too early. My agent waited until ${atTime(after.asked)} to ask again. In the second run that same check landed at ${atTime(later.asked)}, just in time to get my order number.`;
  return `My agent needed ${first.checks.length} checks both times. It found my order at ${atTime(after.asked)} in the first run and ${atTime(later.asked)} in the second.`;
}
function renderComparison() {
  const back = +$('firstBack').value;
  const bank = +$('bankAt').value;
  syncTiming('compare', back, bank);
  comparison = CheckoutRun.compare({ back, bank, member: lab.member });
  const { first, second, bankAt, difference } = comparison;
  run = first.run;
  $('firstBackOut').value = back + 's and ' + (back + 1) + 's';
  $('bankAtOut').value = bank + 's';
  for (const control of [$('firstBack'), $('bankAt')])
    control.style.setProperty('--filled', (100 * control.value) / control.max + '%');
  $('firstBack').setAttribute('aria-valuetext', back + ' seconds and ' + (back + 1) + ' seconds');
  $('bankMark').textContent = 'Bank at ' + bank + 's';
  const end = Math.max(first.answer, second.answer);
  const position = (ms) => (ms / end) * 100 + '%';
  $('tracks').innerHTML = ['first', 'second'].map((which) => {
    const { back, checks, answer } = comparison[which];
    const dots = checks.map((c) => `<i style="left:${position(c.asked)}"></i>`).join('');
    return `<div class="timingRow">
      <div class="row"><b>Back at ${back}s</b><strong>Confirmed at ${atTime(answer)}</strong></div>
      <div class="ruler" aria-hidden="true" style="--bank:${position(bankAt)};--answer:${position(answer)}">${dots}<i class="finish"></i></div>
      <div class="row"><small>Checks at ${checks.map((c) => atTime(c.asked)).join(', ')}</small>
      <button class="plain" data-do="compareTrace" data-which="${which}" aria-label="Trace for the ${back}s return">Trace</button></div>
    </div>`;
  }).join('');
  $('verdict').textContent = 'I got my answer ' + atTime(Math.abs(difference)) +
    (difference < 0 ? ' sooner' : ' later');
  $('why').textContent = explainTiming(comparison);
  document.querySelector('[data-do=singleRun]').textContent = 'Jump to ' + atTime(inspectTime(first));
  document.querySelector('[data-do=copyComparison]').textContent = 'Copy link';
  $('copyFallback').hidden = true;
  $('announce').textContent = $('verdict').textContent + '. ' + $('why').textContent;
}
// Freeze on the last pending reply, or the first request if it succeeded immediately.
const inspectTime = (result) => result.checks.at(-2)?.received ?? result.checks[0].asked;

async function copyComparison(button) {
  const settings = new URLSearchParams(
    timingSettings('compare', comparison.first.back, comparison.bankAt / 1000),
  );
  const url = 'https://checkout.davidbolton.dev/?' + settings;
  const current = comparison;
  try {
    await navigator.clipboard.writeText(url);
    if (current === comparison) button.textContent = 'Link copied';
  } catch {
    if (current !== comparison || mode !== 'compare') return;
    const field = $('copyFallback');
    field.value = url;
    field.hidden = false;
    field.select();
  }
}
function laboratory(fault = 'none') {
  layout('lab');
  lab.fault = fault;
  labStarted = false;
  const lost = fault === 'submit';
  $('story').innerHTML =
    `${receiptReturn()}<div class="eyebrow">Checkout C-014</div><h1>${lost ? 'Did the store get it?' : 'Race the webhook'}</h1>
    <div class="options" role="group" aria-label="Failure scenarios">${tests.map(([f, name]) => `<button data-do="fault" data-fault="${f}" aria-pressed="${f === fault}">${name}</button>`).join('')}</div>
    <p class="labcopy">${tests.find((t) => t[0] === fault)[2]}</p>
    <button id="editSettings" data-do="editSettings" aria-haspopup="dialog"></button>
    <div id="settingSlot"><div id="settings">
    ${lost ? '<p class="noReturn">This checkout skips browser verification.</p>' : slider('backTime', 'I’m back in chat', lab.back, 8)}
    ${slider('bankTime', 'Bank tells the store', lab.bank, 12)}
    <label class="member"><input type="checkbox" id="member" ${lab.member ? 'checked' : ''}>Check out with my store account</label>
    </div></div>
    <div class="labControls">${btn('run', '', 'primary')}${btn('event', 'Next event', 'outline')}${btn('rewind', icon('reset') + 'Reset', 'plain')}</div>
    ${fault === 'none' ? btn('compare', '', 'plain compareLink') : ''}`;
  $('stage').innerHTML =
    `<div class="monitor"><div class="ledgerTop"><b>${icon('clock')} Checkout C-014</b><span id="liveTime"></span></div>
    <div id="livePath"></div>
    <div id="states"></div><div class="feed" id="feed"></div>
    <div id="sessionBadge"></div></div>`;
  for (const id of ['backTime', 'bankTime', 'member']) {
    const input = $(id);
    if (!input) continue;
    input.oninput = () => {
      if (id === 'member') lab.member = input.checked;
      else {
        lab[id === 'backTime' ? 'back' : 'bank'] = +input.value;
        $(id + 'Out').value = input.value + 's';
      }
      resetLab();
    };
  }
  resetLab();
}
function editSettings() {
  const settings = $('settings');
  openSheet(
    'Timing and account',
    '<div id="moveSettings"></div>' + btn('close', 'Done', 'primary'),
  );
  $('moveSettings').append(settings);
}
function resetLab() {
  pause();
  syncTiming(lab.fault, lab.back, lab.bank);
  const compare = document.querySelector('[data-do=compare]');
  if (compare)
    compare.textContent = lab.back === 8 ? 'Compare 7s and 8s' : 'What if I come back a second later?';
  labStarted = false;
  run = new CheckoutRun(lab);
  $('editSettings').innerHTML =
    icon('sliders') +
    '<span>' +
    (lab.fault === 'submit' ? '' : 'Chat ' + lab.back + 's · ') +
    'Bank ' +
    lab.bank +
    's · ' +
    (lab.member ? 'Signed in' : 'Guest') +
    '</span><u>Edit</u>';
  previousEvent = null;
  updateLab();
  labControls();
}
function labControls() {
  const b = document.querySelector('[data-do=run]');
  if (!b) return;
  const done = !run.queue.length;
  b.innerHTML = running
    ? icon('pause') + 'Pause'
    : done
      ? icon('reset') + 'Run again'
      : labStarted
        ? icon('play') + 'Resume'
        : icon('play') + 'Run test';
  document.querySelector('[data-do=event]').disabled = done;
  document.querySelector('[data-do=rewind]').disabled = !labStarted;
  $('settings').classList.toggle('changed', labStarted);
  $('stage').classList.toggle('ready', !labStarted);
}
function updateLab() {
  const i = observation(run),
    e = run.last,
    merchant = run.store.get('C-014');
  let answer = run.pending
    ? 'Checking…'
    : i === 1
      ? 'Confirmed'
      : i === 4
        ? 'Unknown'
        : i === 0
          ? 'Processing'
          : run.cfg.fault === 'submit'
            ? 'No reply'
            : 'Waiting';
  const ledger = merchant.order ? '1 order · $24' : 'Processing';
  const note = run.log.findLast((x) => x.kind === 'bank' && x.name.includes('ignored'));
  const done = run.queue.length === 0;
  let detail;
  if (labStarted) detail = e.note;
  if (done) {
    detail = note
      ? note.note
      : lab.fault === 'submit'
        ? 'My agent sent the same request twice with the same key so the store only filled one order.'
        : lab.fault === 'read'
          ? 'My agent had to ask again but I only bought the socks once.'
          : 'Cedar & Pine gave my agent order number CP-8472. I’m getting one pair.';
  }
  const live = labStarted ? e : { from: 'user', to: 'agent', name: 'Ready to run', kind: 'chat' };
  transfer(live, $('livePath'));
  $('states').innerHTML =
    `<div><small>At the store</small><strong>${ledger}</strong></div><div><small>Agent’s answer</small><strong>${answer}</strong></div>`;
  if (!labStarted)
    detail = window.matchMedia('(max-width:760px)').matches
      ? tests.find((t) => t[0] === lab.fault)[2]
      : lab.fault === 'submit'
        ? 'My agent sent the purchase request. I’d have it look up C-014 before it tried sending that request again.'
        : 'I’ve verified my payment. Does the store have my order by the time I get back to chat?';
  $('feed').innerHTML =
    `<b>${done ? 'Order CP-8472' : labStarted ? e.name : 'Before the test'}</b><p>${detail}</p>`;
  $('sessionBadge').innerHTML =
    icon('shield') +
    (lab.member ? 'Signed in' : 'Guest') +
    ' · Poppy ' +
    run.session +
    btn('trace', 'View trace', 'plain');
  $('announce').textContent = ledger + '. ' + answer + '. ' + detail;
  previousEvent = e;
  updateTime();
}
function updateTime() {
  if (mode === 'lab') {
    $('liveTime').textContent = seconds(run.now);
    for (const id of ['bankTime', 'backTime']) {
      if (!$(id)) continue;
      const due = +$(id).value * 1000;
      $(id + 'Out').textContent = $(id).value + 's' + (labStarted && run.now >= due ? ' ✓' : '');
      $(id).style.setProperty(
        '--filled',
        Math.min(due, labStarted ? run.now : 0) / (10 * $(id).max) + '%',
      );
    }
  } else if (mode === 'sandbox' && $('countdown')) {
    const target = run.queue.find((x) => x.label === 'bank update');
    $('countdown').textContent = target
      ? 'In ' + Math.ceil((target.at - run.now) / 1000) + 's'
      : 'Received';
  }
}
function advanceLive(now) {
  const lastTime = run.queue.at(-1)?.at ?? run.now;
  run.advance(Math.max(run.now, Math.min(now - started, lastTime)));
  if (run.last !== previousEvent) {
    if (mode === 'lab') updateLab();
    else {
      updateSandbox();
      if (manualCheck && !run.pending) {
        manualCheck = false;
        const b = $('caseActions').querySelector('button');
        b.disabled = false;
        b.textContent = cases[latestChoice].action;
        b.focus({ preventScroll: true });
      }
    }
  }
  updateTime();
  if (!run.queue.length) {
    pause();
    return;
  }
  frame = requestAnimationFrame(tick);
}
function stepEvent() {
  pause();
  labStarted = true;
  run.next();
  updateLab();
  labControls();
}
function runTest() {
  if (running) {
    pause();
    return;
  }
  if (!run.queue.length) resetLab();
  if (window.scrollY > 180) topPage();
  labStarted = true;
  run.advance(run.now);
  updateLab();
  play();
}
const sources =
  '<h3>Protocol references</h3><a target="_blank" rel="noopener" href="https://personalagentprotocol.org/docs/1.0/extensions/ucp">Poppy 1.0 · UCP extension, sections 6 to 8</a><a target="_blank" rel="noopener" href="https://ucp.dev/2026-08-25/specification/shopping/checkout/">Universal Commerce Protocol · Checkout, August 25, 2026</a>';
let resumeLive = false;
function openSheet(title, body, drawer = false) {
  resumeLive = running && mode === 'sandbox';
  pause();
  sheet.className = drawer ? 'drawer' : '';
  $('sheetTitle').textContent = title;
  $('sheetBody').innerHTML = body;
  sheet.showModal();
  sheet.scrollTop = 0;
}
function about() {
  openSheet(
    'How it works',
    `<p>What happens if I finish verifying my payment and get back to the agent before the store gets the webhook?</p>
    <h3>What I’d keep on the agent side</h3>
    <p>I’d save the checkout ID with the shopper and the store. When I get back, my agent can use the Universal Commerce Protocol (UCP) to ask Cedar &amp; Pine about that same checkout.</p>
    <p>The Personal Agent Protocol (Poppy) gives those calls a shared session. I can shop as a guest here. To use my account, my agent also needs an access token with the right permissions.</p>
    <h3>Didn’t I already approve this?</h3>
    <p>I already reviewed the total and agreed to buy the socks in the UCP checkout. I wouldn’t ask for a second approval through Poppy Operations. I still have to verify the payment with my bank.</p>
    <h3>When does my agent find out?</h3>
    <p>${retryExplanation}</p>
    <p><a href="?case=compare">Compare the two runs</a> and jump to the reply that came back at 6.05 seconds.</p>
    ${sources}<p class="note">Cedar &amp; Pine is fictional. I picked the timing for this demo and simulated the checkout and bank messages in your browser.</p><p class="signature"><a href="https://davidbolton.dev/" target="_blank" rel="noopener">David Bolton</a></p>`,
  );
}
function trace(selected = run) {
  const r = mode === 'home' ? new CheckoutRun() : selected;
  if (mode === 'home') r.advance(2350);
  const caption =
    mode === 'home'
      ? 'Example · First status check'
      : mode === 'tour' || mode === 'quick'
        ? stageNames[step]
        : mode === 'compare'
          ? 'Back in chat at ' + r.cfg.back + 's · Bank at ' + r.cfg.bank + 's'
          : mode === 'lab'
            ? 'Timing lab'
            : 'Sandbox';
  const entries = r.log
    .slice()
    .reverse()
    .map((e, n) => {
      const actor = e.from === e.to ? actors[e.from] : actors[e.from] + ' to ' + actors[e.to];
      const request =
        e.kind === 'ucp'
          ? `<div class="scope">Poppy session ${r.session} · ${r.cfg.member ? 'Account token · checkout scope' : 'Guest · No user token'}</div>`
          : '';
      const t = e.ms === 0 ? '' : pretty(e.ms) + ' · ';
      return `<details ${n === 0 ? 'open' : ''}><summary>${icon(e.from)}<span>${e.name}<small>${t}${actor}</small></span></summary>
      <p>${e.note}</p>${request}<div class="cap">Input</div><pre>${json(e.input)}</pre><div class="cap">Outcome</div><pre>${json(e.output)}</pre></details>`;
    })
    .join('');
  openSheet(
    'Protocol trace',
    `<div class="cap">${caption}</div>
    <div class="ids"><div><small>Poppy session</small><b>${r.session}</b></div><div><small>UCP checkout</small><b>${r.store.has('C-015') ? 'C-014, C-015' : 'C-014'}</b></div></div>
    <p class="identity">${r.cfg.member ? 'I’m signed in so Cedar &amp; Pine checks whether my agent’s token lets it manage this checkout.' : 'I’m checking out as a guest so my agent doesn’t send a user access token.'} The session lets the store group the calls. The checkout ID tells it which purchase I mean.</p>
    <p class="note">The latest event is at the top. I shortened the messages and left out credentials and signatures.</p>
    ${entries}
    <h3>Would I retry the purchase?</h3><p>If Cedar &amp; Pine says it’s processing my order, I’d keep checking C-014.</p><p>Say my agent loses the reply to Complete Checkout. I’d have it space out a few status checks. If those still can’t tell me whether the store got the request, my agent can resend that exact request with the original idempotency key before the checkout expires.</p>
    <p class="note">I set the cutoff at 24 seconds for this demo. The webhook IDs and revision numbers are specific to this example.</p>${sources}`,
    true,
  );
}
function json(value) {
  const raw = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return raw.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
function doAction(action, b) {
  switch (action) {
    case 'close':
      sheet.close();
      break;
    case 'reset':
    case 'guide':
      if (location.protocol === 'file:' && location.search) {
        const url = new URL(location.href);
        url.search = '';
        location.replace(url);
        break;
      }
      home();
      focusButton('guide');
      break;
    case 'start':
      tour(true);
      break;
    case 'manual':
      tour(false);
      break;
    case 'back':
      if (step > 0) showStep(step - 1);
      break;
    case 'next':
      if (step < 7) showStep(step + 1);
      break;
    case 'toggle':
      if (running) pause();
      else if (step === 7) showStep(0, true);
      else play();
      break;
    case 'jump':
      showStep(+b.dataset.step);
      break;
    case 'safe':
    case 'buy':
      if (mode === 'quick') {
        quickChoice(action);
        focusReceipt();
        break;
      }
      branch = action;
      showStep(6, resumeBranch);
      focusButton(resumeBranch ? 'toggle' : 'next');
      break;
    case 'again':
      quickChoice();
      focusButton('safe');
      break;
    case 'retryChoice':
      showStep(5);
      break;
    case 'sandbox':
      sandbox();
      break;
    case 'case':
      sandbox(+b.dataset.case);
      document.querySelector('[data-case="' + scene + '"]').focus({ preventScroll: true });
      break;
    case 'check':
      check();
      break;
    case 'receipt':
      openSheet('Order receipt', receipt(run));
      break;
    case 'verify': {
      // Verification has succeeded when the shopper sees the success message.
      // Every exit (button, X, outside click or Escape) returns to the same check.
      const verified = run;
      verified.verify();
      openSheet('Store verification', verification() + btn('close', 'Return to chat', 'primary'));
      sheet.addEventListener('close', () => {
        if (mode !== 'sandbox' || run !== verified) return;
        check();
        topPage();
      }, { once: true });
      break;
    }
    case 'new':
      openSheet(
        'New purchase',
        review('C-015') +
          '<p>Cedar & Pine closed C-014. I’d have to approve this new checkout to buy the socks.</p>' +
          btn('close', 'Back to sandbox', 'primary'),
      );
      break;
    case 'lab':
      enterTiming();
      laboratory('none');
      focusButton('lab');
      break;
    case 'receiptTiming':
      enterTiming();
      compareTiming(lab.back, lab.bank);
      $('firstBack').focus({ preventScroll: true });
      break;
    case 'backToReceipt':
      history.back();
      break;
    case 'compare':
      compareTiming(Math.min(7, lab.back), lab.bank);
      $('firstBack').focus({ preventScroll: true });
      break;
    case 'compareTrace':
      trace(comparison[b.dataset.which].run);
      break;
    case 'copyComparison':
      copyComparison(b);
      break;
    case 'singleRun':
      lab.back = comparison.first.back;
      lab.bank = comparison.bankAt / 1000;
      laboratory('none');
      labStarted = true;
      run.advance(inspectTime(comparison.first));
      updateLab();
      labControls();
      focusButton('event');
      break;
    case 'fault':
      laboratory(b.dataset.fault);
      document.querySelector('[data-fault="' + lab.fault + '"]').focus({ preventScroll: true });
      break;
    case 'run':
      runTest();
      break;
    case 'event':
      stepEvent();
      break;
    case 'editSettings':
      editSettings();
      break;
    case 'rewind':
      resetLab();
      focusButton('run');
      break;
    case 'trace':
      trace();
      break;
    case 'about':
      about();
      break;
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-do]');
  if (b && !b.disabled) doAction(b.dataset.do, b);
});
sheet.addEventListener('click', (e) => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    sheet.close();
});
sheet.addEventListener('close', () => {
  if ($('moveSettings')) $('settingSlot').append($('settings'));
  if (resumeLive && !document.hidden && mode === 'sandbox') play();
  resumeLive = false;
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && mode === 'sandbox' && run.queue.length && !sheet.open) play();
});

// Back and Forward restore the same view as a reload. Rebuild the simulated trace
// from the saved choice, never from an order or a purchase action in a shared URL.
function openRoute() {
  if (sheet.open) {
    sheet.close();
    // Don't move the mobile timing controls back into a lab we're leaving.
    $('sheetBody').replaceChildren();
  }
  const { receipt, settings } = history.state || {};
  if (receipt && ['safe', 'buy'].includes(receipt.branch)) {
    if (receipt.mode === 'quick') {
      quickChoice(receipt.branch);
      focusReceipt();
    } else tour(false, receipt.branch);
    return;
  }
  const query = new URLSearchParams(settings || location.search);
  const requestedCase = query.get('case');
  const setting = (key, max, fallback) => {
    const value = query.get(key);
    return /^\d{1,2}$/.test(value) && Number(value) <= max ? Number(value) : fallback;
  };
  if (requestedCase === 'try-again') quickChoice();
  else if (requestedCase === 'sandbox') {
    sandbox(Math.max(0, sandboxNames.indexOf(query.get('scenario'))));
  } else if (requestedCase === 'compare' || tests.some(([key]) => key === requestedCase)) {
    lab = defaultLab();
    lab.member = query.get('member') === '1';
    lab.bank = setting('bank', 12, lab.bank);
    lab.back = setting('back', requestedCase === 'compare' ? 7 : 8, lab.back);
    if (requestedCase === 'compare') compareTiming(lab.back, lab.bank);
    else laboratory(requestedCase);
  } else home();
}
window.addEventListener('popstate', openRoute);
openRoute();
