const a=require('assert'),{calculate}=require('./calc.js');
const cases=[
  {name:'vacío',inp:{},exp:{count:0,units:0,subtotal:0,tax:0,total:0}},
  {name:'ítem con descuento + IVA',inp:{items:[{qty:2,price:100,disc:10}],ivaRate:21},exp:{count:1,units:2,gross:200,lineDiscounts:20,subtotal:180,tax:37.8,total:217.8}},
  {name:'descuento global',inp:{items:[{qty:1,price:100,disc:0}],globalDisc:10,ivaRate:21},exp:{subtotal:100,globalDiscount:10,net:90,tax:18.9,total:108.9}},
  {name:'topes y negativos',inp:{items:[{qty:-5,price:-10,disc:150}],ivaRate:-3},exp:{units:0,subtotal:0,total:0}},
  {name:'strings numéricos',inp:{items:[{qty:'3',price:'10',disc:'0'}],ivaRate:'21'},exp:{units:3,subtotal:30,tax:6.3,total:36.3}},
  {name:'redondeo',inp:{items:[{qty:3,price:33.33,disc:5}],ivaRate:21},exp:{subtotal:94.99,tax:19.95,total:114.94}},
  {name:'varios ítems',inp:{items:[{qty:2,price:50,disc:0},{qty:1,price:200,disc:25}],ivaRate:10.5},exp:{count:2,units:3,gross:300,lineDiscounts:50,subtotal:250,tax:26.25,total:276.25}}
];
let n=0;
cases.forEach(function(c){
  const got=calculate(JSON.parse(JSON.stringify(c.inp)));
  Object.keys(c.exp).forEach(function(k){
    a.strictEqual(got[k],c.exp[k],c.name+' -> '+k+' (esperado '+c.exp[k]+', obtenido '+got[k]+')');
    n++;
  });
});
console.log('OK - cotizador_b2b '+cases.length+' casos, '+n+' aserciones');
