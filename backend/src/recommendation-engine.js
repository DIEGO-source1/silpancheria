const round2=value=>Math.round((value+Number.EPSILON)*100)/100;
const amount=value=>new Intl.NumberFormat('es-BO',{maximumFractionDigits:1}).format(value);
const money=value=>`Bs ${new Intl.NumberFormat('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2}).format(value)}`;

function buildRecommendation({inventory,history,sales,recipeRows,products,orders}){
 const salesDays=new Set(sales.map(sale=>String(sale.sold_on).slice(0,10))).size;
 const avgUse=new Map(inventory.map(item=>[item.id,0]));
 for(const sale of sales){
  for(const line of recipeRows.filter(recipe=>recipe.product_id===sale.product_id))
   avgUse.set(line.ingredient_id,(avgUse.get(line.ingredient_id)||0)+Number(line.quantity)*Number(sale.quantity));
 }
 const suggestions=inventory.map(item=>{
  const stock=Number(item.stock),minimum=Number(item.minimum_stock),avg=(avgUse.get(item.id)||0)/Math.max(1,salesDays);
  // One day of historic demand plus a modest safety margin; avoid doubling peak days.
  const target=Math.max(minimum*1.1,avg*1.2);
  const buy=Math.max(0,Math.ceil(target-stock-1e-9));
  return {ingredientId:item.id,name:item.name,unit:item.unit,stock,minimumStock:minimum,avgDailyUse:round2(avg),traditionalBuy:Math.max(0,minimum-stock),aiSuggestedBuy:buy,unitCost:Number(item.unit_cost),supplier:item.supplier,reason:stock<minimum?`Faltan ${amount(minimum-stock)} ${item.unit} para el mínimo`:buy>0?'Cobertura preventiva según ventas históricas':'Existencia suficiente'};
 });
 const critical=suggestions.filter(item=>item.stock<item.minimumStock).sort((a,b)=>(b.minimumStock-b.stock)/Math.max(1,b.minimumStock)-(a.minimumStock-a.stock)/Math.max(1,a.minimumStock));
 const priceChanges=new Map();
 for(const item of inventory){
  const current=Number(item.unit_cost);
  const previous=history.find(entry=>entry.ingredient_id===item.id&&Math.abs(Number(entry.unit_cost)-current)>0.0000001);
  if(previous)priceChanges.set(item.id,{name:item.name,delta:current-Number(previous.unit_cost)});
 }
 const priceSuggestions=products.map(product=>{
  const currentPrice=Number(product.sale_price),baseCost=Number(product.base_cost),currentCost=round2(Number(product.current_cost));
  const costDelta=round2(currentCost-baseCost);
  if(Math.abs(costDelta)<0.25)return null;
  // Preserve approximate gross profit per unit, rounded to the nearest Bs 0.50.
  const suggestedPrice=Math.max(Math.ceil((currentCost+0.5)*2)/2,Math.round((currentPrice+costDelta)*2)/2);
  if(Math.abs(suggestedPrice-currentPrice)<0.01)return null;
  const drivers=recipeRows.filter(line=>line.product_id===product.id).map(line=>priceChanges.get(line.ingredient_id)).filter(Boolean).filter(change=>Math.sign(change.delta)===Math.sign(costDelta)).map(change=>change.name);
  return {productId:product.id,name:product.name,currentPrice,suggestedPrice,baseCost,currentCost,costDelta,drivers,reason:`El costo por unidad ${costDelta>0?'subió':'bajó'} ${money(Math.abs(costDelta))}${drivers.length?` por ${drivers.slice(0,2).join(' y ')}`:''}. El ajuste propuesto conserva aproximadamente la utilidad bruta por unidad.`};
 }).filter(Boolean);
 const waitingOrders=orders.map(order=>({id:order.id,mode:order.mode,tableNumber:order.table_number,status:order.status,minutesWaiting:Math.max(0,Math.floor((Date.now()-new Date(order.created_at).getTime())/60000))}));
 const delayed=waitingOrders.filter(order=>order.minutesWaiting>=60);
 const lines=[];
 if(critical.length){
  lines.push(`Compra prioritaria: ${critical.slice(0,3).map(item=>`${item.name}, ${amount(item.aiSuggestedBuy)} ${item.unit} (quedan ${amount(item.stock)}; mínimo ${amount(item.minimumStock)})`).join('; ')}. La regla tradicional cubriría solo el mínimo; esta propuesta añade cobertura basada en ventas.`);
 }else lines.push('Inventario: ningún insumo está por debajo del mínimo. Revisa las reposiciones preventivas de la tabla antes de comprar.');
 if(delayed.length){
  lines.push(`Servicio: ${delayed.length} ${delayed.length===1?'pedido lleva':'pedidos llevan'} al menos una hora pendiente. ${delayed.slice(0,3).map(order=>`#${order.id} (${order.minutesWaiting} min, ${order.mode==='Mesa'?`mesa ${order.tableNumber}`:'para llevar'})`).join('; ')}. Prioriza las comandas de Cocina y Barra.`);
 }else if(waitingOrders.length)lines.push(`Servicio: hay ${waitingOrders.length} ${waitingOrders.length===1?'pedido activo':'pedidos activos'}; ninguno supera una hora de espera.`);
 if(priceSuggestions.length)lines.push(`Precios de venta: ${priceSuggestions.slice(0,3).map(item=>`${item.name}, ${money(item.currentPrice)} → ${money(item.suggestedPrice)} (costo ${item.costDelta>0?'subió':'bajó'} ${money(Math.abs(item.costDelta))}${item.drivers.length?` por ${item.drivers.slice(0,2).join(' y ')}`:''})`).join('; ')}. Los nuevos precios se aplican únicamente si apruebas esta recomendación.`);
 else lines.push('Precios de venta: con los costos actuales no hay ajustes relevantes para proponer.');
 lines.push(`Cálculo local con ${salesDays} ${salesDays===1?'día':'días'} de ventas históricas: objetivo de 1,2 días de consumo o 10% sobre el mínimo, el mayor. Los pedidos confirmados ya descontaron inventario; no se cuentan dos veces.`);
 return {suggestions,critical,priceSuggestions,waitingOrders,analysis:lines.join('\n\n'),source:'local',salesDays};
}

module.exports={buildRecommendation};
