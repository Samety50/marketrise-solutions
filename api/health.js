import {rpc} from '../lib/storage.js';
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({ok:false});}
  try{
    const s=await rpc('health_summary',{});
    return res.status(s.delayed>0?503:200).json({ok:s.delayed===0,delayedNotifications:s.delayed});
  }catch{ return res.status(503).json({ok:false}); }
}
