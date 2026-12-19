import {timingSafeEqual} from 'node:crypto';
import {processNotifications} from '../lib/email.js';
import {rpc} from '../lib/storage.js';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false});}
  const expected=process.env.CRON_SECRET, supplied=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!expected||!supplied||Buffer.byteLength(expected)!==Buffer.byteLength(supplied)||!timingSafeEqual(Buffer.from(expected),Buffer.from(supplied)))return res.status(401).json({ok:false});
  try{
    const results=await processNotifications(2);
    // Retention policy: 90 days unless explicitly adjusted, never longer than 3 years.
    const days=Number(process.env.RETENTION_DAYS||90);
    if(!Number.isInteger(days)||days<1||days>1095)throw Error('Invalid retention days');
    await rpc('prune_enquiries',{p_retention_days:days});
    return res.status(200).json({ok:true,processed:results.length,failed:results.filter(x=>!x.ok).length});
  }catch(err){console.error('Cron failed:',err.message);return res.status(503).json({ok:false});}
}
