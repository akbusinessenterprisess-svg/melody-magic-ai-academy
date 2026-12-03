import {auth,onAuthStateChanged} from './firebase.js';
import {getStudentAccess} from './access.js';
const page=location.pathname.split('/').pop()||'index.html';
const next=encodeURIComponent(page+location.search);
document.documentElement.classList.add('mma-access-checking');
function lockPage(title,message){
 document.documentElement.classList.remove('mma-access-checking');
 document.body.innerHTML='<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#050506;color:#f7f2e8;font:16px/1.6 system-ui,Arial"><section style="width:min(560px,100%);padding:26px;border:1px solid #f5c542;border-radius:16px;background:#15110b"><div style="color:#f5c542;font-size:12px;font-weight:800;letter-spacing:2px">MELODY MAGIC AI MUSIC ACADEMY</div><h1 style="color:#f5c542;margin:12px 0 6px">'+title+'</h1><p>'+message+'</p><p><a style="display:inline-block;background:#f5c542;color:#15110a;padding:11px 16px;border-radius:8px;font-weight:800;text-decoration:none" href="./plans.html">View plans</a> <a style="color:#f5c542;margin-left:12px" href="./student.html">Student Hub</a></p></section></main>';
}
let handled=false,unsubscribe;
unsubscribe=onAuthStateChanged(auth,async user=>{
 if(handled)return;handled=true;unsubscribe?.();
 if(!user){location.replace('./account.html?next='+next);return;}
 try{
  const access=await getStudentAccess(user);
  if(!access.allowed){lockPage('Your 3-day demo has ended','Your free demo began at your first successful sign-in. Choose a plan to continue learning. You can still sign in and access your Student Hub.');return;}
  document.documentElement.classList.remove('mma-access-checking');
  const main=document.querySelector('main');
  if(main){const note=document.createElement('p');note.style.cssText='margin:8px auto;padding:8px 12px;max-width:1100px;color:#f5c542;font:12px system-ui;text-align:right';note.textContent=access.paidActive?'Subscription active':'3-day free demo · '+Math.ceil(access.remainingMs/3600000)+' hours remaining';main.prepend(note);}
  if(access.trialActive)setTimeout(()=>lockPage('Your 3-day demo has ended','Choose a plan to continue learning. Your account and saved progress remain available.'),access.remainingMs);
 }catch(error){lockPage('We could not verify your access','Please refresh and try again. If this continues, contact Melody Magic Music Studio.');console.error(error);}
});