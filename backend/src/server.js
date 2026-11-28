require('dotenv').config();
const {randomUUID}=require('node:crypto');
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
const validSalePrice=value=>{const price=Number(value);return Number.isFinite(price)&&price>0&&price<=99999999&&Math.abs(price*100-Math.round(price*100))<1e-6?price:null};
async function validatedRecipe(c,recipe){
 if(!Array.isArray(recipe)||recipe.length<1||recipe.length>30)throw Object.assign(Error('La receta debe tener entre 1 y 30 insumos'),{status:400});
 const ids=new Set();
 for(const line of recipe){const quantity=Number(line?.quantity);if(typeof line?.ingredientId!=='string'||!line.ingredientId||ids.has(line.ingredientId)||!Number.isFinite(quantity)||quantity<=0||quantity>1000000||Math.abs(quantity*1000-Math.round(quantity*1000))>1e-6)throw Object.assign(Error('Cada insumo debe ser único y tener una cantidad positiva de hasta tres decimales'),{status:400});ids.add(line.ingredientId)}
 const ingredients=(await c.query('SELECT id,unit,unit_cost FROM ingredients WHERE id=ANY($1::text[]) FOR SHARE',[...ids])).rows;
 if(ingredients.length!==ids.size)throw Object.assign(Error('La receta contiene un insumo no registrado'),{status:400});
 return recipe.map(line=>{const ingredient=ingredients.find(item=>item.id===line.ingredientId),quantity=Number(line.quantity);if(ingredient.unit==='unid'&&!Number.isInteger(quantity))throw Object.assign(Error('Los insumos en unidades requieren cantidades enteras'),{status:400});return {ingredientId:line.ingredientId,quantity,unitCost:Number(ingredient.unit_cost)}});
}
app.get('/api/admin/products',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const products=(await pool.query('SELECT id,name,category,area,sale_price,base_cost FROM products WHERE active ORDER BY name')).rows;
 const lines=(await pool.query('SELECT r.product_id,r.ingredient_id,r.quantity,i.name ingredient_name,i.unit,i.unit_cost FROM recipes r JOIN ingredients i ON i.id=r.ingredient_id JOIN products p ON p.id=r.product_id WHERE p.active ORDER BY i.name')).rows;
 res.json(products.map(product=>{const recipe=lines.filter(line=>line.product_id===product.id).map(line=>({ingredientId:line.ingredient_id,name:line.ingredient_name,unit:line.unit,quantity:Number(line.quantity),unitCost:Number(line.unit_cost)}));return {id:product.id,name:product.name,category:product.category,area:product.area,salePrice:Number(product.sale_price),currentCost:Number(recipe.reduce((total,line)=>total+line.quantity*line.unitCost,0).toFixed(2)),recipe}}));
}));
app.post('/api/admin/products',auth,roles('admin'),asyncRoute(async(req,res)=>{
 const {name,category,recipe}=req.body||{},salePrice=validSalePrice(req.body?.salePrice);
 if(typeof name!=='string'||!name.trim()||name.trim().length>120||!['Platos','Bebidas'].includes(category)||salePrice===null)return res.status(400).json({error:'Indica nombre, categoría y precio de venta válido'});
 const c=await pool.connect();try{await c.query('BEGIN');const lines=await validatedRecipe(c,recipe),baseCost=Number(lines.reduce((total,line)=>total+line.quantity*line.unitCost,0).toFixed(2)),id=`PROD-${randomUUID().slice(0,8).toUpperCase()}`,area=category==='Platos'?'Cocina':'Barra';await c.query('INSERT INTO products(id,name,category,area,sale_price,base_cost) VALUES($1,$2,$3,$4,$5,$6)',[id,name.trim(),category,area,salePrice,baseCost]);for(const line of lines)await c.query('INSERT INTO recipes(product_id,ingredient_id,quantity) VALUES($1,$2,$3)',[id,line.ingredientId,line.quantity]);await c.query('COMMIT');res.status(201).json({product:{id,name:name.trim(),category,area,price:salePrice,baseCost},recipe:lines})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
}));
app.patch('/api/admin/products/:id/price',auth,roles('admin'),asyncRoute(async(req,res)=>{const salePrice=validSalePrice(req.body?.salePrice);if(salePrice===null)return res.status(400).json({error:'Indica un precio positivo con hasta dos decimales'});const updated=await pool.query('UPDATE products SET sale_price=$2 WHERE id=$1 AND active RETURNING id,name,category,area,sale_price AS price',[req.params.id,salePrice]);if(!updated.rowCount)return res.status(404).json({error:'Producto no encontrado'});res.json({product:updated.rows[0]})}));
app.patch('/api/admin/products/:id/recipe',auth,roles('admin'),asyncRoute(async(req,res)=>{const c=await pool.connect();try{await c.query('BEGIN');const product=await c.query('SELECT id FROM products WHERE id=$1 AND active FOR UPDATE',[req.params.id]);if(!product.rowCount)throw Object.assign(Error('Producto no encontrado'),{status:404});const lines=await validatedRecipe(c,req.body?.recipe);await c.query('DELETE FROM recipes WHERE product_id=$1',[req.params.id]);for(const line of lines)await c.query('INSERT INTO recipes(product_id,ingredient_id,quantity) VALUES($1,$2,$3)',[req.params.id,line.ingredientId,line.quantity]);const baseCost=Number(lines.reduce((total,line)=>total+line.quantity*line.unitCost,0).toFixed(2));await c.query('UPDATE products SET base_cost=$2 WHERE id=$1',[req.params.id,baseCost]);await c.query('COMMIT');res.json({ok:true,productId:req.params.id,recipe:lines,currentCost:baseCost})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));
app.get('/api/inventory',auth,roles('admin','kitchen'),asyncRoute(async(req,res)=>{const r=await pool.query('SELECT i.*,s.name supplier_name FROM ingredients i LEFT JOIN suppliers s ON s.id=i.supplier_id ORDER BY i.id');res.json(r.rows)}));
app.patch('/api/admin/inventory/:id/stock',auth,roles('admin'),asyncRoute(async(req,res)=>{const stock=Number(req.body?.stock);if(req.body?.stock===null||req.body?.stock===undefined||!Number.isFinite(stock)||stock<0||Math.round(stock*1000)!==stock*1000)return res.status(400).json({error:'Indica una existencia válida con hasta tres decimales'});const c=await pool.connect();try{await c.query('BEGIN');const found=await c.query('SELECT id,name,unit,stock FROM ingredients WHERE id=$1 FOR UPDATE',[req.params.id]);if(!found.rowCount)throw Object.assign(Error('Insumo no encontrado'),{status:404});const item=found.rows[0];if(item.unit==='unid'&&!Number.isInteger(stock))throw Object.assign(Error('Las unidades deben ser números enteros'),{status:400});const difference=Number((stock-Number(item.stock)).toFixed(3));if(difference===0)throw Object.assign(Error('La nueva existencia debe ser distinta de la actual'),{status:400});const updated=await c.query('UPDATE ingredients SET stock=$2 WHERE id=$1 RETURNING id,name,unit,stock,minimum_stock',[item.id,stock]);await c.query('INSERT INTO inventory_movements(ingredient_id,movement_type,quantity) VALUES($1,$2,$3)',[item.id,difference>0?'AJUSTE_ENTRADA':'AJUSTE_SALIDA',Math.abs(difference)]);await c.query('COMMIT');res.json({item:updated.rows[0],difference})}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}));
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
app.get('/api/admin/prices/history',auth,roles('admin'),asyncRoute(async(req,res)=>{const rows=await pool.query(`SELECT ph.id,ph.ingredient_id,i.name ingredient_name,i.unit,ph.unit_cost,ph.recorded_at,ph.created_at,ph.note,s.name supplier_name FROM price_history ph JOIN ingredients i ON i.id=ph.ingredient_id LEFT JOIN suppliers s ON s.id=ph.supplier_id ORDER BY ph.created_at DESC,ph.id DESC LIMIT 100`);res.json(rows.rows)}));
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
