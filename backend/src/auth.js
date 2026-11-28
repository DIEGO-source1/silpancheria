const bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken');
const {pool}=require('./db');
const secret=()=>{if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)throw new Error('JWT_SECRET debe tener al menos 32 caracteres');return process.env.JWT_SECRET};
async function login(db,email,password){const {rows}=await db.query('SELECT id,name,email,password_hash,role FROM app_users WHERE lower(email)=lower($1) AND active=true',[email]);const u=rows[0];if(!u||!await bcrypt.compare(password,u.password_hash))throw Object.assign(new Error('Correo o contraseña incorrectos'),{status:401});return {token:jwt.sign({sub:u.id,role:u.role},secret(),{expiresIn:'8h'}),user:{id:u.id,name:u.name,email:u.email,role:u.role}}}
function auth(req,res,next){
 let payload;
 try{
  const header=req.headers.authorization||'';
  if(!header.startsWith('Bearer '))throw Error('Sesión requerida');
  payload=jwt.verify(header.slice(7),secret());
  if(typeof payload!=='object'||!payload.sub)throw Error('Token inválido');
 }catch(e){return res.status(401).json({error:'Sesión inválida o vencida'})}
 pool.query('SELECT id,role,active FROM app_users WHERE id=$1',[payload.sub]).then(({rows})=>{
  const user=rows[0];
  if(!user||!user.active)return res.status(401).json({error:'Sesión inválida o vencida'});
  req.user={sub:user.id,role:user.role};
  next();
 }).catch(next);
}
function roles(...allowed){return (req,res,next)=>allowed.includes(req.user.role)?next():res.status(403).json({error:'No tienes permisos para esta operación'})}
module.exports={bcrypt,login,auth,roles};
