import {randomUUID} from 'node:crypto';
import {anonymousIpHash,fingerprint,normalize} from '../lib/validation.js';
import {rpc} from '../lib/storage.js';
import {processNotifications} from '../lib/email.js';

function reply(res,status,data,asJson=true) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(asJson)return res.status(status).json(data);
  if(data.ok){res.writeHead(303,{Location:'/thank-you/','Cache-Control':'no-store'});return res.end();}
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.statusCode=status;
  return res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enquiry could not be sent</title></head><body><main style="max-width:600px;margin:5rem auto;font-family:Arial,sans-serif;padding:1rem"><h1>We could not submit your enquiry</h1><p>${data.message.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</p><p><a href="/contact/">Try again</a> · <a href="https://wa.me/919873660525">Chat on WhatsApp</a></p></main></body></html>`);
}

async function getBody(req){
  if (req.body!=null){
    const size=Buffer.byteLength(typeof req.body==='string'?req.body:JSON.stringify(req.body));
    if(size>16384)throw Object.assign(Error('Body too large'),{status:413});
    if(typeof req.body==='object')return req.body;
    if(req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return Object.fromEntries(new URLSearchParams(req.body));
    return JSON.parse(req.body);
  }
  const parts=[];let n=0;
  for await(const chunk of req){n+=chunk.length;if(n>16384)throw Object.assign(Error('Body too large'),{status:413});parts.push(chunk);}
  const text=Buffer.concat(parts).toString('utf8');
  if(req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return Object.fromEntries(new URLSearchParams(text));
  if(req.headers['content-type']?.startsWith('application/json'))return JSON.parse(text);
  throw Object.assign(Error('Unsupported format'),{status:415});
}

export default async function handler(req,res) {
  const asJson=String(req.headers.accept||'').includes('application/json')||String(req.headers['content-type']||'').startsWith('application/json');
  if(req.method!=='POST') {res.setHeader('Allow','POST');return reply(res,405,{ok:false,message:'Method not allowed.'},asJson);}
  if(process.env.PRIVACY_APPROVED!=='1')return reply(res,503,{ok:false,message:'Enquiries are temporarily unavailable. Contact us on WhatsApp.'},asJson);
  const host=String(req.headers.host||'').toLowerCase();
  const origin=String(req.headers.origin||'');
  // Strict same-origin for browsers; do not allow cross-site POSTs or CORS.
  if(!origin||![`https://${host}`,`http://${host}`].includes(origin)||req.headers['sec-fetch-site']==='cross-site')return reply(res,403,{ok:false,message:'Please submit your enquiry from this website.'},asJson);
  try {
    const type=String(req.headers['content-type']||'');
    if(!type.startsWith('application/json')&&!type.startsWith('application/x-www-form-urlencoded'))return reply(res,415,{ok:false,message:'Unsupported form format.'},asJson);
    const body=await getBody(req);
    if(body?.website)return reply(res,400,{ok:false,message:'Unable to submit this enquiry.'},asJson);
    if(!body?.requestId)body.requestId=randomUUID(); // Native, no-JS form fallback.
    const p=normalize(body);
    if(!p)return reply(res,400,{ok:false,message:'Please check your name, email, service and privacy consent.'},asJson);
    const record=await rpc('accept_enquiry',{
      p_id:p.requestId,p_fingerprint:fingerprint(p),p_ip_hash:anonymousIpHash(req),
      p_name:p.name,p_email:p.email,p_service:p.service,p_message:p.message
    });
    switch(record?.state){
      case 'created': case 'duplicate': {
        // Don't report failure after durable storage; notification is best effort here and retried via cron.
        try{await processNotifications(1);}catch(err){console.error('Post-submit notification issue',err.message);}
        return reply(res,record.state==='created'?201:200,{ok:true,reference:p.requestId},asJson);
      }
      case 'limited':return reply(res,429,{ok:false,message:'Too many enquiries. Please try again in 15 minutes or contact us on WhatsApp.'},asJson);
      case 'conflict':return reply(res,409,{ok:false,message:'This submission reference is already in use. Please edit your form and retry.'},asJson);
      default:throw Error('Unexpected database result');
    }
  }catch(err){
    if(err.status===413)return reply(res,413,{ok:false,message:'The enquiry is too long.'},asJson);
    console.error('Contact API failed:',err.name,err.message);
    return reply(res,503,{ok:false,message:'We could not save your enquiry. Please try again or contact us on WhatsApp.'},asJson);
  }
}
