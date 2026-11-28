require('dotenv').config();
const {Pool}=require('pg'),fs=require('node:fs'),path=require('node:path');
if(!process.env.DATABASE_URL) throw new Error('Configura DATABASE_URL en .env');
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}});
(async()=>{try{const sql=fs.readFileSync(path.join(__dirname,'../db/schema.sql'),'utf8');await pool.query(sql);console.log('Esquema aplicado. No se eliminan tablas ni datos existentes.');}catch(e){console.error(e);process.exitCode=1}finally{await pool.end()}})();
