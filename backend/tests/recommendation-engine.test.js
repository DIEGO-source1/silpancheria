const test=require('node:test');
const assert=require('node:assert/strict');
const {buildRecommendation}=require('../src/recommendation-engine');

test('prioriza reposición, espera de pedidos y ajuste moderado de precios',()=>{
 const now=new Date(Date.now()-65*60*1000).toISOString();
 const result=buildRecommendation({
  inventory:[
   {id:'INS-01',name:'Carne de res',unit:'g',stock:440,minimum_stock:1500,unit_cost:.056,supplier:'Frigorífico'},
   {id:'INS-02',name:'Arroz',unit:'g',stock:3000,minimum_stock:2000,unit_cost:.008,supplier:'Granos'},
  ],
  history:[{ingredient_id:'INS-01',unit_cost:.048}],
  sales:[{product_id:'PROD-01',sold_on:'2026-11-26',quantity:6},{product_id:'PROD-01',sold_on:'2026-11-27',quantity:6}],
  recipeRows:[{product_id:'PROD-01',ingredient_id:'INS-01',quantity:100},{product_id:'PROD-02',ingredient_id:'INS-02',quantity:100}],
  products:[{id:'PROD-01',name:'Silpancho',sale_price:28,base_cost:12,current_cost:16.48},{id:'PROD-02',name:'Jugo',sale_price:8,base_cost:3,current_cost:3}],
  orders:[{id:7,mode:'Mesa',table_number:'3',status:'Pendiente',created_at:now}],
 });
 assert.equal(result.suggestions[0].traditionalBuy,1060);
 assert.equal(result.suggestions[0].aiSuggestedBuy,1210);
 assert.equal(result.priceSuggestions.length,1);
 assert.equal(result.priceSuggestions[0].suggestedPrice,32.5);
 assert.deepEqual(result.priceSuggestions[0].drivers,['Carne de res']);
 assert.equal(result.waitingOrders[0].minutesWaiting>=60,true);
 assert.match(result.analysis,/pedido lleva al menos una hora/);
 assert.match(result.analysis,/Silpancho/);
 assert.equal(result.source,'local');
});
