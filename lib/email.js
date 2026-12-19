import {rpc} from './storage.js';

function providerConfig() {
  const key=process.env.RESEND_API_KEY, from=process.env.MAIL_FROM, to=process.env.MAIL_TO;
  if(!key||!from||!to)throw new Error('Resend credentials are not configured');
  return {key,from,to};
}
export async function processNotifications(limit=2) {
  const rows=await rpc('claim_notifications',{p_limit:limit});
  const results=[];
  for(const lead of rows) {
    try {
      const {key,from,to}=providerConfig();
      const response=await fetch('https://api.resend.com/emails', {
        method:'POST',
        headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','Idempotency-Key':`marketrise-${lead.id}`},
        body:JSON.stringify({
          from,to:[to],reply_to:lead.email,
          subject:`MarketRise enquiry: ${lead.service}`,
          text:`Reference: ${lead.id}\nName: ${lead.name}\nEmail: ${lead.email}\nService: ${lead.service}\n\n${lead.message||'No project description supplied.'}`
        }),signal:AbortSignal.timeout(10000)
      });
      if(!response.ok)throw new Error('Resend rejected notification, HTTP '+response.status);
      const result=await response.json();
      if(!result?.id)throw Error('Resend did not return message ID');
      await rpc('mark_notification_sent',{p_id:lead.id,p_provider_id:result.id});
      results.push({id:lead.id,ok:true});
    }catch(error) {
      // Enquiry remains saved; a scheduled job can retry notifications.
      console.error('Notification attempt failed',lead.id,String(error.message).slice(0,150));
      try{await rpc('mark_notification_failed',{p_id:lead.id,p_error:String(error.message).slice(0,150)});}catch(err){console.error('Could not update notification status',lead.id,err.message);}
      results.push({id:lead.id,ok:false});
    }
  }
  return results;
}
