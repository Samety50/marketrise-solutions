// Read-only lead inspection for the project owner; run in a trusted terminal only.
// Usage: npm run leads
const base=process.env.SUPABASE_URL?.replace(/\/$/,''),key=process.env.SUPABASE_SECRET_KEY;
if(!base||!key){console.error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env first.');process.exit(1);}
const r=await fetch(`${base}/rest/v1/enquiries?select=id,created_at,name,email,service,message,state,attempts&order=created_at.desc&limit=25`,{
 headers:{apikey:key,Accept:'application/json'}
});
if(!r.ok){console.error('Supabase returned HTTP',r.status);process.exit(1);}
const rows=await r.json();
console.table(rows.map(({id,created_at,name,email,service,state,attempts})=>({id,created_at,name,email,service,state,attempts})));
if(process.argv.includes('--details')){
 for(const row of rows)console.log(row.id+'\n'+row.message+'\n');
}
