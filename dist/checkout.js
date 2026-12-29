'use strict';
// All times are relative to bank verification, in simulated milliseconds.
// The merchant and agent deliberately do not share a checkout object.
class CheckoutRun {
  constructor({
    bank = 6,
    back = 2,
    fault = 'none',
    member = false,
    auto = true,
    scenario = 'race',
  } = {}) {
    this.cfg = { bank, back, fault, member, auto, scenario };
    this.now = 0;
    this.queue = [];
    this.log = [];
    this.store = new Map();
    this.keys = new Map();
    this.deliveries = new Set();
    this.agent = new Map();
    this.pending = false;
    this.attempts = 0;
    this.verified = false;
    this.cameBack = false;
    this.awaitingChoice = false;
    this.recovered = false;
    this.expiry = 24000;
    this.session = member ? 'S-203' : 'S-104';
    this.send(
      'user',
      'agent',
      'Shopping request',
      'One pair, medium, under $30.',
      { budget: 30, quantity: 1 },
      'Shopping agent',
      'chat',
    );
    this.send(
      'agent',
      'store',
      member ? 'Poppy · Account access' : 'Poppy · Guest session',
      member
        ? 'I signed in with Cedar & Pine and gave my agent permission to manage this checkout.'
        : 'I’m a guest so my agent sends the Poppy session header on its UCP calls without a user access token.',
      { sid: this.session },
      member
        ? { account: 'signed in', scope: 'dev.ucp.shopping.checkout:manage' }
        : { account: 'guest' },
      'poppy',
    );
    this.create('C-014');
    this.approve('C-014');
    this.submit('C-014', 'demo-014');
    if (fault === 'submit') {
      this.schedule(500, 'first read', () => this.read());
      this.schedule(2500, 'retry read', () => this.read());
      this.schedule(4000, 'recover', () => this.recover());
      this.schedule(4750, 'check again', () => this.read());
    } else {
      this.send(
        'user',
        'store',
        'Browser handoff',
        'I open the store’s continue_url in my browser. My agent doesn’t send an access token or the Poppy-Session header to that URL.',
        'GET https://cedar-pine.example/verify/C-014',
        scenario === 'action' ? 'Left verification early' : 'Store opens verification',
        'browser',
      );
      if (scenario !== 'action') this.verify();
      this.schedule(back * 1000, 'back in chat', () => {
        this.cameBack = true;
        this.send(
          'user',
          'agent',
          'Back in chat',
          'I’m back in the chat so my agent can ask Cedar & Pine about C-014.',
          'Did my order go through?',
          'Check C-014',
          'chat',
        );
        this.read();
      });
    }
    if (scenario === 'canceled')
      this.schedule(900, 'cancel', () => {
        const c = this.store.get('C-014');
        if (!c.order) {
          c.status = 'canceled';
          this.send(
            'store',
            'store',
            'Checkout canceled',
            'Cedar & Pine closed C-014. I’d have to check with my bank about any hold on my card.',
            { id: c.id },
            this.view(c),
            'store',
          );
        }
      });
  }
  schedule(at, label, run, priority = 1) {
    this.queue.push({ at, label, run, priority });
    this.queue.sort((a, b) => a.at - b.at || a.priority - b.priority);
  }
  advance(to) {
    if (!Number.isFinite(to) || to < this.now) return;
    while (this.queue.length && this.queue[0].at <= to) {
      const event = this.queue.shift();
      this.now = event.at;
      event.run();
    }
    this.now = to;
  }
  next() {
    if (this.queue.length) this.advance(this.queue[0].at);
  }
  send(from, to, name, note, input, output, kind = 'ucp') {
    this.log.push({ ms: this.now, from, to, name, note, input, output, kind });
  }
  create(id) {
    const resource = { id, status: 'ready_for_complete', version: 0 };
    this.store.set(id, resource);
    this.send(
      'agent',
      'store',
      'Create Checkout',
      'I’d keep the checkout ID with the shopper and the store. Having that ID alone doesn’t give my agent access to my account.',
      { line_items: [{ item: { id: 'merino-orange-m' }, quantity: 1 }] },
      { ...this.view(resource), currency: 'USD', totals: [{ type: 'total', amount: 2400 }] },
    );
  }
  approve(id) {
    this.store.get(id).approved = true;
    this.send(
      'user',
      'agent',
      id === 'C-014' ? 'Purchase approved' : 'Second purchase approved',
      'I already approved the total in checkout so I wouldn’t ask for the same approval again through Poppy Operations.',
      { checkout: id, total: '$24.00' },
      'Approved in the checkout interface',
      'chat',
    );
  }
  view(c) {
    const result = { id: c.id, status: c.status };
    if (c.order)
      result.order = { id: c.order, permalink_url: 'https://cedar-pine.example/orders/' + c.order };
    if (c.status === 'requires_escalation')
      Object.assign(result, {
        continue_url: 'https://cedar-pine.example/verify/' + c.id,
        messages: [
          {
            type: 'error',
            code: 'verification_required',
            severity: 'requires_buyer_input',
            content: 'Verify payment on the store page.',
          },
        ],
      });
    return result;
  }
  submit(id, key) {
    const c = this.store.get(id);
    if (!c || !c.approved || this.now >= this.expiry) return false;
    const request = { id, 'Idempotency-Key': key, payment: '[instrument omitted]' };
    const prior = this.keys.get(key);
    if (prior) {
      if (prior.id !== id) return false;
      this.send(
        'agent',
        'store',
        'Complete Checkout · same key',
        'Both status checks timed out so my agent resends the exact request. The store recognizes the key and returns the original result.',
        request,
        prior.response,
      );
      this.agent.set(id, prior.response);
      return true;
    }
    if (c.status !== 'ready_for_complete') return false;
    const lost = this.cfg.fault === 'submit' && id === 'C-014';
    c.status = lost || id !== 'C-014' ? 'complete_in_progress' : 'requires_escalation';
    const response = this.view(c);
    this.keys.set(key, { id, response });
    this.send(
      'agent',
      'store',
      'Complete Checkout',
      lost
        ? 'Cedar & Pine got the purchase request but my agent missed the reply. I’d have it look up C-014 first.'
        : id === 'C-014'
          ? 'Cedar & Pine asks me to verify the payment and gives my agent a link to open in my browser.'
          : 'I approved a new purchase so my agent submits C-015 with its own key.',
      request,
      lost ? 'Response lost in transit' : response,
    );
    if (!lost) this.agent.set(id, response);
    if (lost) this.planBank();
    if (id === 'C-015')
      this.schedule(
        this.now + 1300,
        'second order',
        () => this.webhook(id, 'evt_203', 2, 'paid'),
        0,
      );
    return true;
  }
  verify() {
    const c = this.store.get('C-014');
    if (c.status !== 'requires_escalation') return;
    this.verified = true;
    c.status = 'complete_in_progress';
    this.send(
      'user',
      'bank',
      'Payment verified',
      'I’m done verifying the payment but my bank still has to tell the store.',
      'Verification on the store page',
      'Verification finished',
      'browser',
    );
    this.planBank();
  }
  planBank() {
    const { bank, fault, scenario } = this.cfg;
    if (scenario === 'canceled') return;
    const at = this.now + bank * 1000;
    this.schedule(at, 'bank update', () => this.webhook('C-014', 'evt_202', 2, 'paid'), 0);
    if (fault === 'duplicate')
      this.schedule(
        at + 1200,
        'duplicate event',
        () => this.webhook('C-014', 'evt_202', 2, 'paid'),
        0,
      );
    if (fault === 'stale')
      this.schedule(
        at + 1400,
        'older event',
        () => this.webhook('C-014', 'evt_201', 1, 'pending'),
        0,
      );
  }
  webhook(id, event, version, status) {
    const c = this.store.get(id);
    const data = {
      event_id: event,
      reference: id === 'C-014' ? 'pay_014' : 'pay_015',
      revision: version,
      status,
    };
    let name, note;
    if (this.deliveries.has(event)) {
      name = 'Duplicate ignored';
      note = 'Cedar & Pine already processed evt_202 so it ignores the second copy.';
    } else if (version <= c.version) {
      name = 'Older update ignored';
      note =
        'The “pending” message arrived last but it’s revision 1. The store already has revision 2 so the order stays paid.';
    } else if (c.status === 'completed' || c.status === 'canceled') {
      name = 'Checkout already closed';
      note = 'Cedar & Pine already closed this checkout so it ignores the late update.';
    } else {
      c.version = version;
      if (status === 'paid') {
        c.status = 'completed';
        c.order = id === 'C-014' ? 'CP-8472' : 'CP-8473';
      }
      name = 'Bank update received';
      note =
        'Cedar & Pine matched ' +
        data.reference +
        ' to ' +
        id +
        '. My agent still has to ask about it.';
    }
    this.deliveries.add(event);
    this.send('bank', 'store', name, note, data, this.view(c), 'bank');
  }
  recover() {
    if (
      this.cfg.fault !== 'submit' ||
      this.recovered ||
      this.attempts < 2 ||
      this.agent.has('C-014') ||
      this.pending ||
      this.now >= this.expiry
    )
      return false;
    this.recovered = this.submit('C-014', 'demo-014');
    return this.recovered;
  }
  // Replay one checkout twice, changing only the time the shopper returns to chat.
  static compare({ back = 2, bank = 6, member = false } = {}) {
    const replay = (arrival) => {
      const run = new CheckoutRun({ back: arrival, bank, member });
      while (run.queue.length) run.next();
      const reads = run.log.filter((e) => e.name === 'Get Checkout');
      const replies = run.log.filter((e) => e.name === 'Checkout response');
      const confirmed = replies.find((e) => e.output.order);
      return {
        run,
        back: arrival,
        checks: reads.map((request, i) => ({
          asked: request.ms,
          received: replies[i].ms,
          status: replies[i].output.status,
        })),
        answer: confirmed.ms,
      };
    };
    const first = replay(back);
    const second = replay(back + 1);
    return { first, second, bankAt: bank * 1000, difference: second.answer - first.answer };
  }
  read(id = 'C-014') {
    if (this.pending || this.now >= this.expiry) return false;
    this.queue = this.queue.filter((e) => e.label !== 'poll');
    this.pending = true;
    const i = id === 'C-014' ? ++this.attempts : 0;
    const drop =
      (this.cfg.fault === 'read' && i === 1) || (this.cfg.fault === 'submit' && i > 0 && i <= 2);
    const snapshot = this.view(this.store.get(id));
    const requestedAt = this.now;
    this.send(
      'agent',
      'store',
      'Get Checkout',
      this.store.has('C-015')
        ? 'I approved two purchases so my agent has to check each one. This request is for ' + id + '.'
        : 'My agent is checking on ' + id + '. I haven’t asked it to buy anything else.',
      { id },
      'Waiting for the response',
    );
    this.schedule(this.now + (drop ? 600 : 350), 'response', () => {
      this.pending = false;
      if (drop) {
        this.send(
          'store',
          'agent',
          'Status read timed out',
          'My agent didn’t get an answer so I still don’t know if the order went through.',
          { id },
          'No response',
          'timeout',
        );
      } else {
        this.agent.set(id, snapshot);
        this.send(
          'store',
          'agent',
          'Checkout response',
          {
            completed: 'The store returned an order number so my agent can confirm the purchase.',
            complete_in_progress: this.store.get(id).order
              ? 'This reply reflects the check at +' + requestedAt / 1000 +
                's. The store got the bank update while the reply was on its way.'
              : 'Cedar & Pine was still processing it when my agent checked.',
            requires_escalation: 'I still need to finish verification on the store’s page.',
            canceled: 'The store says this checkout is closed.',
          }[snapshot.status],
          { id },
          snapshot,
        );
      }
      if (id === 'C-014' && (!drop || this.cfg.fault !== 'submit')) {
        if (this.cfg.auto && (drop || snapshot.status === 'complete_in_progress')) {
          const next = this.now + Math.min(4000, 1000 * 2 ** (i - 1));
          if (next < this.expiry) this.schedule(next, 'poll', () => this.read());
        }
      }
    });
    return true;
  }
  canChoose() {
    return (
      this.cameBack &&
      this.agent.get('C-014')?.status === 'complete_in_progress' &&
      !this.store.has('C-015') &&
      this.now < this.expiry
    );
  }
  clarifyRetry() {
    if (this.awaitingChoice || !this.canChoose()) return false;
    this.awaitingChoice = true;
    this.send(
      'user',
      'agent',
      'Can you try again?',
      'I approved one pair for $24. My agent still needs to ask what I meant before it spends another $24.',
      'Can you try again?',
      'Do you mean check on your order or buy another pair?',
      'chat',
    );
    return true;
  }
  // Both versions of the demo replay the same two answers to “Can you try again?”
  answerRetry(choice) {
    if (!this.awaitingChoice || !this.canChoose()) return false;
    if (choice === 'buy') {
      if (!this.buyAgain()) return false;
    } else if (choice === 'safe') {
      this.send(
        'user',
        'agent',
        'Check my order',
        'I’m asking about the pair I already approved so my agent keeps the same checkout ID.',
        'Check my order',
        'Look up C-014 again',
        'chat',
      );
    } else return false;
    this.awaitingChoice = false;
    this.schedule(this.now + 4000, 'look up original', () => this.read());
    if (choice === 'buy') this.schedule(this.now + 4700, 'look up second', () => this.read('C-015'));
    return true;
  }
  buyAgain() {
    if (!this.canChoose()) return false;
    this.create('C-015');
    this.approve('C-015');
    this.submit('C-015', 'demo-015');
    return true;
  }
  get orders() {
    return [...this.store.values()].filter((c) => c.order);
  }
  get last() {
    return this.log.at(-1);
  }
}
if (typeof module !== 'undefined') module.exports = CheckoutRun;
