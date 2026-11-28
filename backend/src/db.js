const {Pool}=require('pg');
if(!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL');
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:10});
module.exports={pool};
