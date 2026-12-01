let TalkingAvatar=null,AVATARS=null;
let initializeApp,initializeAppCheck,ReCaptchaEnterpriseProvider,getAI,GoogleAIBackend,getGenerativeModel,getLiveGenerativeModel,ResponseModality;
let firebaseModulesReady=false;
try{
 const [appModule,checkModule,aiModule]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-app-check.js"),
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-ai.js")
 ]);
 ({initializeApp}=appModule);
 ({initializeAppCheck,ReCaptchaEnterpriseProvider}=checkModule);
 ({getAI,GoogleAIBackend,getGenerativeModel,getLiveGenerativeModel,ResponseModality}=aiModule);
 firebaseModulesReady=true;
}catch(error){
 const message='FIREBASE MODULE LOAD FAILED: '+(error?.message||String(error));
 for(const id of ['chatStatus','status']){const el=document.getElementById(id);if(el)el.textContent=message;}
 console.error(message,error);
}
if(firebaseModulesReady){
const $=id=>document.getElementById(id);const DEFAULT_FIREBASE_CONFIG={apiKey:"AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic",authDomain:"melody-magic-ai-academy.firebaseapp.com",projectId:"melody-magic-ai-academy",storageBucket:"melody-magic-ai-academy.firebasestorage.app",messagingSenderId:"846406793827",appId:"1:846406793827:web:e0fdbe2108743381439656",measurementId:"G-VMJDT9D9HS"};let gender='male',app=null,appCheck=null,ai=null,chatModel=null,chatSession=null,lastLesson='',speechRec=null,voiceMode=false,voiceProcessing=false,SpeechRecognitionCtor=null,liveSession=null,liveController=null,avatar3d=null,liveAudioContext=null,liveMicStream=null,liveMicSource=null,liveProcessor=null,liveMuteNode=null,liveOutput=null,liveReceiveTask=null,liveNextPlayTime=0;
const APP_CHECK_SITE_KEY='6Ld7ozguAAAAAMkIK3UdjQxmyvGKNib1UYnENIVa';
const lessons={
singing:"Lesson 1: Healthy breathing and steady tone. Sit or stand comfortably. Relax your jaw and shoulders. Inhale gently for 4 counts; release a soft S for 6 counts. Repeat three times, then hum one comfortable pitch. I will ask: why should we avoid pushing the voice?",
guitar:"Lesson 1: Your guitar strings. From thickest to thinnest, standard tuning is E, A, D, G, B, E. Listen and name the strings. Try plucking one string at a time with relaxed hands. Question: what is the thinnest string called?",
keyboard:"Lesson 1: Find middle C. Locate the group of two black keys. The white key immediately left is C. Find C near the middle of your keyboard, then play C-D-E-F-G slowly. Question: which white key is left of the two black keys?",
drums:"Lesson 1: steady pulse. Count 1, 2, 3, 4 evenly. Tap right hand on 1 and 3; left hand on 2 and 4. Start slowly. Question: what do we call the steady pulse in music?",
theory:"Lesson 1: Notes and pitch. Music notes name sounds. In Western music the notes repeat A, B, C, D, E, F, G. Question: after G, which note comes next?",
hindustani:"Lesson 1: Begin with Sa. Find a comfortable pitch and sing Sa slowly with a tanpura reference. Keep the sound relaxed and steady. Question: what is the first swara called?",
carnatic:"Lesson 1: Learn the basic swaras Sa, Ri, Ga, Ma, Pa, Da, Ni. Sing slowly with a steady sruti. Question: which swara comes after Ma?",
bass:"Lesson 1: Standard bass tuning is E, A, D, G from the thickest to thinnest string. Pluck gently and keep notes even. Question: what is the thinnest string tuned to?",
harmonium:"Lesson 1: Sit comfortably, use a steady bellows motion, and play one middle-register key at a time. Keep the airflow smooth. Question: why should the bellows move steadily?",
tabla:"Lesson 1: Identify the dayan (smaller drum) and bayan (larger drum). Sit comfortably and practise a gentle Na stroke on the dayan. Question: which drum is played with the right hand in the usual setup?",
violin:"Lesson 1: Hold the violin comfortably and keep the left wrist relaxed. Begin by listening to the open strings G, D, A, E. Question: name the highest open string.",
flute:"Lesson 1: Relax your shoulders and practise a gentle, steady air stream before trying to make a note. Never force the breath. Question: why is a steady air stream useful?",
western:"Lesson 1: Learn the C major scale: C, D, E, F, G, A, B, C. Listen to each note and sing or play slowly. Question: how many different letter names are in the scale?",
composition:"Lesson 1: Create a short musical motif using three notes. Repeat it, then change the ending. Question: what makes a motif easy to recognise?",
songwriting:"Lesson 1: Start with one clear feeling or story. Write a one-line hook that expresses it simply. Question: what is the main idea of your song?",
production:"Lesson 1: A music project is built from tracks. Start by naming one track for each sound source, such as vocal, guitar or drums. Question: why do we separate sounds onto tracks?",
engineering:"Lesson 1: Follow the signal path from microphone to preamp, interface and recording software. Set gain so peaks do not clip. Question: what does clipping sound like?"
};
async function load3DTeacher(){
 const container=$('avatar3d'); if(!container)return;
 try{if(!TalkingAvatar){const avatarModule=await import('@interviewflowai/talking-avatar');TalkingAvatar=avatarModule.TalkingAvatar;AVATARS=avatarModule.AVATARS;}}catch(importError){container.innerHTML='<div style="padding:16px;color:#f5c542;text-align:center">3D avatar unavailable. Voice teacher can still work.</div>';status('3D avatar unavailable; voice teacher remains available.');return;}
 try{
  if(avatar3d){avatar3d.dispose();avatar3d=null;}
  ttsStreamAttached=false;
  container.innerHTML='';
  status('Loading '+(gender==='female'?'female':'male')+' 3D teacher…');
  avatar3d=new TalkingAvatar({container,avatarUrl:gender==='female'?AVATARS.female:AVATARS.male,onError:e=>status('Avatar load error: '+(e.message||e))});
  await avatar3d.ready;
  avatar3d.setStatus('listening');
  status((gender==='female'?'Female':'Male')+' 3D teacher ready. Choose a lesson or start voice conversation.');
 }catch(e){avatar3d=null;container.innerHTML='<div style="padding:16px;color:#f5c542;text-align:center">3D teacher failed to load: '+(e.message||e)+'</div>';status('3D teacher error: '+(e.message||e));}
}
function teacherPrompt(){const selected=$('voiceLang').selectedOptions[0].text;return `You are a patient, warm ${gender==='female'?'female':'male'} music teacher. STRICT LANGUAGE LOCK: The selected language is ${selected} (${ $('voiceLang').value }). Every word of your reply must be in ${selected} only. Never reply in Hindi unless Hindi is selected. Never switch languages based on the student's language. Use the selected language for greeting, lesson, questions, praise and corrections. Current subject: ${$('subject').selectedOptions[0].text}. Teach one small concept at a time and ask one simple practice question. Give safe gentle singing guidance. Do not claim to see or hear performance unless input actually provides it. Keep replies to 1-3 short spoken sentences.`}
function status(msg){$('status').textContent=msg}
function waitForVoices(synth,timeout=1200){return new Promise(resolve=>{const existing=synth.getVoices();if(existing.length)return resolve(existing);let done=false;const finish=()=>{if(done)return;done=true;synth.removeEventListener?.('voiceschanged',changed);resolve(synth.getVoices()||[])};const changed=()=>finish();synth.addEventListener?.('voiceschanged',changed);setTimeout(finish,timeout);});}
let ttsAudioContext=null,ttsMediaDestination=null,ttsStreamAttached=false,ttsCurrentSource=null,ttsCooldownUntil=0;
async function prepareTtsPlayback(){
 try{
  if(!ttsAudioContext)ttsAudioContext=new (window.AudioContext||window.webkitAudioContext)();
  if(ttsAudioContext.state==='suspended')await ttsAudioContext.resume();
  if(!ttsMediaDestination)ttsMediaDestination=ttsAudioContext.createMediaStreamDestination();
 }catch(e){console.warn('Audio output preparation failed',e)}
}
async function localizeSpeechText(text,languageName,languageCode){
 if(languageCode==='en-US')return text;
 const translator=getGenerativeModel(ai,{
  model:'gemini-3.5-flash-lite',
  systemInstruction:'You are a professional multilingual music teacher and translator. Translate the supplied teacher speech into '+languageName+' only. Preserve the meaning, music terminology, examples and friendly teaching tone. Do not add explanations, English text, labels or quotation marks. If the text is already fully in '+languageName+', return it unchanged.'
 });
 const result=await translator.generateContent('Convert this exact teacher speech into natural spoken '+languageName+'. Output only the translated speech:\\n'+text);
 const translated=result.response.text().trim();
 if(!translated)throw new Error('Could not prepare speech in '+languageName+'.');
 return translated;
}
async function read(text,onDone){
 const original=String(text||'').trim();if(!original){onDone?.();return;}
 if(Date.now()<ttsCooldownUntil){const wait=Math.ceil((ttsCooldownUntil-Date.now())/1000);$('chatStatus').textContent='Voice limit reached. Please wait '+wait+' seconds before speaking again.';onDone?.();return;}
 if(!ai){$('chatStatus').textContent='AI speech is unavailable because the AI connection is not ready.';onDone?.();return;}
 try{
  await prepareTtsPlayback();
  const selectedLang=$('voiceLang')?.value||'en-US';
  const languageName=$('voiceLang')?.selectedOptions?.[0]?.text||selectedLang;
  $('chatStatus').textContent=selectedLang==='en-US'?'Generating teacher voice…':'Preparing '+languageName+' speech…';
  const spoken=await localizeSpeechText(original,languageName,selectedLang);
  const voiceName=gender==='female'?'Kore':'Puck';
  const ttsModel=getGenerativeModel(ai,{
   model:'gemini-3.8-flash-lite-tts',
   generationConfig:{
    responseModalities:[ResponseModality.AUDIO],
    speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName}},languageCode:selectedLang}
   }
  });
  const result=await ttsModel.generateContent([{text:spoken,speechMetadata:{style:gender==='female'?'Warm, clear, friendly female music teacher. Natural Indian pronunciation.':'Warm, clear, friendly male music teacher. Natural Indian pronunciation.'}}]);
  const response=result.response;
  const parts=response.inlineDataParts?.()||[];
  const candidateParts=response.candidates?.[0]?.content?.parts||[];
  const audioPart=parts.find(part=>String(part.mimeType||'').startsWith('audio/'))||candidateParts.find(part=>String(part.mimeType||part.inlineData?.mimeType||'').startsWith('audio/'));
  const audioBase64=audioPart?.inlineData?.data||audioPart?.data;
  if(!audioBase64){const detail=candidateParts.map(part=>Object.keys(part||{}).join(',')).join(' | ')||'no candidate parts';throw new Error('Gemini returned no audio data ('+detail+'). Check TTS model access and App Check.');}
  const wavBytes=Uint8Array.from(atob(audioBase64),ch=>ch.charCodeAt(0));
  const audioBuffer=await ttsAudioContext.decodeAudioData(wavBytes.buffer.slice(0));
  try{ttsCurrentSource?.stop()}catch{}
  const source=ttsAudioContext.createBufferSource();source.buffer=audioBuffer;ttsCurrentSource=source;
  // Always play speech through the device speakers/headphones. Avatar stream is an additional branch only.
  source.connect(ttsAudioContext.destination);
  if(avatar3d?.attachStream&&ttsMediaDestination){
   try{
    if(!ttsStreamAttached){await avatar3d.attachStream(ttsMediaDestination.stream);ttsStreamAttached=true;}
    source.connect(ttsMediaDestination);
   }catch(avatarAudioError){console.warn('Avatar lip-sync stream unavailable:',avatarAudioError);ttsStreamAttached=false;}
  }
  source.onended=()=>{$('visual')?.classList.remove('talking');if(ttsCurrentSource===source)ttsCurrentSource=null;onDone?.()};
  $('visual')?.classList.add('talking');$('chatStatus').textContent='Teacher speaking in '+languageName+'…';
  source.start();
 }catch(e){
  const errorText=e?.message||String(e);if(errorText.includes('429')||/quota exceeded|requests per minute/i.test(errorText))ttsCooldownUntil=Date.now()+35000;
  console.error('Gemini TTS failed:',e);
  $('visual')?.classList.remove('talking');
  // Browser speech fallback: ensure the teacher can still speak if cloud TTS fails.
  try{
   if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
    const fallbackUtterance=new SpeechSynthesisUtterance(original);
    fallbackUtterance.lang=$('voiceLang')?.value||'en-US';
    fallbackUtterance.rate=0.92;
    const voiceList=window.speechSynthesis.getVoices();
    const matchingVoice=voiceList.find(v=>v.lang.toLowerCase()===fallbackUtterance.lang.toLowerCase())||voiceList.find(v=>v.lang.toLowerCase().startsWith(fallbackUtterance.lang.split('-')[0].toLowerCase()));
    if(matchingVoice)fallbackUtterance.voice=matchingVoice;
    fallbackUtterance.onend=()=>{ $('chatStatus').textContent='Teacher speaking (device voice)…';onDone?.();};
    fallbackUtterance.onerror=ev=>{ $('chatStatus').textContent='Voice playback failed: '+(ev.error||'device speech error');onDone?.();};
    $('chatStatus').textContent='Cloud voice failed; trying device voice…';
    window.speechSynthesis.cancel();window.speechSynthesis.speak(fallbackUtterance);
    return;
   }
  }catch(fallbackError){console.error('Device speech fallback error:',fallbackError);}
  $('chatStatus').textContent='AI voice failed: '+(e?.message||String(e))+'; device voice unavailable.';
  onDone?.();
 }
}
function addMsg(who,text,cls=''){const div=document.createElement('div');div.className='msg '+cls;div.textContent=who+': '+text;$('chat').append(div);$('chat').scrollTop=$('chat').scrollHeight}
function getConfig(){try{return JSON.parse(localStorage.getItem('mmacademy-firebase-config')||'{}')}catch{return {}}}
function saveConfig(){const conf={apiKey:$('apiKey').value.trim(),authDomain:$('authDomain').value.trim(),projectId:$('projectId').value.trim(),appId:$('appId').value.trim(),storageBucket:$('storageBucket').value.trim(),messagingSenderId:$('messagingSenderId').value.trim()};if(!conf.apiKey||!conf.projectId||!conf.appId){status('Please enter apiKey, projectId and appId.');return false;}localStorage.setItem('mmacademy-firebase-config',JSON.stringify(conf));if(setupAI(conf)){status('Firebase config saved. AI teacher initialized.');return true;}return false}
function setupAI(conf){try{if(!app)app=initializeApp(conf);if(!appCheck){try{appCheck=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});}catch(checkError){console.error('App Check initialization failed:',checkError);throw new Error('App Check could not initialize: '+(checkError.message||checkError));}}ai=getAI(app,{backend:new GoogleAIBackend()});refreshChatSession();return true;}catch(e){ai=null;chatModel=null;chatSession=null;window.__mmAiInitError=e;status('AI connection setup failed: '+(e.message||e));return false;}}
function refreshChatSession(){if(!ai)return;chatModel=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',systemInstruction:teacherPrompt()+' STRICT LANGUAGE LOCK: reply only in '+$('voiceLang').selectedOptions[0].text+'. Never reply in Hindi unless Hindi is selected; never switch based on student language. Keep every answer concise: usually 1–3 short spoken sentences, then one simple follow-up question. Never answer in English when another language is selected.',generationConfig:{maxOutputTokens:180,temperature:0.4}});chatSession=chatModel.startChat();}
const saved=getConfig();const conf=saved.apiKey?saved:DEFAULT_FIREBASE_CONFIG;for(const k of Object.keys(conf))if($(k))$(k).value=conf[k]||'';const aiReady=setupAI(conf);load3DTeacher();if(aiReady){status('Firebase AI connection initialized. Choose a lesson or start voice conversation.');$('chatStatus').textContent='AI connected. Choose a subject and start voice conversation.';}else{$('chatStatus').textContent='AI setup failed: '+(window.__mmAiInitError?.message||'Check Firebase App Check settings and web app configuration.');}
$('saveConfig').onclick=saveConfig;$('clearConfig').onclick=()=>{localStorage.removeItem('mmacademy-firebase-config');location.reload()};
$('voiceLang').addEventListener('change',()=>{refreshChatSession();$('chatStatus').textContent='Teacher language set to '+$('voiceLang').selectedOptions[0].text+'. Start a new conversation for the change to apply.';});
$('subject').addEventListener('change',()=>{refreshChatSession();$('chatStatus').textContent='Teacher switched to '+$('subject').selectedOptions[0].text+'. Ask your next question.';});
function setGender(g){gender=g;$('male').classList.toggle('active',g==='male');$('female').classList.toggle('active',g==='female');window.speechSynthesis?.cancel();load3DTeacher();refreshChatSession();}
$('male').onclick=()=>setGender('male');$('female').onclick=()=>setGender('female');
$('begin').onclick=async()=>{lastLesson=lessons[$('subject').value];$('lessonText').textContent=lastLesson;addMsg('Teacher',lastLesson);if(!chatSession){$('chatStatus').textContent='AI is not connected. Check Firebase AI Logic setup.';return;}try{$('chatStatus').textContent='Preparing your guided lesson…';const r=await chatSession.sendMessage('Teach my first short lesson in '+$('subject').value+'. Use this outline: '+lastLesson+' Explain one step, then ask me one simple question.');const txt=r.response.text();if(txt){addMsg('Teacher',txt);read(txt);}$('chatStatus').textContent='Lesson started. Answer the teacher in the chat below.';}catch(e){$('chatStatus').textContent='Lesson request failed: '+(e.message||e);}};
$('readLesson').onclick=()=>read(lastLesson||$('lessonText').textContent);
$('quiz').onclick=()=>{const q={singing:'Why do we relax our shoulders before singing?',hindustani:'What is the first swara called?',carnatic:'Which swara comes after Ma?',guitar:'What are the guitar strings from thickest to thinnest?',bass:'What are the four standard bass strings?',keyboard:'Which white key is immediately to the left of two black keys?',harmonium:'Why should harmonium bellows move steadily?',drums:'What is the steady pulse in music called?',tabla:'Which tabla drum is usually played with the right hand?',violin:'Which is the highest open violin string?',flute:'Why is a steady air stream important?',theory:'Which note follows G in the repeating musical note names?',western:'How many different letter names are in the C major scale?',composition:'What is a musical motif?',songwriting:'What is the hook of a song?',production:'Why do we separate sounds onto tracks?',engineering:'What happens when an audio signal clips?'}[$('subject').value]||'What is one important beginner skill in this subject?';$('lessonText').textContent=q;read(q)};
async function sendQuestion(question,autoVoice=false){
 question=question.trim();if(!question)return;addMsg('You',question,'user');
 if(!chatSession){$('chatStatus').textContent='Save Firebase web config first.';voiceProcessing=false;return;}
 try{
  $('chatStatus').textContent='Teacher is thinking…';
  const lang=$('voiceLang').selectedOptions[0].text;
  const r=await chatSession.sendMessage('STRICT LANGUAGE LOCK: Reply ONLY in '+lang+'. Never use Hindi unless Hindi is selected. Do not switch languages based on the student. Keep it to 1–3 short spoken sentences and ask one brief follow-up question. Student says: '+question);
  const answer=r.response.text().trim();addMsg('Teacher',answer);
  $('chatStatus').textContent=voiceMode?'Teacher speaking…':'AI reply received.';
  read(answer,()=>{voiceProcessing=false;if(voiceMode){ $('chatStatus').textContent='Listening… speak when ready.';startListening();}});
 }catch(err){$('chatStatus').textContent='AI error: '+err.message;voiceProcessing=false;if(voiceMode)startListening();}
}
$('chatForm').onsubmit=e=>{e.preventDefault();const q=$('question').value.trim();$('question').value='';sendQuestion(q,false);};
$('voiceLang').addEventListener('change',()=>{refreshChatSession();$('chatStatus').textContent='Language changed to '+$('voiceLang').selectedOptions[0].text+'. Teacher is ready.';});
function startListening(){if(!voiceMode||voiceProcessing)return;SpeechRecognitionCtor=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SpeechRecognitionCtor){voiceMode=false;$('voiceMessage').textContent='🎙️ Start live voice conversation';$('chatStatus').textContent='Voice conversation is not supported in this browser. Try Chrome.';return;}try{speechRec=new SpeechRecognitionCtor();speechRec.lang=$('voiceLang').value;speechRec.interimResults=false;speechRec.continuous=false;speechRec.maxAlternatives=1;speechRec.onstart=()=>{$('chatStatus').textContent='Listening… speak naturally.'};speechRec.onresult=e=>{const spoken=e.results?.[0]?.[0]?.transcript||'';if(spoken){voiceProcessing=true;sendQuestion(spoken,true)}};speechRec.onerror=e=>{if(voiceMode&&e.error!=='no-speech')$('chatStatus').textContent='Microphone: '+e.error};speechRec.onend=()=>{speechRec=null;if(voiceMode&&!voiceProcessing)setTimeout(()=>startListening(),350)};speechRec.start()}catch(e){speechRec=null;if(voiceMode)setTimeout(()=>startListening(),800)}}function createLiveTeacherModel(){
 return getLiveGenerativeModel(ai,{
  model:'gemini-3.1-flash-live-preview',
  systemInstruction:teacherPrompt()+' Speak naturally and conversationally. Teach interactively by voice, one small idea at a time. Listen to the student, respond to what they actually say, ask short follow-up questions, and use the language selected in the Conversation language menu, Never adapt or switch languages based on student speech; obey the selected language only. Do not ask the student to type or press Send. For singing, use gentle and safe vocal guidance.',
  generationConfig:{
   responseModalities:[ResponseModality.AUDIO],
   speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:gender==='female'?'Aoede':'Puck'}}},
   inputAudioTranscription:{},
   outputAudioTranscription:{}
  }
 });
}
function pcm16ToFloat32(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out=new Float32Array(Math.floor(bytes.byteLength/2));
 for(let i=0;i<out.length;i++)out[i]=view.getInt16(i*2,true)/32768;
 return out;
}
function floatToPcm16(samples){
 const out=new ArrayBuffer(samples.length*2),view=new DataView(out);
 for(let i=0;i<samples.length;i++){const v=Math.max(-1,Math.min(1,samples[i]));view.setInt16(i*2,v<0?v*32768:v*32767,true)}
 const bytes=new Uint8Array(out);let binary='';
 for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
 return btoa(binary);
}
function resampleTo16k(input,inputRate){
 if(inputRate===16000)return input;
 const ratio=inputRate/16000,length=Math.floor(input.length/ratio),out=new Float32Array(length);
 for(let i=0;i<length;i++){const pos=i*ratio,left=Math.floor(pos),right=Math.min(left+1,input.length-1),frac=pos-left;out[i]=input[left]*(1-frac)+input[right]*frac}
 return out;
}
function playLivePcm(bytes){
 if(!liveAudioContext||!liveOutput)return;
 const samples=pcm16ToFloat32(bytes);if(!samples.length)return;
 const buffer=liveAudioContext.createBuffer(1,samples.length,24000);buffer.copyToChannel(samples,0);
 const source=liveAudioContext.createBufferSource();source.buffer=buffer;source.connect(liveOutput);
 const now=liveAudioContext.currentTime;liveNextPlayTime=Math.max(liveNextPlayTime,now+.04);
 source.start(liveNextPlayTime);liveNextPlayTime+=buffer.duration;
}
async function receiveLiveAudio(session){
 try{
  for await(const message of session.receive()){
   if(!voiceMode)break;
   if(message.type==='serverContent'){
    if(message.interrupted){liveNextPlayTime=liveAudioContext?.currentTime||0;avatar3d?.setStatus?.('listening');continue}
    const parts=message.modelTurn?.parts||[];
    for(const part of parts)if(part.inlineData?.data&&String(part.inlineData.mimeType||'').startsWith('audio/pcm')){
     const raw=atob(part.inlineData.data),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
     playLivePcm(bytes);
    }
    if(message.turnComplete){$('chatStatus').textContent='Listening… speak naturally.';avatar3d?.setStatus('listening')}
   }
  }
 }catch(e){if(voiceMode)$('chatStatus').textContent='Audio receive error: '+(e.message||e)}
}
async function startLiveMicrophone(session){
 liveAudioContext=new (window.AudioContext||window.webkitAudioContext)();
 await liveAudioContext.resume();
 liveOutput=liveAudioContext.createMediaStreamDestination();
 if(avatar3d?.attachStream)await avatar3d.attachStream(liveOutput.stream).catch(e=>console.warn('Avatar audio sync unavailable:',e));
 liveMicStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
 liveMicSource=liveAudioContext.createMediaStreamSource(liveMicStream);
 liveProcessor=liveAudioContext.createScriptProcessor(4096,1,1);
 liveMuteNode=liveAudioContext.createGain();liveMuteNode.gain.value=0;
 liveProcessor.onaudioprocess=e=>{
  if(!voiceMode||!liveSession)return;
  const channel=e.inputBuffer.getChannelData(0),resampled=resampleTo16k(channel,e.inputBuffer.sampleRate);
  if(resampled.length)session.sendAudioRealtime({data:floatToPcm16(resampled),mimeType:'audio/pcm'}).catch(e=>{if(voiceMode)$('chatStatus').textContent='Microphone audio send failed: '+(e.message||e)});
 };
 liveMicSource.connect(liveProcessor);liveProcessor.connect(liveMuteNode);liveMuteNode.connect(liveAudioContext.destination);
}
async function cleanupLiveAudio(){
 try{liveProcessor&&(liveProcessor.onaudioprocess=null,liveProcessor.disconnect())}catch{}
 try{liveMicSource?.disconnect()}catch{}try{liveMuteNode?.disconnect()}catch{}
 try{liveMicStream?.getTracks().forEach(t=>t.stop())}catch{}
 try{liveOutput?.stream.getTracks().forEach(t=>t.stop())}catch{}
 try{await liveAudioContext?.close()}catch{}
 liveAudioContext=null;liveMicStream=null;liveMicSource=null;liveProcessor=null;liveMuteNode=null;liveOutput=null;liveNextPlayTime=0;
 try{avatar3d?.detachStream()}catch{}
}
async function beginVoiceConversation(){
 if(!ai){$('chatStatus').textContent='AI teacher is not connected. Check Firebase AI and App Check setup.';return;}
 
 voiceMode=true;voiceProcessing=true;$('voiceMessage').textContent='⏹️ Stop live conversation';$('chatStatus').textContent='Connecting live AI teacher…';
 try{
  liveSession=await createLiveTeacherModel().connect();
  await startLiveMicrophone(liveSession);
  if(!voiceMode){await cleanupLiveAudio();await liveSession.close();liveSession=null;return;}
  liveReceiveTask=receiveLiveAudio(liveSession);
  $('chatStatus').textContent='Live voice connected. Talk naturally; the 3D teacher will speak and lip-sync.';
  await liveSession.send('Start the lesson now. Greet the student warmly as their '+$('subject').selectedOptions[0].text+' teacher. Speak in '+$('voiceLang').selectedOptions[0].text+'. Briefly introduce yourself and ask one simple opening question.',true);
  voiceProcessing=false;
 }catch(err){
  await cleanupLiveAudio();try{await liveSession?.close()}catch{}liveSession=null;liveController=null;
  SpeechRecognitionCtor=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(SpeechRecognitionCtor&&('speechSynthesis'in window)){
   voiceMode=true;voiceProcessing=false;
   $('voiceMessage').textContent='⏹️ Stop voice conversation';
   $('chatStatus').textContent='Live audio is unavailable. Starting spoken conversation mode…';
   const intro='Hello! I am your Melody Magic music teacher. Let us learn '+$('subject').selectedOptions[0].text+'. Please speak naturally; I will listen and reply aloud.';
   read(intro,()=>{if(voiceMode)startListening()});
   return;
  }
  voiceMode=false;voiceProcessing=false;
  $('voiceMessage').textContent='🎙️ Start live voice conversation';
  $('chatStatus').textContent='Live voice could not start: '+(err.message||err)+'. This browser does not support spoken fallback; try Chrome and allow microphone access.';
 }
}
$('voiceMessage').onclick=async()=>{if(voiceMode){
 voiceMode=false;voiceProcessing=false;try{speechRec?.stop()}catch{}
 try{await liveController?.stop()}catch{}
 await cleanupLiveAudio();
 await cleanupLiveAudio();try{await liveSession?.close()}catch{}
 liveController=null;liveSession=null;window.speechSynthesis?.cancel();
 $('voiceMessage').textContent='🎙️ Start live voice conversation';$('chatStatus').textContent='Voice conversation stopped.';return;
 }beginVoiceConversation()};
window.addEventListener('beforeunload',()=>{try{speechRec?.stop()}catch{}});
}