const fs=require('node:fs');
const path=require('node:path');
const backend=path.resolve(__dirname,'../backend');
require(path.join(backend,'node_modules/dotenv')).config({path:path.join(backend,'.env')});
const mongoose=require(path.join(backend,'node_modules/mongoose'));
const Customer=require(path.join(backend,'models/Customer'));
const Parcel=require(path.join(backend,'models/Parcel'));
const Hub=require(path.join(backend,'models/Hub'));
const evidence=path.resolve(__dirname,'../evidence');
const base='http://localhost:4000/api/v1';
async function call(endpoint,method='GET',body,token){
 const start=performance.now();const response=await fetch(base+endpoint,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await response.json();return{method,endpoint,status:response.status,xCache:response.headers.get('x-cache'),ms:Number((performance.now()-start).toFixed(2)),data};
}
async function run(){
 fs.mkdirSync(evidence,{recursive:true});
 const customer=await call('/auth/login','POST',{email:process.env.DEMO_CUSTOMER_EMAIL,password:process.env.DEMO_PASSWORD});
 const agent=await call('/auth/login','POST',{email:process.env.DEMO_AGENT_EMAIL,password:process.env.DEMO_PASSWORD});
 if(customer.status!==200||agent.status!==200)throw new Error('Demo login failed.');
 const token=customer.data.token,agentToken=agent.data.token;
 const initial=await call('/hubs');const hub=initial.data.hubs.find(h=>h.isOperational);
 const timings=[];
 for(let run=1;run<=3;run++){
  // Toggle twice, restoring the original availability and invalidating the cache.
  await call(`/hubs/${hub._id}`,'PATCH',{},agentToken);await call(`/hubs/${hub._id}`,'PATCH',{},agentToken);
  const miss=await call('/hubs'),hit=await call('/hubs');
  if(miss.xCache!=='MISS'||hit.xCache!=='HIT')throw new Error('Unexpected cache sequence.');
  timings.push({run,missMs:miss.ms,hitMs:hit.ms});
  if(run===1)fs.writeFileSync(path.join(evidence,'cache-responses.json'),JSON.stringify({miss,hit},null,2));
 }
 const booking=await call('/parcels','POST',{originHubId:hub._id,destinationCity:'Chennai',weightKg:2,serviceType:'express',charge:1},token);
 if(booking.status!==201)throw new Error('Evidence booking failed.');
 fs.writeFileSync(path.join(evidence,'booking-201.json'),JSON.stringify(booking,null,2));
 const invalid=await call('/parcels/not-an-object-id/cancel','PATCH',undefined,token);
 fs.writeFileSync(path.join(evidence,'validation-400.json'),JSON.stringify(invalid,null,2));
 const duplicate=await call('/auth/register','POST',{name:'Duplicate demo',email:process.env.DEMO_CUSTOMER_EMAIL,password:process.env.DEMO_PASSWORD});
 fs.writeFileSync(path.join(evidence,'duplicate-409.json'),JSON.stringify(duplicate,null,2));
 await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:15000});
 const saved=await Parcel.findById(booking.data.parcel._id).lean();
 fs.writeFileSync(path.join(evidence,'saved-parcel.json'),JSON.stringify({database:mongoose.connection.name,collection:'Parcel',document:saved},null,2));
 const indexes=await Parcel.collection.indexes();fs.writeFileSync(path.join(evidence,'parcel-indexes.json'),JSON.stringify(indexes,null,2));
 await mongoose.disconnect();
 const averages={missMs:Number((timings.reduce((s,r)=>s+r.missMs,0)/3).toFixed(2)),hitMs:Number((timings.reduce((s,r)=>s+r.hitMs,0)/3).toFixed(2))};
 fs.writeFileSync(path.join(evidence,'cache-measurements.json'),JSON.stringify({measuredAt:new Date().toISOString(),method:'Node fetch end-to-end wall-clock, local API backed by MongoDB Atlas; not Postman',timings,averages},null,2));
 console.log(JSON.stringify({bookingStatus:booking.status,charge:booking.data.parcel.charge,invalidStatus:invalid.status,duplicateStatus:duplicate.status,timings,averages},null,2));
}
run().catch(async e=>{console.error('Evidence collection failed:',e.name,e.message);await mongoose.disconnect();process.exitCode=1;});
