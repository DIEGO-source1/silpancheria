require('dotenv').config();
const express=require('express'),cors=require('cors'),helmet=require('helmet'),rateLimit=require('express-rate-limit'),bcrypt=require('bcryptjs');
const {buildRecommendation}=require('./recommendation-engine');
const {pool}=require('./db'),{auth,roles,login}=require('./auth');
const app=express();
app.use(helmet({contentSecurityPolicy:false}));
const origins=(process.env.CORS_ORIGIN||'http://localhost:4200,http://localhost:3000').split(',').map(x=>x.trim()).filter(Boolean);
app.use(cors({origin:(origin,cb)=>!origin||origins.includes(origin)?cb(null,true):cb(new Error('Origen no permitido'))}));
app.use(express.json({limit:'1mb'}));

// Respuesta informativa para que abrir la URL base no muestre "Cannot GET /".
app.get('/',(req,res)=>res.json({
  name:'SILPAN AI API',
  ok:true,
  message:'API activa. Usa las rutas /api/*.',
  health:'/api/health',
  docs:'Consulta backend/README.md para ver los endpoints disponibles.'
}));
// Vercel rewrite: /api/:path* -> /api/index?path=:path*
// Also supports direct invocation of /api/index?path=health.
app.use((req,res,next)=>{
  let forwarded = req.query && req.query.path;
  if (Array.isArray(forwarded)) forwarded = forwarded[0];
  if (!forwarded && req.url) {
    try { forwarded = new URL(req.url, 'http://localhost').searchParams.get('path'); } catch (_) {}
  }
  if (typeof forwarded === 'string' && forwarded) {
    const clean = decodeURIComponent(forwarded).replace(/^\/+/, '').replace(/\?.*$/, '');
    req.url = '/api/' + clean;
  }
  next();
});
app.use('/api/auth',rateLimit({windowMs:15*60*1000,max:30,standardHeaders:true,legacyHeaders:false}));
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
// Liveness check does not depend on PostgreSQL.
app.get('/api/ping',(req,res)=>res.status(200).json({ok:true,message:'Vercel Function funcionando'}));
// Readiness check: distinguish a reachable database from a schema not yet migrated.
app.get('/api/health',asyncRoute(async(req,res)=>{
  const connection = await pool.query('SELECT 1 AS ok, to_regclass(\'public.products\') AS products_table');
  if (!connection.rows[0].products_table) {
    return res.status(200).json({ok:true,db:'connected',schema:'missing',products:0,message:'Conexión Neon correcta. Ejecuta npm run migrate y npm run seed.'});
  }
  const q=await pool.query('SELECT count(*)::int AS products FROM products');
  res.json({ok:true,db:'connected',schema:'ready',products:q.rows[0].products});
}));
app.post('/api/auth/login',asyncRoute(async(req,res)=>res.json(await login(pool,req.body.email||'',req.body.password||''))));
app.post('/api/auth/register',asyncRoute(async(req,res)=>{const {name,email,password}=req.body;if(!name||!email||!password||password.length<12)return res.status(400).json({error:'Nombre, correo y contraseña de al menos 12 caracteres requeridos'});const hash=await bcrypt.hash(password,12);const r=await pool.query("INSERT INTO app_users(name,email,password_hash,role) VALUES($1,lower($2),$3,'cashier') RETURNING id,name,email,role",[name,email,hash]);res.status(201).json({user:r.rows[0]})}));
app.get('/api/me',auth,asyncRoute(async(req,res)=>{const r=await pool.query('SELECT id,name,email,role FROM app_users WHERE id=$1',[req.user.sub]);res.json({user:r.rows[0]})}));
app.post('/api/demo/scenario',auth,roles('admin'),asyncRoute(async(req,res)=>{if(process.env.DEMO_MODE!=='true')return res.status(403).json({error:'La demo oficial solo está habilitada en una base de demostración con DEMO_MODE=true'});const c=await pool.connect();try{await c.query('BEGIN');await c.query("DELETE FROM inventory_movements WHERE order_id IN (SELECT id FROM orders WHERE is_demo=true)");await c.query("DELETE FROM orders WHERE is_demo=true");await c.query("UPDATE ingredients SET stock=initial_stock");await c.query("UPDATE ingredients SET unit_cost=.056 WHERE id='INS-01'");await c.query("INSERT INTO price_history(id,ingredient_id,supplier_id,recorded_at,unit_cost,note) VALUES($1,'INS-01','PROV-01',current_date,.056,'Caso oficial Hackathon: 56 Bs/kg') ON CONFLICT(id) DO NOTHING",['PH-DEMO-'+new Date().toISOString().slice(0,10)]);const scenarios=[{mode:'Mesa',table:'3',items:[['PROD-01',6],['PROD-04',4]]},{mode:'Para llevar',table:null,items:[['PROD-01',4],['PROD-03',4],['PROD-05',2]]},{mode:'Mesa',table:'1',items:[['PROD-03',2],['PROD-04',2],['PROD-05',2]]}];const created=[];for(const o of scenarios){let total=0,cons={};const lines=[];for(const [pid,q] of o.items){const pr=(await c.query('SELECT * FROM products WHERE id=$1',[pid])).rows[0];const rec=(await c.query('SELECT r.ingredient_id,r.quantity,i.unit_cost FROM recipes r JOIN ingredients i ON i.id=r.ingredient_id WHERE r.product_id=$1',[pid])).rows;let cost=0;for(const x of rec){cons[x.ingredient_id]=(cons[x.ingredient_id]||0)+Number(x.quantity)*q;cost+=Number(x.quantity)*Number(x.unit_cost)}if(o.mode==='Para llevar'&&pr.category==='Platos')cons['INS-13']=(cons['INS-13']||0)+q;total+=Number(pr.sale_price)*q;lines.push({p:pr,q,cost})}for(const [iid,q] of Object.entries(cons)){const u=await c.query('UPDATE ingredients SET stock=stock-$2 WHERE id=$1 AND stock >= $2',[iid,q]);if(!u.rowCount)throw Error('Stock insuficiente '+iid)}const order=(await c.query("INSERT INTO orders(mode,table_number,status,total,is_demo) VALUES($1,$2,'Pendiente',$3,true) RETURNING *",[o.mode,o.table,total])).rows[0];for(const x of lines)await c.query('INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost,area) VALUES($1,$2,$3,$4,$5,$6)',[order.id,x.p.id,x.q,x.p.sale_price,x.cost,x.p.area]);for(const area of [...new Set(lines.map(x=>x.p.area))])await c.query('INSERT INTO order_area_status(order_id,area,status) VALUES($1,$2,\'Pendiente\')',[order.id,area]);for(const [iid,q] of Object.entries(cons))await c.query("INSERT INTO inventory_movements(ingredient_id,order_id,movement_type,quantity) VALUES($1,$2,'DEMO_CONSUMO',$3)",[iid,order.id,q]);created.push(order)}await c.query('COMMIT');res.json({ok:true,orders:created,officialStock:{beef:440,orange:500,soda:44,containers:92}})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));

app.get('/api/recipes',asyncRoute(async(req,res)=>{const r=await pool.query('SELECT p.id product_id,p.name product_name,i.id ingredient_id,i.name ingredient_name,r.quantity,i.unit,i.unit_cost,(r.quantity*i.unit_cost)::numeric(12,4) subtotal FROM recipes r JOIN products p ON p.id=r.product_id JOIN ingredients i ON i.id=r.ingredient_id ORDER BY p.id,i.id');res.json(r.rows)}));
app.get('/api/admin/costs',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const r=await pool.query(`SELECT p.id,p.name,p.sale_price,
   round(sum(r.quantity*i.unit_cost),2) AS current_cost,
   round((p.sale_price-sum(r.quantity*i.unit_cost))/p.sale_price*100,1) AS margin_pct,
   round(sum(r.quantity*i.unit_cost)-p.base_cost,2) AS cost_delta
   FROM products p JOIN recipes r ON r.product_id=p.id
   JOIN ingredients i ON i.id=r.ingredient_id
   GROUP BY p.id ORDER BY p.id`);
 res.json(r.rows);
}));
app.get('/api/suppliers',auth,roles('admin'),asyncRoute(async(req,res)=>{const r=await pool.query('SELECT s.id,s.name,count(i.id)::int ingredients FROM suppliers s LEFT JOIN ingredients i ON i.supplier_id=s.id GROUP BY s.id ORDER BY s.id');res.json(r.rows)}));
app.get('/api/orders',auth,roles('admin','cashier','kitchen'),asyncRoute(async(req,res)=>{const r=await pool.query("SELECT o.*,json_agg(json_build_object('productId',p.id,'name',p.name,'quantity',oi.quantity,'unitPrice',oi.unit_price,'unitCost',oi.unit_cost,'area',oi.area)) items,(SELECT json_agg(json_build_object('area',os.area,'status',os.status)) FROM order_area_status os WHERE os.order_id=o.id) area_status FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN products p ON p.id=oi.product_id GROUP BY o.id ORDER BY o.created_at DESC LIMIT 100");res.json(r.rows)}));
app.get('/api/stock-alerts',auth,roles('admin','kitchen'),asyncRoute(async(req,res)=>{const r=await pool.query('SELECT id,name,stock,minimum_stock,unit FROM ingredients WHERE stock<=minimum_stock ORDER BY stock/minimum_stock');res.json(r.rows)}));
app.post('/api/admin/users',auth,roles('admin'),asyncRoute(async(req,res)=>{const {name,email,password,role}=req.body;if(!name||!email||!password||password.length<12||!['cashier','kitchen'].includes(role))return res.status(400).json({error:'Datos inválidos. Rol permitido: cashier o kitchen.'});const hash=await bcrypt.hash(password,12);const r=await pool.query('INSERT INTO app_users(name,email,password_hash,role) VALUES($1,lower($2),$3,$4) RETURNING id,name,email,role',[name,email,hash,role]);res.status(201).json({user:r.rows[0]})}));
app.get('/api/admin/users',auth,roles('admin'),asyncRoute(async(req,res)=>{const r=await pool.query("SELECT id,name,email,role,active,created_at FROM app_users ORDER BY created_at");res.json(r.rows)}));
app.patch('/api/admin/users/:id/active',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const active=req.body?.active;
 if(typeof active!=='boolean')return res.status(400).json({error:'Indica active como verdadero o falso'});
 const r=await pool.query("UPDATE app_users SET active=$2 WHERE id=$1 AND role<>'admin' RETURNING id,name,email,role,active",[req.params.id,active]);
 if(!r.rowCount)return res.status(404).json({error:'Usuario no encontrado o protegido'});
 res.json(r.rows[0]);
}));
app.post('/api/admin/prices/beef-demo',auth,roles('admin'),asyncRoute(async(req,res)=>{const c=await pool.connect();try{await c.query('BEGIN');await c.query("UPDATE ingredients SET unit_cost=.056 WHERE id='INS-01'");await c.query("INSERT INTO price_history(id,ingredient_id,supplier_id,recorded_at,unit_cost,note) VALUES($1,'INS-01','PROV-01',current_date,.056,'Caso oficial Hackathon: 56 Bs/kg')",['PH-DEMO-'+Date.now()]);await c.query('COMMIT');const costs=await pool.query('SELECT p.id,p.name,p.sale_price,round(sum(r.quantity*i.unit_cost),2) cost,round((p.sale_price-sum(r.quantity*i.unit_cost))/p.sale_price*100,1) margin FROM products p JOIN recipes r ON r.product_id=p.id JOIN ingredients i ON i.id=r.ingredient_id GROUP BY p.id ORDER BY p.id');res.json({ok:true,costs:costs.rows})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));

app.get('/api/products',asyncRoute(async(req,res)=>{const r=await pool.query('SELECT id,name,category,area,sale_price AS price FROM products WHERE active ORDER BY id');res.json(r.rows)}));
app.get('/api/inventory',auth,roles('admin','kitchen'),asyncRoute(async(req,res)=>{const r=await pool.query('SELECT i.*,s.name supplier_name FROM ingredients i LEFT JOIN suppliers s ON s.id=i.supplier_id ORDER BY i.id');res.json(r.rows)}));
app.get('/api/dashboard',auth,roles('admin'),asyncRoute(async(req,res)=>{const [sales,orders,alerts,costs]=await Promise.all([pool.query("SELECT COALESCE(sum(total),0)::numeric(12,2) sales FROM orders WHERE created_at::date=current_date"),pool.query("SELECT count(*)::int count FROM orders WHERE status<>'Entregado'"),pool.query('SELECT count(*)::int count FROM ingredients WHERE stock<=minimum_stock'),pool.query('SELECT p.id,p.name,p.sale_price,round(sum(r.quantity*i.unit_cost),2) cost FROM products p JOIN recipes r ON r.product_id=p.id JOIN ingredients i ON i.id=r.ingredient_id GROUP BY p.id ORDER BY p.id')]);res.json({sales:sales.rows[0].sales,activeOrders:orders.rows[0].count,stockAlerts:alerts.rows[0].count,costs:costs.rows})}));
app.post('/api/orders',auth,roles('admin','cashier'),asyncRoute(async(req,res)=>{const {mode,tableNumber,items}=req.body;if(!['Mesa','Para llevar'].includes(mode)||!Array.isArray(items)||!items.length)return res.status(400).json({error:'Pedido inválido'});const c=await pool.connect();try{await c.query('BEGIN');let total=0,lines=[],consumption={};for(const item of items){const p=(await c.query('SELECT * FROM products WHERE id=$1 AND active=true FOR SHARE',[item.productId])).rows[0];if(!p||!Number.isInteger(item.quantity)||item.quantity<1)throw Object.assign(Error('Producto o cantidad inválida'),{status:400});const rec=(await c.query('SELECT r.ingredient_id,r.quantity,i.unit_cost,i.stock FROM recipes r JOIN ingredients i ON i.id=r.ingredient_id WHERE r.product_id=$1',[p.id])).rows;let unitCost=0;for(const x of rec){const q=Number(x.quantity)*item.quantity;consumption[x.ingredient_id]=(consumption[x.ingredient_id]||0)+q;unitCost+=Number(x.quantity)*Number(x.unit_cost)}if(mode==='Para llevar'&&p.category==='Platos')consumption['INS-13']=(consumption['INS-13']||0)+item.quantity;total+=Number(p.sale_price)*item.quantity;lines.push({p,quantity:item.quantity,unitCost})}for(const [iid,q] of Object.entries(consumption)){const upd=await c.query('UPDATE ingredients SET stock=stock-$2 WHERE id=$1 AND stock >= $2 RETURNING id',[iid,q]);if(!upd.rowCount)throw Object.assign(Error('Stock insuficiente para '+iid),{status:409})}const order=(await c.query("INSERT INTO orders(mode,table_number,status,total,created_by) VALUES($1,$2,'Pendiente',$3,$4) RETURNING *",[mode,mode==='Mesa'?String(tableNumber||''):null,total,req.user.sub])).rows[0];for(const x of lines){await c.query('INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost,area) VALUES($1,$2,$3,$4,$5,$6)',[order.id,x.p.id,x.quantity,x.p.sale_price,x.unitCost,x.p.area])}for(const area of [...new Set(lines.map(x=>x.p.area))])await c.query('INSERT INTO order_area_status(order_id,area,status) VALUES($1,$2,\'Pendiente\')',[order.id,area]);for(const [iid,q] of Object.entries(consumption))await c.query("INSERT INTO inventory_movements(ingredient_id,order_id,movement_type,quantity) VALUES($1,$2,'CONSUMO_PEDIDO',$3)",[iid,order.id,q]);await c.query('COMMIT');res.status(201).json({order,consumption,alerts:Object.entries(consumption).map(([id])=>id),comandas:{Cocina:lines.filter(x=>x.p.area==='Cocina'),Barra:lines.filter(x=>x.p.area==='Barra')}});}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));
app.get('/api/kitchen/orders',auth,roles('admin','kitchen'),asyncRoute(async(req,res)=>{
  const r=await pool.query(`
    SELECT o.id order_id,o.mode,o.table_number,o.total,o.created_at,
           os.area,os.status,
           json_agg(json_build_object('productId',p.id,'name',p.name,'quantity',oi.quantity,'area',oi.area)) AS items
    FROM order_area_status os
    JOIN orders o ON o.id=os.order_id
    JOIN order_items oi ON oi.order_id=o.id AND oi.area=os.area
    JOIN products p ON p.id=oi.product_id
    WHERE o.status <> 'Entregado'
    GROUP BY o.id,os.area,os.status
    ORDER BY o.created_at,os.area
  `);
  res.json({kitchen:r.rows.filter(x=>x.area==='Cocina'),bar:r.rows.filter(x=>x.area==='Barra')});
}));
app.patch('/api/orders/:id/status',auth,roles('admin','kitchen'),asyncRoute(async(req,res)=>{
  const {status,area}=req.body;
  const allowed=['Pendiente','En preparación','Listo'];
  if(!allowed.includes(status)||!['Cocina','Barra'].includes(area))return res.status(400).json({error:'Indica área Cocina o Barra y un estado válido'});
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    const updated=await c.query('UPDATE order_area_status SET status=$3,updated_at=now() WHERE order_id=$1 AND area=$2 RETURNING *',[req.params.id,area,status]);
    if(!updated.rowCount){await c.query('ROLLBACK');return res.status(404).json({error:'Comanda de esa área no encontrada'})}
    const all=await c.query('SELECT status FROM order_area_status WHERE order_id=$1',[req.params.id]);
    const statuses=all.rows.map(x=>x.status);
    const aggregate=statuses.every(x=>x==='Listo')?'Listo':statuses.some(x=>x==='En preparación')?'En preparación':'Pendiente';
    await c.query('UPDATE orders SET status=$2 WHERE id=$1',[req.params.id,aggregate]);
    await c.query('COMMIT');
    res.json({ok:true,areaStatus:updated.rows[0],orderStatus:aggregate});
  }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}));
app.post('/api/admin/prices',auth,roles('admin'),asyncRoute(async(req,res)=>{const {ingredientId,unitCost,note='Actualización administrativa'}=req.body;if(!ingredientId||!Number.isFinite(Number(unitCost))||Number(unitCost)<=0)return res.status(400).json({error:'Precio inválido'});const c=await pool.connect();try{await c.query('BEGIN');const r=await c.query('UPDATE ingredients SET unit_cost=$2 WHERE id=$1 RETURNING supplier_id',[ingredientId,unitCost]);if(!r.rowCount)throw Object.assign(Error('Insumo no encontrado'),{status:404});await c.query('INSERT INTO price_history(id,ingredient_id,supplier_id,recorded_at,unit_cost,note) VALUES($1,$2,$3,current_date,$4,$5)',[`PH-${Date.now()}`,ingredientId,r.rows[0].supplier_id,unitCost,note]);await c.query('COMMIT');res.json({ok:true})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));
app.get('/api/admin/waste',auth,roles('admin'),asyncRoute(async(req,res)=>res.json((await pool.query('SELECT w.*,i.name ingredient_name FROM waste w JOIN ingredients i ON i.id=w.ingredient_id ORDER BY recorded_at DESC')).rows)));
app.post('/api/admin/waste',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const {ingredientId,quantity,reason}=req.body||{};
 const amount=Number(quantity);
 if(typeof ingredientId!=='string'||!ingredientId.trim()||!Number.isFinite(amount)||amount<=0||typeof reason!=='string'||!reason.trim())
   return res.status(400).json({error:'Indica insumo, cantidad positiva y motivo de la merma'});
 const c=await pool.connect();
 try{
  await c.query('BEGIN');
  const ingredient=await c.query('SELECT unit FROM ingredients WHERE id=$1 FOR UPDATE',[ingredientId]);
  if(!ingredient.rowCount)throw Object.assign(Error('Insumo no encontrado'),{status:404});
  if(ingredient.rows[0].unit==='unid'&&!Number.isInteger(amount))
    throw Object.assign(Error('Las unidades deben registrarse como números enteros'),{status:400});
  const updated=await c.query('UPDATE ingredients SET stock=stock-$2 WHERE id=$1 AND stock >= $2 RETURNING id',[ingredientId,amount]);
  if(!updated.rowCount)throw Object.assign(Error('Stock insuficiente para registrar la merma'),{status:409});
  await c.query('INSERT INTO waste(id,recorded_at,ingredient_id,quantity,reason) VALUES($1,current_date,$2,$3,$4)',[`MER-${Date.now()}`,ingredientId,amount,reason.trim()]);
  await c.query("INSERT INTO inventory_movements(ingredient_id,movement_type,quantity) VALUES($1,'MERMA',$2)",[ingredientId,amount]);
  await c.query('COMMIT');
  res.status(201).json({ok:true});
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}));
app.get('/api/admin/recommendations',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const inventory=(await pool.query('SELECT i.id,i.name,i.unit,i.stock,i.minimum_stock,i.unit_cost,s.name supplier FROM ingredients i LEFT JOIN suppliers s ON s.id=i.supplier_id ORDER BY i.id')).rows;
 const history=(await pool.query('SELECT ingredient_id,unit_cost,created_at FROM price_history ORDER BY created_at DESC,id DESC')).rows;
 const sales=(await pool.query('SELECT product_id,sold_on,sum(quantity)::numeric quantity FROM historical_sales GROUP BY product_id,sold_on ORDER BY sold_on')).rows;
 const recipeRows=(await pool.query('SELECT product_id,ingredient_id,quantity FROM recipes')).rows;
<<<<<<< HEAD
 const avgUse={};
 for(const i of inventory){
   let total=0;
   for(const sale of sales){const rec=recipeRows.find(x=>x.product_id===sale.product_id&&x.ingredient_id===i.id);if(rec)total+=Number(rec.quantity)*Number(sale.quantity)}
   avgUse[i.id]=total/Math.max(1,new Set(sales.map(x=>String(x.sold_on).slice(0,10))).size);
 }
 const suggestions=inventory.map(i=>{
   const stock=Number(i.stock),minimum=Number(i.minimum_stock),avg=avgUse[i.id]||0;
   const traditionalBuy=Math.max(0,minimum-stock);
   const target=Math.max(minimum*1.25,avg*2);
   return {ingredientId:i.id,name:i.name,unit:i.unit,stock,minimumStock:minimum,avgDailyUse:Number(avg.toFixed(2)),traditionalBuy,aiSuggestedBuy:Math.max(0,Math.ceil(target-stock)),unitCost:Number(i.unit_cost),supplier:i.supplier,reason:stock<=minimum?'Stock por debajo del mínimo': 'Reposición preventiva según consumo histórico'};
 });
 const critical=suggestions.filter(x=>x.stock<=x.minimumStock);
 let aiText='Motor estadístico local: prioriza los insumos críticos y estima reposición con consumo histórico de cuatro fechas. Configura GEMINI_API_KEY para análisis generativo adicional.';
 if(process.env.GEMINI_API_KEY){
   try{
    const genAI=new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model=genAI.getGenerativeModel({model:process.env.GEMINI_MODEL||'gemini-2.5-flash'});
    const prompt='Analiza compras para una silpanchería. Usa solo el JSON dado. Devuelve en español recomendaciones concretas, cantidad y unidad, motivo, riesgo de precio y supuestos. No inventes proveedores ni datos. La persona administradora decide. Datos: '+JSON.stringify({inventory:suggestions,priceHistory:history,sales});
    const out=await model.generateContent(prompt);aiText=out.response.text();
   }catch(e){aiText='IA externa no disponible; se conserva la recomendación estadística local.'}
 }
 const payload={suggestions,critical,generatedAt:new Date().toISOString()};
 const saved=await pool.query('INSERT INTO recommendation_reviews(generated_by,payload,traditional,ai_text) VALUES($1,$2,$3,$4) RETURNING id,status,created_at',[req.user.sub,payload,critical.map(x=>({ingredientId:x.ingredientId,name:x.name,buy:x.traditionalBuy,unit:x.unit})),aiText]);
 res.json({recommendationId:saved.rows[0].id,status:saved.rows[0].status,createdAt:saved.rows[0].created_at,suggestions,traditional:critical.map(x=>({ingredientId:x.ingredientId,ingredient:x.name,buy:x.traditionalBuy,unit:x.unit})),ai:aiText,comparison:{traditionalRule:'Reponer exactamente la diferencia entre stock mínimo y stock actual.',example:{beef:Math.max(0,1500-440),orange:Math.max(0,2000-500)}},requiresHumanApproval:true});
=======
 const products=(await pool.query(`SELECT p.id,p.name,p.sale_price,p.base_cost,round(sum(r.quantity*i.unit_cost),2) current_cost
   FROM products p JOIN recipes r ON r.product_id=p.id JOIN ingredients i ON i.id=r.ingredient_id
   WHERE p.active GROUP BY p.id ORDER BY p.name`)).rows;
 const orders=(await pool.query("SELECT id,mode,table_number,status,created_at FROM orders WHERE status IN ('Pendiente','En preparación') ORDER BY created_at LIMIT 100")).rows;
 const {suggestions,critical,priceSuggestions,waitingOrders,analysis,source,salesDays}=buildRecommendation({inventory,history,sales,recipeRows,products,orders});
 const traditional=critical.map(x=>({ingredientId:x.ingredientId,ingredient:x.name,buy:x.traditionalBuy,unit:x.unit}));
 const beef=suggestions.find(item=>item.ingredientId==='INS-01');
 const orange=suggestions.find(item=>item.ingredientId==='INS-11');
 const comparison={traditionalRule:'Reponer exactamente la diferencia entre stock mínimo y stock actual.',example:{beef:beef?.traditionalBuy||0,orange:orange?.traditionalBuy||0}};
 const payload={suggestions,critical,priceSuggestions,waitingOrders,source,salesDays,comparison,generatedAt:new Date().toISOString()};
 const saved=await pool.query('INSERT INTO recommendation_reviews(generated_by,payload,traditional,ai_text) VALUES($1,$2,$3,$4) RETURNING id,status,created_at',[req.user.sub,JSON.stringify(payload),JSON.stringify(traditional),analysis]);
 res.json({recommendationId:saved.rows[0].id,status:saved.rows[0].status,createdAt:saved.rows[0].created_at,suggestions,traditional,priceSuggestions,waitingOrders,source,ai:analysis,comparison,requiresHumanApproval:true});
>>>>>>> 9325837 (feat(recomendaciones): propone compras y precios con aprobación)
}));
app.patch('/api/admin/recommendations/:id/review',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const {decision,note=''}=req.body;
 if(!['Aprobada','Descartada'].includes(decision))return res.status(400).json({error:'La decisión debe ser Aprobada o Descartada'});
 if(typeof note!=='string'||note.length>500)return res.status(400).json({error:'La nota debe tener hasta 500 caracteres'});
 const c=await pool.connect();
 try{
  await c.query('BEGIN');
  const found=await c.query('SELECT id,status,payload FROM recommendation_reviews WHERE id=$1 FOR UPDATE',[req.params.id]);
  if(!found.rowCount)throw Object.assign(Error('Recomendación no encontrada'),{status:404});
  if(found.rows[0].status!=='Pendiente')throw Object.assign(Error('La recomendación ya fue revisada'),{status:409});
  const priceSuggestions=decision==='Aprobada'&&Array.isArray(found.rows[0].payload?.priceSuggestions)?found.rows[0].payload.priceSuggestions:[];
  for(const proposal of priceSuggestions){
   const product=await c.query('SELECT id,sale_price FROM products WHERE id=$1 AND active FOR UPDATE',[proposal.productId]);
   if(!product.rowCount||Math.abs(Number(product.rows[0].sale_price)-Number(proposal.currentPrice))>0.001)
    throw Object.assign(Error('Los precios cambiaron; genera una recomendación nueva'),{status:409});
   const cost=await c.query('SELECT round(sum(r.quantity*i.unit_cost),2) current_cost FROM recipes r JOIN ingredients i ON i.id=r.ingredient_id WHERE r.product_id=$1',[proposal.productId]);
   if(Math.abs(Number(cost.rows[0].current_cost)-Number(proposal.currentCost))>0.01)
    throw Object.assign(Error('Los costos cambiaron; genera una recomendación nueva'),{status:409});
   await c.query('UPDATE products SET sale_price=$2,base_cost=$3 WHERE id=$1',[proposal.productId,proposal.suggestedPrice,proposal.currentCost]);
  }
  const updated=await c.query('UPDATE recommendation_reviews SET status=$2,reviewed_by=$3,reviewed_at=now(),review_note=$4 WHERE id=$1 RETURNING id,status,reviewed_at,review_note',[req.params.id,decision,req.user.sub,note.trim()]);
  await c.query('COMMIT');
  res.json({ok:true,review:updated.rows[0],appliedPrices:priceSuggestions.map(proposal=>({productId:proposal.productId,price:proposal.suggestedPrice}))});
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}));
app.get('/api/admin/recommendations/history',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const r=await pool.query('SELECT id,created_at,payload,traditional,ai_text,status,reviewed_at,review_note FROM recommendation_reviews ORDER BY created_at DESC LIMIT 50');
 res.json(r.rows);
}));
app.post('/api/admin/bootstrap',asyncRoute(async(req,res)=>{const secret=process.env.ADMIN_BOOTSTRAP_SECRET;if(!secret||req.headers['x-bootstrap-secret']!==secret)return res.status(403).json({error:'Bootstrap no autorizado'});const {name,email,password}=req.body;if(!name||!email||!password||password.length<16)return res.status(400).json({error:'Datos inválidos; contraseña de al menos 16 caracteres'});const exists=await pool.query("SELECT id FROM app_users WHERE role='admin'");if(exists.rowCount)return res.status(409).json({error:'Ya existe el administrador único'});const hash=await bcrypt.hash(password,12);const u=await pool.query("INSERT INTO app_users(name,email,password_hash,role) VALUES($1,lower($2),$3,'admin') RETURNING id,name,email,role",[name,email,hash]);res.status(201).json({user:u.rows[0]})}));

// Respuesta JSON clara para rutas inexistentes, en lugar del HTML "Cannot GET" de Express.
app.use((req,res)=>res.status(404).json({
  error:'Ruta no encontrada',
  method:req.method,
  path:req.originalUrl,
  hint:'Comprueba que la ruta comience con /api/ y que el método HTTP sea correcto.'
}));

app.use((err,req,res,next)=>{
  console.error(err);
  if (err.code === '23505') return res.status(409).json({error:'El correo o identificador ya está registrado'});
  res.status(err.status||500).json({error:err.status?err.message:'Error interno del servidor'});
});
if(require.main===module){app.listen(process.env.PORT||3000,()=>console.log('SILPAN AI escuchando en puerto '+(process.env.PORT||3000)));}
module.exports=app;
