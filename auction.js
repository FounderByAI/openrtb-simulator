'use strict';

const Auction = (() => {
  const names = ['Atlas','Orbit','Nova','Pixel','Echo','Flux','Luna','Wave'];
  const formats = {
    medium: ['banner',300,250], wide: ['banner',728,90],
    mobile: ['banner',320,50], video: ['video',640,360]
  };
  const scenarios = ['mixed','second','late','floor','pass','invalid','tie'];
  const modes = ['bid','pass','wrong'];
  function preset(id) {
    if (!scenarios.includes(id)) throw Error('scenario');
    const bidders = [3.2,2.8,4.1,1.2].map((price,i) => ({
      id:names[i], price, ms:[62,86,142,38][i], mode:'bid'
    }));
    const config = {type:1,format:'medium',floor:1.5,timeout:120,bidders};
    if (id === 'second') config.type = 2;
    if (id === 'late') config.timeout = 30;
    if (id === 'floor') config.floor = 5;
    if (id === 'pass') bidders.forEach(b => b.mode = 'pass');
    if (id === 'invalid') {
      bidders[0].mode = 'wrong';
      bidders[3].mode = 'pass';
    }
    if (id === 'tie') bidders[1].price = bidders[0].price;
    return config;
  }

  const cents = n => Math.round(n * 100);
  const money = n => Number.isFinite(n) && n >= 0 && n <= 9999.99 && cents(n)/100 === n;
  const time = n => Number.isInteger(n) && n >= 0 && n <= 9999;

  // Copy only the fields used for replay. A report may contain unrelated metadata.
  function validate({type,format,floor,timeout,bidders}) {
    if (![1,2].includes(type) || typeof format !== 'string' || !Object.hasOwn(formats,format) ||
        !money(floor) || !time(timeout) || !timeout || !Array.isArray(bidders) ||
        !bidders.length || bidders.length > names.length) throw Error('settings');
    const seen = new Set();
    return {type,format,floor,timeout,bidders:bidders.map(({id,price,ms,mode}) => {
      if (!names.includes(id) || seen.has(id) || !modes.includes(mode) ||
          !money(price) || !price || !time(ms)) throw Error('bidder');
      seen.add(id);
      return {id,price,ms,mode};
    })};
  }

  function requestFor(c, number) {
    const [kind,w,h] = formats[c.format];
    const placement = kind === 'banner' ? {banner:{w,h}} :
      {video:{w,h,mimes:['video/mp4'],protocols:[2,3],minduration:5,maxduration:30}};
    return {
      id:'auction-'+String(number).padStart(3,'0'), test:1, at:c.type, tmax:c.timeout, cur:['USD'],
      imp:[{id:'slot-1', bidfloor:c.floor, bidfloorcur:'USD', ...placement}],
      site:{domain:'publisher.example'}
    };
  }

  function respond(request, bidder) {
    if (bidder.mode === 'pass') return {http:204,body:null};
    const imp = request.imp[0];
    const {w,h} = imp.banner || imp.video;
    const seat = bidder.id.toLowerCase();
    const bid = {
      id:request.id+'-'+seat, impid:bidder.mode === 'wrong' ? imp.id+'-mismatch' : imp.id,
      price:bidder.price, w, h, mtype:imp.banner ? 1 : 2,
      crid:'sample-'+seat, adomain:['advertiser.example']
    };
    return {http:200,body:{id:request.id,cur:'USD',seatbid:[{seat,bid:[bid]}]}};
  }

  function simulate(input, number = 1) {
    const config = validate(input);
    const request = requestFor(config, number);
    const {floor,timeout,bidders,type} = config;
    const rows = bidders.map(b => {
      const {http,body} = respond(request,b);
      const offer = body?.seatbid[0].bid[0];
      let status = 'outbid';
      if (b.ms > timeout) status = 'late';
      else if (!offer) status = 'pass';
      else if (offer.impid !== request.imp[0].id) status = 'wrong';
      else if (cents(offer.price) < cents(floor)) status = 'low';
      return {id:b.id,ms:b.ms,price:offer?.price ?? null,http,body,status};
    });

    // A stable sort preserves seat order when both the price and latency match.
    const eligible = rows.filter(r => r.status === 'outbid')
      .sort((a,b) => b.price - a.price || a.ms - b.ms);
    const [first,second] = eligible;
    let cpm = null;
    if (first) {
      first.status = 'won';
      cpm = first.price;
      if (type === 2) {
        const next = second ? cents(second.price) + 1 : cents(floor);
        cpm = Math.min(cents(first.price),Math.max(cents(floor),next)) / 100;
      }
    }
    const last = Math.max(...rows.map(b => b.ms));
    const events = [{ms:0,kind:'start'},{ms:0,kind:'send'}];
    for (const row of rows) events.push({ms:row.ms,kind:'reply',id:row.id});
    if (last > timeout) events.push({ms:timeout,kind:'timeout'});
    events.push({ms:Math.min(last,timeout),kind:'close'});
    events.sort((a,b) => a.ms - b.ms);
    return {number,config,request,rows,winner:first?.id ?? null,cpm,events};
  }

  return {names,formats,modes,scenarios,preset,validate,simulate,respond};
})();
if (typeof module !== 'undefined') module.exports = Auction;
