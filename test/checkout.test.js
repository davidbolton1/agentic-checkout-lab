const Run = require('../dist/checkout');
const test = require('node:test'),
  assert = require('node:assert/strict');
const ID = 'C-014';
const status = (r) => r.agent.get(ID)?.status;
const settle = (r) => {
  let n = 200;
  while (r.queue.length && --n) r.next();
  assert.ok(n);
};
test('shopper and bank run independently for every slider combination', () => {
  for (let back = 0; back <= 8; back++)
    for (let bank = 0; bank <= 12; bank++) {
      const r = new Run({ bank, back });
      r.advance(back * 1000 + 350);
      assert.equal(status(r), bank <= back ? 'completed' : 'complete_in_progress');
      settle(r);
      assert.equal(r.orders.length, 1);
      assert.equal(status(r), 'completed');
    }
});
test('new bank information does not rewrite a response already in transit', () => {
  const r = new Run({ bank: 2.2, back: 2, auto: false });
  r.advance(2400);
  assert.equal(r.orders.length, 1);
  assert.equal(status(r), 'complete_in_progress');
  r.read();
  settle(r);
  assert.equal(status(r), 'completed');
});
test('early manual recheck stays pending until the webhook reaches the store', () => {
  const r = new Run({ auto: false });
  r.advance(2500);
  r.read();
  r.advance(3000);
  assert.equal(status(r), 'complete_in_progress');
  assert.equal(r.orders.length, 0);
  r.advance(6000);
  assert.equal(status(r), 'complete_in_progress');
  r.read();
  settle(r);
  assert.equal(status(r), 'completed');
  assert.equal(r.keys.size, 1);
});
test('second purchase is separately approved and separately recorded', () => {
  for (const buy of [true, false]) {
    const r = new Run({ auto: false });
    r.advance(3100);
    if (buy) {
      assert.ok(r.buyAgain());
      assert.ok(!r.buyAgain());
    }
    r.advance(7000);
    r.read();
    r.advance(7600);
    if (buy) r.read('C-015');
    settle(r);
    assert.equal(r.orders.length * 24, buy ? 48 : 24);
    assert.equal(r.keys.size, r.orders.length);
    assert.equal(r.agent.size, r.orders.length);
  }
});
for (const [fault, expected] of [
  ['duplicate', 'Duplicate ignored'],
  ['stale', 'Older update ignored'],
]) {
  test(fault + ' cannot change the receipt', () => {
    const r = new Run({ fault });
    settle(r);
    assert.ok(r.log.some((e) => e.name === expected));
    assert.equal(r.orders.length, 1);
    assert.equal(status(r), 'completed');
    assert.equal(r.store.get(ID).version, 2);
  });
}
test('lost read cannot place a second order', () => {
  const r = new Run({ fault: 'read', bank: 1 });
  r.advance(2600);
  assert.equal(r.last.kind, 'timeout');
  assert.equal(r.orders.length, 1);
  settle(r);
  assert.equal(status(r), 'completed');
  assert.equal(r.keys.size, 1);
});
test('lost submission requires two failed reads here and reuses identical request', () => {
  for (const bank of [0, 6, 12]) {
    const r = new Run({ fault: 'submit', bank });
    assert.ok(!r.recover());
    r.advance(3000);
    assert.ok(!r.recover());
    settle(r);
    const calls = r.log.filter((x) => x.name.startsWith('Complete Checkout'));
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0].input, calls[1].input);
    assert.equal(r.log.filter((x) => x.kind === 'timeout').length, 2);
    assert.equal(r.keys.size, 1);
    assert.equal(r.orders.length, 1);
    assert.equal(status(r), 'completed');
    assert.ok(!r.recover());
  }
});
test('refuse read or retry at expiry', () => {
  const r = new Run({ fault: 'submit' });
  r.expiry = 4000;
  settle(r);
  assert.equal(r.recovered, false);
  assert.equal(r.read(), false);
  assert.equal(r.submit(ID, 'demo-014'), false);
});
test('no new completion on a processing checkout', () => {
  const r = new Run();
  assert.equal(r.submit(ID, 'other'), false);
});
test('only verification can advance the unfinished handoff', () => {
  const r = new Run({ scenario: 'action' });
  settle(r);
  assert.equal(status(r), 'requires_escalation');
  assert.equal(r.orders.length, 0);
  r.verify();
  r.read();
  settle(r);
  assert.equal(status(r), 'completed');
});
test('returning from verification checks the same checkout while the bank catches up', () => {
  const r = new Run({ scenario: 'action', bank: 10, auto: false });
  r.advance(2350);
  assert.equal(status(r), 'requires_escalation');
  r.verify();
  r.verify();
  assert.ok(r.read());
  r.advance(2700);
  assert.equal(r.attempts, 2);
  assert.equal(status(r), 'complete_in_progress');
  assert.equal(r.orders.length, 0);
  r.advance(12350);
  assert.ok(r.read());
  settle(r);
  assert.equal(r.log.filter((e) => e.name === 'Payment verified').length, 1);
  assert.equal(r.log.filter((e) => e.kind === 'bank').length, 1);
  assert.equal(r.agent.get(ID).order.id, 'CP-8472');
  assert.equal(r.orders.length, 1);
  assert.equal(r.keys.size, 1);
});
test('cancel stays closed on a late bank message', () => {
  const r = new Run({ scenario: 'canceled' });
  settle(r);
  r.webhook(ID, 'late', 4, 'paid');
  assert.equal(status(r), 'canceled');
  assert.equal(r.orders.length, 0);
});

test('the second purchase can finish first while the agent still sees the first as processing', () => {
  const run = new Run({ bank: 6, back: 2, auto: false });
  run.advance(3000);
  assert.equal(run.buyAgain(), true);
  run.advance(4300);
  assert.deepEqual(
    run.orders.map((order) => order.id),
    ['C-015'],
  );
  assert.equal(status(run), 'complete_in_progress');
  run.advance(6000);
  assert.equal(run.orders.length, 2);
  assert.equal(status(run), 'complete_in_progress');
  run.read();
  run.advance(7350);
  assert.equal(run.agent.get('C-014').order.id, 'CP-8472');
  run.read('C-015');
  settle(run);
  assert.equal(run.agent.get('C-015').order.id, 'CP-8473');
  assert.deepEqual([...run.keys.keys()], ['demo-014', 'demo-015']);
});

test('a guest and a signed-in shopper both need a separate approval for another pair', () => {
  for (const member of [false, true]) {
    const run = new Run({ member, auto: false });
    const session = run.log.find((message) => message.kind === 'poppy');
    assert.equal(session.output.account, member ? 'signed in' : 'guest');
    run.advance(3000);
    run.read();
    settle(run);
    assert.equal(run.keys.size, 1);
    assert.equal(run.orders.length, 1);
    assert.equal(run.log.filter((m) => m.name === 'Second purchase approved').length, 0);
  }
});

test('“try again” on its own never authorizes a second purchase', () => {
  const run = new Run({ auto: false });
  assert.equal(run.clarifyRetry(), false);
  run.advance(2350);
  assert.equal(run.answerRetry('buy'), false);
  assert.equal(run.clarifyRetry(), true);
  assert.equal(run.last.input, 'Can you try again?');
  assert.equal(run.answerRetry('try again'), false);
  settle(run);
  assert.equal(run.orders.length, 1);
  assert.deepEqual([...run.keys.keys()], ['demo-014']);
  assert.equal(run.store.has('C-015'), false);
  assert.equal(run.log.filter((e) => e.name === 'Second purchase approved').length, 0);
});

test('the two answers lead to different receipts and the trace explains why', () => {
  for (const choice of ['safe', 'buy']) {
    const run = new Run({ auto: false });
    run.advance(2350);
    assert.equal(run.clarifyRetry(), true);
    run.advance(3000);
    assert.equal(run.answerRetry(choice), true);
    assert.equal(run.answerRetry('buy'), false);
    run.advance(8300);
    const buying = choice === 'buy';
    const updates = run.log.filter((e) => e.kind === 'bank');
    const approvals = run.log.filter((e) => e.name === 'Second purchase approved');
    assert.equal(approvals.length, buying ? 1 : 0);
    assert.equal(run.orders.length * 24, buying ? 48 : 24);
    assert.deepEqual(
      updates.map((e) => [e.ms, e.output.id]),
      buying ? [[4300, 'C-015'], [6000, 'C-014']] : [[6000, 'C-014']],
    );
    for (const order of run.orders) assert.equal(run.agent.get(order.id).order.id, order.order);
    assert.equal(run.queue.length, 0);
  }
});

test('one approved purchase produces one order across 1,170 timing lab runs', () => {
  for (const fault of ['none', 'duplicate', 'stale', 'read', 'submit']) {
    for (const member of [false, true]) {
      // A lost purchase reply skips browser verification. Varying back must have no effect there.
      for (let back = 0; back <= 8; back++) {
        for (let bank = 0; bank <= 12; bank++) {
          const settings = { fault, member, back, bank };
          const run = new Run(settings);
          settle(run);
          // Show the exact slider values and fault on a failing run.
          const context = JSON.stringify(settings);
          assert.equal(run.orders.length, 1, context);
          assert.equal(run.keys.size, 1, context);
          assert.equal(status(run), 'completed', context);
          assert.equal(run.agent.get(ID).order.id, run.orders[0].order, context);
        }
      }
    }
  }
});

test('the walkthrough and automatic checks find the same order at 7.35s and 10.4s', () => {
  const manual = new Run({ auto: false });
  manual.advance(2350);
  assert.ok(manual.clarifyRetry());
  manual.advance(3000);
  assert.ok(manual.answerRetry('safe'));
  settle(manual);
  const automatic = Run.compare().first;
  assert.deepEqual(
    manual.log.filter((e) => e.name === 'Get Checkout').map((e) => e.ms),
    [2000, 7000],
  );
  assert.deepEqual(automatic.checks.map((check) => check.asked), [2000, 3350, 5700, 10050]);
  assert.equal(manual.last.ms, 7350);
  assert.equal(automatic.answer, 10400);
  assert.equal(manual.orders.length, 1);
  assert.deepEqual(manual.orders, automatic.run.orders);
  assert.equal(manual.agent.get(ID).order.id, automatic.run.agent.get(ID).order.id);
});

test('the 5.7s read is already stale when its reply arrives at 6.05s', () => {
  const { first, second, difference } = Run.compare();
  assert.deepEqual(first.checks.at(-2), {
    asked: 5700,
    received: 6050,
    status: 'complete_in_progress',
  });
  assert.equal(first.answer, 10400);
  assert.equal(second.answer, 7050);
  assert.equal(difference, -3350);
  const replay = new Run({ back: 2, bank: 6 });
  replay.advance(6050);
  assert.equal(replay.orders[0].order, 'CP-8472');
  assert.equal(status(replay), 'complete_in_progress');
  assert.match(replay.last.note, /5\.7s/);
  replay.next();
  assert.equal(replay.now, 10050);
  assert.equal(replay.last.name, 'Get Checkout');
  assert.equal(Run.compare({ bank: 5 }).difference, 1000);
});

test('all 104 timing comparisons reproduce their traces for both account modes', () => {
  for (const member of [false, true]) {
    let sooner = 0;
    for (let back = 0; back < 8; back++) {
      for (let bank = 0; bank <= 12; bank++) {
        const { first, second, bankAt, difference } = Run.compare({ back, bank, member });
        assert.equal(second.back, first.back + 1);
        assert.equal(difference, second.answer - first.answer);
        if (difference < 0) sooner++;
        for (const scenario of [first, second]) {
          const { checks, answer, run } = scenario;
          assert.equal(run.cfg.member, member);
          assert.equal(run.cfg.bank, bank);
          assert.equal(run.orders.length, 1);
          assert.equal(run.keys.size, 1);
          assert.equal(run.agent.get(ID).order.id, 'CP-8472');
          assert.equal(checks[0].asked, scenario.back * 1000);
          assert.equal(checks.at(-1).received, answer);
          assert.equal(checks.at(-1).status, 'completed');
          assert.ok(checks.at(-1).asked >= bankAt);
          for (const [i, check] of checks.entries()) {
            assert.equal(check.received - check.asked, 350);
            assert.equal(check.status, check.asked < bankAt ? 'complete_in_progress' : 'completed');
            if (i) {
              const delay = check.asked - checks[i - 1].received;
              assert.equal(delay, Math.min(4000, 1000 * 2 ** (i - 1)));
            }
          }
          const baseline = new Run({ back: scenario.back, bank, member });
          baseline.advance(checks.at(-2)?.received ?? checks[0].asked);
          assert.ok(baseline.queue.length);
          settle(baseline);
          assert.deepEqual(baseline.log, run.log);
        }
      }
    }
    assert.equal(sooner, 28);
  }
});
