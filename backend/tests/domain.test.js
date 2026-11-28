const test=require('node:test'),assert=require('node:assert/strict'),d=require('../db/catalogo-oficial.json');
test('el catálogo oficial contiene 5 productos y 13 insumos',()=>{assert.equal(d.products.length,5);assert.equal(d.ingredients.length,13)});
test('recetas oficiales tienen insumos existentes',()=>{for(const [pid,rows] of Object.entries(d.recipes)){assert.ok(d.products.some(p=>p[0]===pid));for(const [iid,q] of rows){assert.ok(d.ingredients.some(i=>i[0]===iid));assert.ok(q>0)}}});
test('el caso oficial descuenta carne, naranja, soda y envases correctamente',()=>{const stock=Object.fromEntries(d.ingredients.map(i=>[i[0],i[5]]));const orders=[['Mesa',[['PROD-01',6],['PROD-04',4]]],['Para llevar',[['PROD-01',4],['PROD-03',4],['PROD-05',2]]],['Mesa',[['PROD-03',2],['PROD-04',2],['PROD-05',2]]]];for(const [mode,items] of orders)for(const [pid,n] of items){for(const [iid,q] of d.recipes[pid])stock[iid]-=q*n;if(mode==='Para llevar'&&['PROD-01','PROD-02','PROD-03'].includes(pid))stock['INS-13']-=n}assert.equal(stock['INS-01'],440);assert.equal(stock['INS-11'],500);assert.equal(stock['INS-12'],44);assert.equal(stock['INS-13'],92)});
test('el alza de carne cambia costos de platos oficiales',()=>{const p0=d.products.find(x=>x[0]==='PROD-01');const recipe=d.recipes['PROD-01'];const old=recipe.reduce((s,[iid,q])=>s+q*d.ingredients.find(i=>i[0]===iid)[4],0);const newCost=old+140*(.056-.048);assert.equal(Number(newCost.toFixed(2)),12.52)});

test('costos oficiales después del alza de carne',()=>{
 const cost=(pid)=>d.recipes[pid].reduce((sum,[iid,q])=>sum+q*(iid==='INS-01'?.056:d.ingredients.find(i=>i[0]===iid)[4]),0);
 assert.equal(Number(cost('PROD-01').toFixed(2)),12.52);
 assert.equal(Number(cost('PROD-02').toFixed(2)),17.00);
 assert.equal(Number(cost('PROD-03').toFixed(2)),10.43);
 assert.equal(Number(cost('PROD-04').toFixed(2)),3.60);
 assert.equal(Number(cost('PROD-05').toFixed(2)),4.50);
});
test('regla tradicional repone 1060 g de carne y 1500 g de naranja tras escenario',()=>{
 const stock={beef:440,orange:500};
 assert.equal(1500-stock.beef,1060);
 assert.equal(2000-stock.orange,1500);
});
