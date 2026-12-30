const test = require('node:test');
const assert = require('node:assert/strict');
const {preset, simulate, scenarios} = require('../auction.js');

test('a late high bid does not displace a timely winner', () => {
  const input = preset('mixed');
  const first = simulate(input);
  assert.equal(first.winner, 'Atlas');
  assert.equal(first.cpm, 3.2);
  assert.deepEqual(first.rows.map(r => r.status), ['won','outbid','late','low']);
  input.timeout = 150;
  assert.equal(simulate(input).winner, 'Nova');
  assert.equal(first.request.tmax, 120);
  assert.equal(first.config.timeout, 120);
  assert.equal(preset('mixed').timeout, 120);
});

test('both boundaries are inclusive, and one millisecond matters', () => {
  const c = preset('mixed');
  c.bidders = [c.bidders[0]];
  c.timeout = 62;
  c.floor = 3.2;
  assert.equal(simulate(c).winner, 'Atlas');
  c.timeout--;
  assert.equal(simulate(c).winner, null);
  c.timeout++;
  c.floor = 3.21;
  assert.equal(simulate(c).winner, null);
});

test('the next eligible bid sets second price plus, capped at the winning bid', () => {
  const c = preset('second');
  assert.equal(simulate(c).cpm, 2.81);
  c.floor = 3;
  assert.equal(simulate(c).cpm, 3);
  c.floor = 1;
  c.bidders[1].price = 3.20;
  c.bidders[1].ms = 10;
  assert.equal(simulate(c).winner, 'Orbit');
  assert.equal(simulate(c).cpm, 3.2);
  c.bidders[0].ms = 10;
  assert.equal(simulate(c).winner, 'Atlas');
});

test('paid amount and submitted price stay separate', () => {
  const r = simulate(preset('second'), 4);
  assert.equal(r.request.at, 2);
  assert.equal(r.rows[0].body.seatbid[0].bid[0].price, 3.2);
  assert.equal(r.rows[0].body.id, r.request.id);
  assert.equal(r.request.test, 1);
  assert.equal(r.request.imp[0].banner.w, 300);
  assert.equal(r.request.id, 'auction-004');
});

test('204 has no body, and a response for another impression is excluded', () => {
  const c = preset('mixed');
  c.bidders[0].mode = 'pass';
  c.bidders[1].mode = 'wrong';
  const r = simulate(c);
  assert.equal(r.rows[0].http, 204);
  assert.equal(r.rows[0].body, null);
  assert.notEqual(r.rows[1].body.seatbid[0].bid[0].impid, r.request.imp[0].id);
  assert.equal(r.rows[1].status, 'wrong');
  assert.equal(r.winner, null);
  assert.equal(r.cpm, null);
});

test('decision precedes late arrivals and the clock is monotonic', () => {
  const r = simulate(preset('mixed'));
  const close = r.events.find(e => e.kind === 'close');
  assert.equal(close.ms, 120);
  assert.equal(r.events.at(-1).ms, 142);
  assert.ok(r.events.every((e,i) => !i || e.ms >= r.events[i-1].ms));
  assert.equal(simulate(preset('late')).winner, null);
});

test('every preset can be replayed and the exported config is independent', () => {
  for (const id of scenarios) {
    const r = simulate(preset(id));
    assert.deepEqual(simulate(JSON.parse(JSON.stringify(r)).config), r);
  }
  assert.equal(simulate(preset('pass')).winner, null);
  assert.equal(simulate(preset('floor')).winner, null);
});

test('reject invalid fields, duplicate bidders and empty auctions', () => {
  const c = preset('mixed');
  for (const edit of [{timeout:0},{floor:-1},{floor:1.234},{format:'x'},{type:3},
    {bidders:[]},{bidders:[c.bidders[0],c.bidders[0]]}]) {
    assert.throws(() => simulate({...c,...edit}));
  }
  for (const edit of [{price:NaN},{price:0},{ms:3.2},{mode:'other'},{id:'missing'}]) {
    assert.throws(() => simulate({...c,bidders:[{...c.bidders[0],...edit}]}));
  }
});

test('video dimensions and media type follow the impression', () => {
  const c = preset('mixed');
  c.format = 'video';
  const r = simulate(c);
  assert.equal(r.request.imp[0].video.w,640);
  assert.ok(!r.request.imp[0].banner);
  const bid = r.rows[0].body.seatbid[0].bid[0];
  assert.deepEqual([bid.w,bid.h,bid.mtype],[640,360,2]);
});

test('with no late bids the auction ends at the final reply', () => {
  const c = preset('mixed');
  c.timeout = 150;
  const r = simulate(c);
  assert.deepEqual(r.events.at(-1),{ms:142,kind:'close'});
  assert.equal(r.winner,'Nova');
  assert.equal(r.cpm,4.1);
  assert.ok(!r.events.some(e => e.kind === 'timeout'));
});
