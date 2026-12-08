function r(n){return Math.round((n+Number.EPSILON)*100)/100}
function num(v){const n=Number(v);return Number.isFinite(n)?n:0}
function pct(v){return Math.min(Math.max(num(v),0),100)}
function _calc(i){
  const items=Array.isArray(i.items)?i.items:[];
  let gross=0,lineDisc=0,units=0;
  const lineResults=items.map(function(it,ix){
    const q=Math.max(num(it&&it.qty),0),p=Math.max(num(it&&it.price),0),d=pct(it&&it.disc);
    const amount=r(q*p),discount=r(amount*d/100),net=r(amount-discount);
    gross=r(gross+amount);lineDisc=r(lineDisc+discount);units=r(units+q);
    return {ix:ix,qty:q,price:p,disc:d,amount:amount,discount:discount,net:net};
  });
  const subtotal=r(gross-lineDisc);
  const globalDiscount=r(subtotal*pct(i.globalDisc)/100);
  const net=r(subtotal-globalDiscount);
  const ivaRate=pct(i.ivaRate);
  const tax=r(net*ivaRate/100);
  const total=r(net+tax);
  return {lineResults:lineResults,count:items.length,units:units,gross:gross,lineDiscounts:lineDisc,subtotal:subtotal,globalDiscount:globalDiscount,net:net,tax:tax,total:total};
}
function calculate(i){
  i=i&&typeof i==='object'?i:{};
  const o=_calc(i);
  o.lines=Object.keys(o).filter(function(k){return k!=='lineResults'&&typeof o[k]!=='object'}).map(function(k){return k+': '+o[k]});
  return o;
}
if(typeof module!=='undefined')module.exports={calculate};
