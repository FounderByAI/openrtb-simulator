const test = require('node:test');
const assert = require('node:assert/strict');
const {preset} = require('../auction.js');
const {createMock} = require('../mock.cjs');

async function serve(t,scenario) {
  const mock = createMock(preset(scenario));
  await new Promise(resolve => mock.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => mock.close(resolve)));
  const base = 'http://127.0.0.1:'+mock.address().port;
  const request = await (await fetch(base+'/request')).json();
  const post = (seat,body) => fetch(base+'/bid/'+seat, {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  return {request,post};
}
test('loopback mock maps the caller’s synthetic auction and impression IDs', async t => {
  const {request,post} = await serve(t,'mixed');
  assert.equal(request.test,1);
  request.id = 'qa-3';
  request.imp[0].id = 'box';
  const res = await post('atlas',request);
  assert.equal(res.status,200);
  const body = await res.json();
  assert.equal(body.id,'qa-3');
  assert.equal(body.seatbid[0].bid[0].impid,'box');
  assert.equal(body.seatbid[0].bid[0].price,3.2);
});
test('HTTP 204 is empty, wrong seat and non-test requests are rejected', async t => {
  const {request,post} = await serve(t,'pass');
  const res = await post('pixel',request);
  assert.equal(res.status,204);
  assert.equal(await res.text(),'');
  assert.equal((await post('missing',request)).status,404);
  assert.equal((await post('atlas',{...request,test:0})).status,400);
  assert.equal((await post('atlas',{...request,imp:[]})).status,400);
  assert.equal((await post('atlas',{...request,imp:[{id:'one',banner:{}}]})).status,400);
  assert.equal((await post('atlas',{...request,extra:'a'.repeat(65536)})).status,413);
});
