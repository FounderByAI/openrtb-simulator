'use strict';

const http = require('node:http');
const fs = require('node:fs');
const {preset,simulate,respond} = require('./auction.js');

function valid(request) {
  const id = v => typeof v === 'string' && v.length > 0 && v.length <= 128;
  if (request?.test !== 1 || !id(request.id) ||
      !Array.isArray(request.imp) || request.imp.length !== 1) return false;
  const imp = request.imp[0];
  const slot = imp?.banner || imp?.video;
  return id(imp?.id) && !!imp.banner !== !!imp.video &&
    [slot.w,slot.h].every(v => Number.isInteger(v) && v > 0 && v <= 10000);
}

function createMock(config) {
  const demo = simulate(config);
  const routes = new Map(demo.config.bidders.map(b => ['/bid/'+b.id.toLowerCase(),b]));
  return http.createServer({requestTimeout:10000}, async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-OpenRTB-Version','2.6');
    function send(code,body) {
      if (code !== 204) res.setHeader('Content-Type','application/json');
      res.writeHead(code);
      res.end(code === 204 ? undefined : JSON.stringify(body));
    }
    if (req.method === 'GET' && req.url === '/request') return send(200,demo.request);
    const bidder = routes.get(req.url);
    if (!bidder || req.method !== 'POST') return send(404,{error:'Unknown route or bidder'});
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return send(415,{error:'Expected application/json'});
    }
    let size = 0;
    const chunks = [];
    let request;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 65536) return send(413,{error:'Limit: 64 KiB'});
        chunks.push(chunk);
      }
      request = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return send(400,{error:'Expected JSON'});
    }
    if (!valid(request)) return send(400,{error:'Use test: 1 and one sized banner or video impression with IDs'});
    const {http:status,body} = respond(request,bidder);
    // Keep late replies observable so the calling exchange can test its own timeout.
    const timer = setTimeout(() => send(status,body),bidder.ms);
    res.once('close',() => clearTimeout(timer));
  });
}

if (require.main === module) {
  try {
    const file = process.argv[2];
    if (file && fs.statSync(file).size > 262144) throw Error();
    const config = file ? JSON.parse(fs.readFileSync(file,'utf8')).config : preset('mixed');
    const server = createMock(config);
    server.on('error',() => { console.error('Cannot listen on 127.0.0.1:8787'); process.exitCode = 1; });
    server.listen(8787,'127.0.0.1',() => {
      console.log('GET http://127.0.0.1:8787/request');
      for (const b of config.bidders) console.log('POST /bid/'+b.id.toLowerCase());
    });
  } catch {
    console.error('Expected an exported simulator report up to 256 KiB.');
    process.exitCode = 1;
  }
}
module.exports = {createMock};
