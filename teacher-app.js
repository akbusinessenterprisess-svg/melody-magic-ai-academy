import {auth,onAuthStateChanged,db,doc,getDoc,setDoc,serverTimestamp} from './firebase.js';
let TalkingAvatar=null,AVATARS=null;
let initializeApp,initializeAppCheck,ReCaptchaEnterpriseProvider,getAI,GoogleAIBackend,getGenerativeModel,getLiveGenerativeModel,ResponseModality,startAudioConversation;
let firebaseModulesReady=false;
try{
 const [appModule,checkModule,aiModule]=await Promise.all([
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-app-check.js"),
  import("https://www.gstatic.com/firebasejs/12.10.0/firebase-ai.js")
 ]);
 ({initializeApp}=appModule);
 ({initializeAppCheck,ReCaptchaEnterpriseProvider}=checkModule);
 ({getAI,GoogleAIBackend,getGenerativeModel,getLiveGenerativeModel,ResponseModality,startAudioConversation}=aiModule);
 firebaseModulesReady=true;
}catch(error){
 const message='FIREBASE MODULE LOAD FAILED: '+(error?.message||String(error));
 for(const id of ['chatStatus','status']){const el=document.getElementById(id);if(el)el.textContent=message;}
 console.error(message,error);
}
if(firebaseModulesReady){
const $=id=>document.getElementById(id);
function setupMovableConversation(){
 const stage=$('visual'),videoPanel=stage?.closest('.panel'),layout=document.querySelector('.layout');
 if(!stage||!videoPanel||!layout||$('conversationPanel'))return;
 const group=document.createElement('div');group.id='teacherStageGroup';group.className='teacher-stage-group';
 const placeholder=document.createElement('div');placeholder.className='teacher-video-placeholder';placeholder.setAttribute('aria-hidden','true');
 const conversation=document.createElement('section');conversation.id='conversationPanel';conversation.className='panel conversation-panel';
 conversation.innerHTML='<div class="eyebrow">TEACHER CONVERSATION</div><h2>Talk with your teacher</h2>';
 const chat=$('chat'),controls=$('voiceLang')?.closest('.controls'),form=$('chatForm'),status=$('chatStatus');
 [chat,controls,form,status].forEach(node=>{if(node)conversation.append(node)});
 const drag=document.createElement('div');drag.className='video-drag-handle';drag.textContent='●  FLOATING AI TEACHER';
 stage.insertBefore(drag,stage.firstChild);
 layout.insertBefore(group,videoPanel);group.append(placeholder,conversation);
 videoPanel.classList.add('floating-teacher-player');
 document.body.append(videoPanel);
 const restore=document.createElement('button');restore.type='button';restore.id='restoreTeacher';restore.className='teacher-restore-button teacher-hidden';restore.textContent='👩‍🏫 Show AI teacher';
 restore.addEventListener('click',()=>{videoPanel.classList.remove('teacher-hidden');restore.classList.add('teacher-hidden');});
 document.body.append(restore);
 const hide=$('toggleTeacherVideo');
 hide?.addEventListener('click',()=>{videoPanel.classList.add('teacher-hidden');restore.classList.remove('teacher-hidden');hide.setAttribute('aria-pressed','true');});
 const voice=$('toggleTeacherVoice');
 voice?.addEventListener('click',()=>{teacherVoiceMuted=!teacherVoiceMuted;voice.textContent=teacherVoiceMuted?'🔇 Teacher voice muted':'🔊 Teacher voice on';voice.setAttribute('aria-pressed',String(teacherVoiceMuted));if(teacherVoiceMuted){nativeSpeechRun++;window.speechSynthesis?.cancel();try{avatar3d?.stopSpeaking?.()}catch{}}});
 let dragState=null;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 drag.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;const r=videoPanel.getBoundingClientRect();dragState={x:e.clientX,y:e.clientY,left:r.left,top:r.top};drag.setPointerCapture?.(e.pointerId);e.preventDefault();});
 drag.addEventListener('pointermove',e=>{if(!dragState)return;const r=videoPanel.getBoundingClientRect();const left=clamp(dragState.left+e.clientX-dragState.x,8,window.innerWidth-r.width-8);const top=clamp(dragState.top+e.clientY-dragState.y,8,window.innerHeight-r.height-8);videoPanel.style.left=left+'px';videoPanel.style.top=top+'px';videoPanel.style.right='auto';videoPanel.style.bottom='auto';});
 const endDrag=()=>{dragState=null};drag.addEventListener('pointerup',endDrag);drag.addEventListener('pointercancel',endDrag);
}
setupMovableConversation();
let trialAccess=false;
async function checkStudentTrial(){
 const gate=document.createElement('section');
 gate.id='trialGate';
 gate.className='panel';
 gate.style.cssText='max-width:760px;margin:18px auto;padding:22px;border:1px solid #f5c542;border-radius:14px;background:#15110b;color:#f7f2e8';
 const layout=document.querySelector('.layout'),config=document.querySelector('.config');
 const lock=(heading,message,link=true)=>{
  if(layout)layout.hidden=true;
  if(config)config.hidden=true;
  gate.innerHTML='<h2 style="color:#f5c542;margin-top:0">'+heading+'</h2><p>'+message+'</p>'+(link?'<a class="btn primary" href="./account.html">Sign in / Create account</a>':'');
  if(!gate.isConnected)document.querySelector('main')?.insertBefore(gate,layout||config||null);
 };
 onAuthStateChanged(auth,user=>{
  if(!user&&trialAccess){
   trialAccess=false;
   lock('Sign in required','Please sign in again to use your AI Teacher trial.');
  }
 });
 try{
  const user=await new Promise(resolve=>{const unsub=onAuthStateChanged(auth,u=>{unsub();resolve(u)});});
  if(!user){lock('Sign in to start your free trial','Create a student account or sign in to begin your 3-day AI Teacher trial.');return;}
  const ref=doc(db,'userTrials',user.uid);
  let snap=await getDoc(ref);
  if(!snap.exists()){
   try{await setDoc(ref,{startedAt:serverTimestamp()});}catch(writeError){
    snap=await getDoc(ref);
    if(!snap.exists())throw writeError;
   }
   snap=await getDoc(ref);
  }
  const started=snap.data()?.startedAt?.toMillis?.();
  if(!started)throw new Error('Trial start date is not available.');
  const expires=started+72*60*60*1000;
  const remaining=expires-Date.now();
  if(remaining<=0){lock('Your 3-day trial has expired.','Your 3-day trial has expired. Subscribe to continue.',false);return;}
  trialAccess=true;
  const hours=Math.ceil(remaining/3600000);
  setTimeout(()=>{
   trialAccess=false;
   lock('Your 3-day trial has expired.','Your 3-day trial has expired. Subscribe to continue.',false);
  },remaining);
  const note=document.createElement('p');
  note.className='small';
  note.style.cssText='color:#f5c542;text-align:center;margin:10px 0';
  note.textContent='Free AI Teacher trial active · '+hours+' hour'+(hours===1?'':'s')+' remaining';
  document.querySelector('main')?.insertBefore(note,layout||null);
 }catch(error){
  lock('AI Teacher access unavailable','We could not verify your trial. Please try again. '+(error.message||''),true);
 }
}
checkStudentTrial();
// Show the harmonium swara keyboard immediately on the default singing lesson.
if(document.getElementById('subject')?.value==='singing'){
 const practice=document.getElementById('sargamPractice');
 if(practice)practice.style.display='block';
}
const DEFAULT_FIREBASE_CONFIG={apiKey:"AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic",authDomain:"melody-magic-ai-academy.firebaseapp.com",projectId:"melody-magic-ai-academy",storageBucket:"melody-magic-ai-academy.firebasestorage.app",messagingSenderId:"846406793827",appId:"1:846406793827:web:e0fdbe2108743381439656",measurementId:"G-VMJDT9D9HS"};let gender=(localStorage.getItem('mmacademy-teacher-gender')==='female'?'female':'male'),app=null,appCheck=null,ai=null,chatModel=null,chatSession=null,lastLesson='',speechRec=null,voiceMode=false,voiceProcessing=false,SpeechRecognitionCtor=null,liveSession=null,liveController=null,avatar3d=null,liveAudioContext=null,liveMicStream=null,liveMicSource=null,liveProcessor=null,liveMuteNode=null,liveOutput=null,liveReceiveTask=null,liveNextPlayTime=0;
const APP_CHECK_SITE_KEY='6Ld7ozguAAAAAMkIK3UdjQxmyvGKNib1UYnENIVa';
const stepPlans={
 singing:[["Breath and posture","Relax shoulders and jaw. Take a gentle breath and release it steadily without pushing."],["Find your comfortable Sa","Choose a comfortable starting pitch. Listen to Sa and hum gently for three seconds."],["Aaroh","Practise Sa Re Ga Ma Pa Dha Ni Sa slowly, one swara at a time."],["Avroh","Practise Sa′ Ni Dha Pa Ma Ga Re Sa, keeping every note steady."],["Alankar variations","Repeat simple two-note and three-note patterns, then gradually increase complexity."],["Practice checkpoint","Sing the phrase once slowly. Use the pitch guide to compare individual notes; the app does not judge your full singing performance."]],
 hindustani:[["Meet the seven shuddha swaras","Look at all eight swara cards: Sa Re Ga Ma Pa Dha Ni Sa′. Select each card to hear its calibrated reference tone and see its note name and frequency in Hz. Sing each note back one at a time, then press Sing & check pitch. Aim to come within about 40 cents. This is an approximate practice guide, not a formal exam."],["Aaroh · ascending scale","Listen to Sa Re Ga Ma Pa Dha Ni Sa′. Play the full reference sequence, then sing along slowly. Check each swara individually if a note feels uncertain."],["Avroh · descending scale","Listen to Sa′ Ni Dha Pa Ma Ga Re Sa. Sing down slowly and keep every note steady."],["Aaroh and Avroh","Join both directions without rushing. Use the individual pitch checker to correct notes that are sharp or flat."],["Alankar 1–3","Practise straight, paired and three-note patterns. Listen first, then sing the pattern at the selected slow speed."],["Advanced Alankars","Try four-note turns, skips and wave patterns. Increase speed only when your notes are accurate."],["Practice checkpoint","Repeat your chosen pattern. Review the measured pitch feedback and ask for a harder variation when ready."]],
 carnatic:[["Set your sruti","Find a comfortable tonic and hold Sa steadily."],["Basic swaras","Practise Sa Ri Ga Ma Pa Da Ni Sa slowly."],["Arohanam","Sing the ascending swara sequence clearly."],["Avarohanam","Sing the descending sequence without rushing."],["Janta and simple patterns","Practise paired swaras and short repeating patterns."],["Advanced patterns","Ask for faster patterns or more complex exercises when ready."]],
 guitar:[["Instrument setup","Sit comfortably, tune the strings and relax both hands."],["Open strings","Learn E A D G B E from thickest to thinnest."],["First chord","Form a simple chord and check each string rings clearly."],["Chord changes","Move between two chords slowly and cleanly."],["Rhythm practice","Play a steady down-up strumming pattern."],["Advanced practice","Request barre chords, scales or a harder rhythm."]],
 bass:[["Posture and tuning","Hold the bass comfortably and tune E A D G."],["Open strings","Play each open string evenly."],["Finger technique","Alternate plucking fingers with a relaxed hand."],["Root-note groove","Play root notes in time with a slow beat."],["Advanced groove","Add octaves, muting and syncopation."]],
 keyboard:[["Find the keys","Locate groups of two and three black keys."],["Middle C and fingers","Find middle C and place five fingers naturally."],["Five-note pattern","Play C D E F G and return slowly."],["Basic chords","Build a simple major triad."],["Rhythm and both hands","Keep a steady pulse while coordinating hands."],["Advanced practice","Request scales, inversions or a harder piece."]],
 harmonium:[["Posture and bellows","Sit comfortably and keep bellows movement smooth."],["Find Sa","Locate a comfortable tonic key."],["Basic swaras","Play Sa Re Ga Ma slowly."],["Aaroh and Avroh","Play the ascending and descending scale."],["Alankar patterns","Practise short repeated note patterns."],["Advanced practice","Request faster patterns or a raga-based exercise."]],
 drums:[["Find the pulse","Count four even beats and tap along."],["Hand coordination","Practise alternating right and left hand strokes."],["Basic rock beat","Play kick on 1 and 3, snare on 2 and 4."],["Hi-hat coordination","Add steady eighth-note hi-hat strokes."],["Advanced groove","Request fills, syncopation or faster tempos."]],
 tabla:[["Posture and instrument","Sit comfortably and identify dayan and bayan."],["Basic Na","Practise a gentle, clear Na stroke."],["Basic bols","Learn and repeat a simple bol phrase."],["Taal pulse","Count a simple cycle steadily."],["Advanced practice","Request a more complex taal or bol pattern."]],
 violin:[["Posture and hold","Hold the violin comfortably; relax shoulders and wrist."],["Open strings","Listen to G D A E and identify each string."],["Bow control","Draw a slow, straight bow on an open string."],["Left-hand notes","Place fingers gently and listen for clean intonation."],["Advanced practice","Request scales, shifting or a short melody."]],
 flute:[["Breath and posture","Relax shoulders and practise a gentle steady air stream."],["Embouchure","Form a comfortable lip opening without forcing air."],["First clear note","Make one soft, steady note."],["Simple note changes","Move between two notes smoothly."],["Advanced practice","Request scales, articulation or a longer phrase."]],
 theory:[["Pitch and note names","Learn the note names and how pitch moves."],["Intervals","Compare the distance between two notes."],["Scales","Build a major scale using its interval pattern."],["Chords","Build triads from scale degrees."],["Advanced harmony","Request seventh chords, modes or progressions."]],
 western:[["Major scale","Learn C D E F G A B C."],["Intervals","Hear and identify steps and skips."],["Triads","Build major and minor triads."],["Rhythm","Read and count simple rhythmic values."],["Advanced practice","Request modes, harmony or sight-reading."]],
 composition:[["Musical idea","Create a short three-note motif."],["Repeat and vary","Repeat the motif, then change its ending."],["Build a phrase","Create a question-and-answer phrase."],["Harmony","Choose chords that support the melody."],["Advanced composition","Request modulation, counter-melody or arrangement."]],
 songwriting:[["Song idea","Choose one feeling or story."],["Hook","Write one memorable central line."],["Verse","Add details that develop the story."],["Chorus","Make the main message clear and singable."],["Advanced writing","Request rhyme schemes, imagery or melodic phrasing."]],
 production:[["Create a session","Name and organise vocal and instrument tracks."],["Record cleanly","Set input gain without clipping."],["Balance tracks","Adjust levels and panning."],["Basic processing","Use EQ and compression gently."],["Advanced production","Request automation, effects or mix workflow."]],
 engineering:[["Signal path","Follow microphone, preamp, interface and software."],["Set gain","Record healthy levels without clipping."],["Monitor safely","Use headphones and avoid feedback."],["Edit and balance","Clean edits and set track levels."],["Advanced engineering","Request EQ, compression, routing or acoustics."]]
};
let activeSteps=[],activeStep=0,activeAdvanced=false,awaitingActivity=false;
function getVisibleControlGuide(){
 const items=[...document.querySelectorAll('button,select,input[type="button"],input[type="checkbox"],input[type="radio"]')];
 const visible=items.filter(el=>!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
 const lines=visible.map(el=>{
  const id=el.id?'#'+el.id:'(no id)';
  const label=(el.innerText||el.getAttribute('aria-label')||el.getAttribute('title')||el.value||el.selectedOptions?.[0]?.textContent||el.name||'control').trim().replace(/\s+/g,' ').slice(0,90);
  const type=el.tagName==='SELECT'?'dropdown':el.type==='checkbox'?'checkbox':el.type==='radio'?'radio button':el.tagName.toLowerCase()==='button'?'button':'input';
  const state=el.tagName==='SELECT'?' Current selection: '+(el.selectedOptions?.[0]?.textContent||'none')+'.':el.type==='checkbox'?' Currently '+(el.checked?'on':'off')+'.':'';
  return type+' "'+label+'" ('+id+').'+state;
 });
 return lines.length?lines.join('\n'):'No interactive controls are currently visible.';
}
function updateStepPanel(){
 const panel=$('teachingPath');if(!panel)return;panel.hidden=!activeSteps.length;
 if(!activeSteps.length)return;
 const item=activeSteps[activeStep];$('stepHeading').textContent=item[0];$('stepInstruction').textContent=item[1];
 $('stepProgress').textContent='Step '+(activeStep+1)+' of '+activeSteps.length+(activeAdvanced?' · Advanced':'');
 $('previousStep').disabled=activeStep===0;$('nextStep').textContent=activeStep===activeSteps.length-1?'Review lesson ↻':'Next step →';
}
async function teachCurrentStep(){
 if(!activeSteps.length)return;awaitingActivity=true;updateStepPanel();
 const [topic,instruction]=activeSteps[activeStep];
 const isSargam=['singing','hindustani'].includes($('subject').value);
 $('lessonText').textContent=topic+' — '+instruction;
 if(isSargam){$('sargamText').textContent='TEACHER STEP: '+topic+'. '+instruction+' Select a swara card to hear its reference tone and see its target Hz. Sing it back, then use Sing & check pitch. The meter checks one steady note at a time.';}
 if(!chatSession){
  try{
   const fallback=await localizeSpeechText(topic+'. '+instruction,selectedLanguageName(),$('voiceLang').value);
   $('lessonText').textContent=fallback;addMsg('Teacher',fallback);
   $('chatStatus').textContent='AI chat is unavailable. Speaking the lesson with the device voice.';
   read(fallback,()=>{voiceProcessing=false;if(voiceMode)startListening();});
  }catch(error){$('chatStatus').textContent='AI is not connected and the lesson could not be translated: '+(error.message||error);}
  return;
 }
 try{
  $('chatStatus').textContent='Preparing '+topic+'…';
  const controls=getVisibleControlGuide();const ask='You are teaching the student AND guiding them through this exact website screen. Teach only this current step in '+selectedLanguageName()+'. Subject: '+$('subject').selectedOptions[0].text+'. Step '+(activeStep+1)+' of '+activeSteps.length+': '+topic+'. Teaching material: '+instruction+'. CURRENT VISIBLE WEBSITE CONTROLS (use these exact labels only):\n'+controls+'\nFirst explain the current lesson in one short sentence. Then tell the student exactly which visible control to tap, where it is (for example, in the Sargam keyboard/practice controls/lesson step panel), what to select or switch on, and what they should see/hear next. Give one action at a time and wait. Do not ask them to press a control that is absent, hidden or disabled. Do not teach the next step yet.';
  const result=await chatSession.sendMessage(ask);
  let reply=await localizeSpeechText(result.response.text().trim(),selectedLanguageName(),$('voiceLang').value);
  lastLesson=reply;$('lessonText').textContent=reply;addMsg('Teacher',reply);read(reply,()=>{voiceProcessing=false;if(voiceMode)startListening()});
 }catch(e){
  console.error('Lesson step AI response failed:',e);
  try{
   const fallback=await localizeSpeechText(topic+'. '+instruction,selectedLanguageName(),$('voiceLang').value);
   $('lessonText').textContent=fallback;addMsg('Teacher',fallback);
   $('chatStatus').textContent='Using the built-in lesson voice because the AI lesson response failed.';
   read(fallback,()=>{voiceProcessing=false;if(voiceMode)startListening();});
  }catch(languageError){$('chatStatus').textContent='Lesson step error: '+(languageError.message||languageError);}
 }
}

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
function teacherPrompt(){const selected=$('voiceLang').selectedOptions[0].text;const liveControls=getVisibleControlGuide();return `You are a patient, warm ${gender==='female'?'female':'male'} music teacher. STRICT LANGUAGE LOCK: The selected language is ${selected} (${ $('voiceLang').value }). Every word of your reply must be in ${selected} only. Never reply in Hindi unless Hindi is selected. Never switch languages based on the student's language. Use the selected language for greeting, lesson, questions, praise and corrections. Current subject: ${$('subject').selectedOptions[0].text}. ACTUAL CONTROLS ON THIS PAGE RIGHT NOW:\n${liveControls}\nYou are also the student's website navigation coach. Give precise, step-by-step instructions naming the exact visible button or dropdown label and where it appears. Tell the student what to tap, what to select, what to switch on, and what should happen next. Never invent a control, never refer to a hidden or disabled control, and never assume the student knows the interface. Give only the next action, then wait for the student. Teach one small concept at a time in a natural spoken-teaching style: explain, demonstrate the action, pause for the student to try, then give specific feedback. Keep a warm, clear, encouraging teaching manner that sounds natural in the selected language. Avoid generic praise without evidence. NEVER ask the student what they like to do, what activity they want, or what they want to learn next. The selected course and current syllabus determine the lesson: choose the correct next exercise yourself and teach it in sequence. Do not offer activity menus or make the student design the lesson. Give a short explanation, demonstrate or play the correct reference when the page supports it, name the exact visible control to use, wait for the student to perform that exercise, evaluate only with real available measurements, correct errors, and proceed to the next required exercise only when ready. Ask only brief lesson-related checking questions when they are necessary; do not use preference questions. If a course has no measurement tool, explain that limitation honestly and guide practice without pretending to assess it. Give safe gentle singing guidance. Do not claim to see or hear performance unless input actually provides it. IMPORTANT AUDIO HONESTY: Your spoken teacher voice explains lessons; musical demonstrations use Amol's recorded human singing-note library, arranged into Sargam, Alankar and supported Raag phrases and pitch-shifted to the selected Sa. These are recorded-voice demonstrations, not newly generated singing or a cloned voice. The same male Amol recording is currently used for musical demonstrations regardless of the spoken male/female teacher selection. The page can measure one steady student note at a time; it cannot yet grade a full sung phrase, meend or gamak. Never give automatic praise such as 'wow', 'nice', 'perfect', 'excellent sur' or 'correct' just because the student spoke or speech recognition returned words. Speech recognition does not detect musical pitch. Only comment on pitch when the app provides a measured pitch result. If no measurement is supplied, clearly say: 'I have not measured your sur yet; play the reference tone and use Sing & check pitch.' For Sargam, teach one swara at a time: show Sa Re Ga Ma Pa Dha Ni Sa′, identify the selected swara, state its target note and Hz, play its reference tone, ask the student to sing it back, and explain measured sharp/flat cents feedback. Do not claim perfect pitch or grade an entire phrase from a single-note measurement. Keep replies to 1-3 short spoken sentences.`}
function status(msg){const el=$('status');if(el)el.textContent=msg;}
let sampleNoteContext=null,amolVoiceBufferPromise=null;
const amolVoiceNoteBank=[{offset:0,duration:1.60,hz:138.81},{offset:1.72,duration:1.60,hz:155.86},{offset:3.44,duration:1.60,hz:174.99},{offset:5.16,duration:1.60,hz:185.34},{offset:6.88,duration:1.60,hz:207.50},{offset:8.60,duration:1.60,hz:233.28},{offset:10.32,duration:1.60,hz:262.17},{offset:12.04,duration:1.60,hz:276.93}];
let pitchCheckStream=null,pitchCheckFrame=0,pitchCheckActive=false,pitchCheckPending=false,pitchCheckAnalyser=null,pitchCheckBuffer=null,pitchCheckSource=null,pitchCheckSharedStream=false;
const swaraNames=['Sa','Re','Ga','Ma','Pa','Dha','Ni','Sa′'];
const swaraHindi=['सा','रे','ग','म','प','ध','नि','सा′'];
const alankarPatterns=[
 [0,1,2,3,4,5,6,7,6,5,4,3,2,1,0],
 [0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,6,6,5,5,4,4,3,3,2,2,1,1,0],
 [0,1,2,1,2,3,2,3,4,3,4,5,4,5,6,5,6,7],
 [0,1,2,3,1,2,3,4,2,3,4,5,3,4,5,6,4,5,6,7],
 [0,1,0,1,2,3,2,3,4,5,4,5,6,7,6,7],
 [0,2,1,3,2,4,3,5,4,6,5,7],
 [0,1,2,2,1,0,1,2,3,3,2,1,2,3,4,4,3,2],
 [0,1,2,3,3,2,1,0,1,2,3,4,4,3,2,1],
 [0,2,1,3,2,4,3,5,4,6,5,7,7,5,6,4,5,3,4,2,3,1,2,0],
 [0,1,3,2,4,3,5,4,6,5,7,6,7,5,6,4,5,3,4,2,3,1,2,0]
];
const sargamOffsets=[0,2,4,5,7,9,11,12];
let currentSwaraIndex=0,currentVocalNote={name:'Sa',label:'C♯3',hz:138.59,midi:49,index:0};
function midiHz(midi){return 440*Math.pow(2,(midi-69)/12)}
function noteLabel(midi){const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];return names[(midi%12+12)%12]+(Math.floor(midi/12)-1)}
function currentSwaraNotes(){const base=Number($('saScale').value);return swaraNames.map((name,i)=>{const midi=base+sargamOffsets[i];return {name,label:noteLabel(midi),midi,hz:midiHz(midi),index:i}})}
function renderSwaraGrid(){
 const notes=currentSwaraNotes();$('swaraGrid').innerHTML='';
 notes.forEach((note,i)=>{const b=document.createElement('button');b.type='button';b.className='swara-card'+(i===currentSwaraIndex?' active':'');b.innerHTML='<strong>'+swaraHindi[i]+'</strong><span>'+note.name+'</span><small>'+note.label+' · '+note.hz.toFixed(1)+' Hz</small>';b.addEventListener('click',()=>{if(guidedSargamPendingConsent){$('pitchResult').textContent='Your teacher will begin after you say yes. The full keyboard is ready.';return;}if(guidedSargamActive&&guidedSargamFlow[guidedSargamIndex]?.index!==i){$('pitchResult').textContent='Follow your teacher’s highlighted key first: '+swaraNames[guidedSargamFlow[guidedSargamIndex].index]+'. Complete it before moving ahead.';return;}selectSwara(i,true);});$('swaraGrid').append(b);});
 selectSwara(currentSwaraIndex,false);
}
async function teacherGuideSwara(index=currentSwaraIndex){
 selectSwara(index,false);
 const note=currentVocalNote;
 $('sargamText').textContent='Teacher demonstration: listen to '+note.name+' ('+swaraHindi[index]+'), then sing it steadily. Target '+note.label+' · '+note.hz.toFixed(1)+' Hz.';
 await playSampleNote(note);
 const prompt='You are teaching a beginner Hindustani vocal student. In '+selectedLanguageName()+', teach ONLY the swara '+note.name+' ('+swaraHindi[index]+'). The student target is '+note.label+' at '+note.hz.toFixed(1)+' Hz. Explain how to listen, gently produce the note, hold it steadily for 2–3 seconds, and then sing it back. Ask the student to use the microphone pitch check. Do not claim to hear or assess them yet. Keep it warm and concise, in 2–4 short sentences.';
 await speakTeacherGuidance(prompt,'Practise '+note.name+' now.');
}
async function teacherGuideAlankar(){
 const patternIndex=Number($('alankarSelect').value)||0,indices=alankarPatterns[patternIndex],names=indices.map(i=>swaraNames[i]);
 $('sargamText').textContent='Teacher demonstration: Alankar '+(patternIndex+1)+'. Listen to the pattern, then sing it slowly. '+names.join(' · ');
 await playSargamSequence(indices);
 const prompt='You are teaching Hindustani vocal Alankar '+(patternIndex+1)+' to a beginner. The exact swara sequence is: '+names.join(' ')+'. In '+selectedLanguageName()+', explain the pattern in small steps, tell the student to listen first and sing each note clearly in order, keep equal duration and a relaxed voice, then repeat slowly. Ask the student to practise. Do not claim to hear or grade the phrase. Mention that individual held notes can be checked one at a time.';
 await speakTeacherGuidance(prompt,'Now sing the Alankar slowly.');
}
async function speakTeacherGuidance(prompt,fallback){
 if(!chatSession){$('chatStatus').textContent='AI teacher is not connected. The reference demonstration is still available.';return;}
 try{
  $('chatStatus').textContent='Your teacher is preparing the demonstration…';
  const result=await chatSession.sendMessage(prompt);
  const reply=await localizeSpeechText(result.response.text().trim(),selectedLanguageName(),$('voiceLang').value);
  lastLesson=reply;$('lessonText').textContent=reply;addMsg('Teacher',reply);read(reply);
 }catch(error){$('lessonText').textContent=fallback;$('chatStatus').textContent='Teacher guidance unavailable: '+(error.message||error);}
}
function selectSwara(index,play=false){
 currentSwaraIndex=Math.max(0,Math.min(7,index));currentVocalNote=currentSwaraNotes()[currentSwaraIndex];
 document.querySelectorAll('.swara-card').forEach((b,i)=>b.classList.toggle('active',i===currentSwaraIndex));
 $('targetReadout').textContent='Target: '+swaraHindi[currentSwaraIndex]+' ('+currentVocalNote.name+') · '+currentVocalNote.label+' · '+currentVocalNote.hz.toFixed(2)+' Hz';
 $('pitchResult').textContent='Sing '+currentVocalNote.name+' ('+currentVocalNote.label+') steadily. Target '+currentVocalNote.hz.toFixed(1)+' Hz.';
 if(play)playSampleNote(currentVocalNote);
}
// Recorded human vocal-note playback from Amol's own Sargam recording.
// The eight sustained source swaras are arranged into any note sequence; playback-rate
// adjustment follows the selected Sa. This is recorded singing, not an oscillator tone.
async function loadAmolVoiceBank(ctx){
 if(!amolVoiceBufferPromise){
  amolVoiceBufferPromise=fetch('./assets/amol-vocal-notes.ogg?v=1')
   .then(response=>{if(!response.ok)throw new Error('Your vocal note library is not uploaded yet.');return response.arrayBuffer();})
   .then(data=>ctx.decodeAudioData(data));
 }
 return amolVoiceBufferPromise;
}
let recordedVoiceSources=[];
function scheduleRecordedSwara(ctx,buffer,note,start,duration,destination){
 const index=Math.max(0,Math.min(7,Number.isInteger(note.index)?note.index:currentSwaraIndex));
 const sample=amolVoiceNoteBank[index],rate=Math.max(.55,Math.min(1.8,note.hz/sample.hz));
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffer;source.playbackRate.setValueAtTime(rate,start);
 gain.gain.setValueAtTime(.0001,start);
 gain.gain.linearRampToValueAtTime(.88,start+.055);
 gain.gain.setValueAtTime(.88,start+Math.max(.08,duration-.10));
 gain.gain.linearRampToValueAtTime(.0001,start+duration);
 source.connect(gain);gain.connect(destination);
 recordedVoiceSources.push(source);
 source.onended=()=>{recordedVoiceSources=recordedVoiceSources.filter(item=>item!==source);};
 source.start(start,sample.offset,Math.min(sample.duration,duration*rate));
 return source;
}
async function playSampleNote(note=currentVocalNote){
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Audio playback unsupported');
  if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  const buffer=await loadAmolVoiceBank(ctx);currentVocalNote=note;
  const start=ctx.currentTime+.05,duration=1.45,master=ctx.createGain();
  master.gain.value=.92;master.connect(ctx.destination);
  scheduleRecordedSwara(ctx,buffer,note,start,duration,master);
  $('chatStatus').textContent='Amol’s recorded singing: '+note.name+' · '+note.label+'. Sing it back.';
 }catch(e){$('chatStatus').textContent='Your vocal demonstration could not load: '+e.message;}
}
let sargamPlaybackQueue=Promise.resolve(),sargamSequencePlaying=false,sargamQueueVersion=0,sargamActiveTimer=null,sargamActiveResolve=null;
function stopSargamPlayback(){
 sargamQueueVersion++;
 if(sargamActiveTimer!==null){clearTimeout(sargamActiveTimer);sargamActiveTimer=null;}
 recordedVoiceSources.forEach(source=>{try{source.stop(0);}catch(e){}});
 recordedVoiceSources=[];
 if(sargamActiveResolve){const resolve=sargamActiveResolve;sargamActiveResolve=null;resolve();}
 sargamSequencePlaying=false;
 sargamPlaybackQueue=Promise.resolve();
 $('chatStatus').textContent='Singing demonstration stopped.';
 $('sargamText').textContent='Playback stopped. Choose an Aaroh, Avroh or Alankar when you are ready.';
}
function playSargamSequence(indices){
 const sequence=Array.isArray(indices)?indices.slice():[];
 if(!sequence.length)return Promise.resolve();
 const version=sargamQueueVersion;
 if(sargamSequencePlaying)$('chatStatus').textContent='Current singing sequence will finish first. Next sequence is waiting…';
 const playback=sargamPlaybackQueue.then(()=>playSargamSequenceNow(sequence,version));
 sargamPlaybackQueue=playback.catch(()=>{});
 return playback;
}
async function playSargamSequenceNow(indices,version){
 if(version!==sargamQueueVersion)return;
 sargamSequencePlaying=true;
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Audio not supported');
  if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  const buffer=await loadAmolVoiceBank(ctx);if(version!==sargamQueueVersion)return;
  const notes=currentSwaraNotes(),step=Number($('alankarSpeed').value)||1.2,start=ctx.currentTime+.08;
  const master=ctx.createGain();master.gain.value=.94;master.connect(ctx.destination);
  indices.forEach((idx,i)=>{const note=notes[idx];scheduleRecordedSwara(ctx,buffer,note,start+i*step,step*.88,master);});
  const totalDuration=(indices.length-1)*step+step*.88;
  $('sargamText').textContent='Amol’s recorded singing: '+indices.map(i=>swaraNames[i]).join(' · ')+'. Listen, then sing the same phrase. The sequence follows your selected Sa.';
  $('chatStatus').textContent='Playing your recorded singing voice…';
  await new Promise(resolve=>{sargamActiveResolve=resolve;sargamActiveTimer=setTimeout(()=>{sargamActiveTimer=null;sargamActiveResolve=null;resolve();},Math.ceil(totalDuration*1000)+120);});
 }catch(e){if(version===sargamQueueVersion){$('sargamText').textContent='Your recorded vocal library could not load: '+e.message;$('chatStatus').textContent='Vocal audio error: '+e.message;}}
 finally{if(version===sargamQueueVersion)sargamSequencePlaying=false;}
}
async function playVoiceReferenceThenGuide(indices){await playSargamSequence(indices)}
$('playAaroh').onclick=()=>playSargamSequence([0,1,2,3,4,5,6,7]);
$('playAvroh').onclick=()=>playSargamSequence([7,6,5,4,3,2,1,0]);
$('playAlankar').onclick=()=>playSargamSequence(alankarPatterns[Number($('alankarSelect').value)||0]);
$('stopSargam').onclick=stopSargamPlayback;
$('saScale').onchange=()=>{renderSwaraGrid();$('sargamText').textContent='Sa changed. The note targets and Hz values have been recalculated.'};

const ragaLessons={
 bhupali:{name:'Raag Bhupali',offsets:[0,2,4,7,9,12],source:[0,1,2,4,5,7],aroh:[0,1,2,4,5,7],avroh:[7,5,4,2,1,0],pakad:[0,1,2,4,2,1,0,2,4,5,4,2,1,0],detail:'Audav–Audav; uses Sa Re Ga Pa Dha, omitting Ma and Ni.'},
 yaman:{name:'Raag Yaman',offsets:[0,2,4,6,7,9,11,12],source:[0,1,2,3,4,5,6,7],aroh:[0,1,2,3,4,5,6,7],avroh:[7,6,5,4,3,2,1,0],pakad:[3,4,2,3,1,2,0,1,2,3,4,5,6,7],detail:'Shuddha Re, Ga, Pa, Dha, Ni with Tivra Ma; phrase practice is an introductory guide.'},
 kafi:{name:'Raag Kafi',offsets:[0,2,3,5,7,9,10,12],source:[0,1,2,3,4,5,6,7],aroh:[0,1,2,3,4,5,6,7],avroh:[7,6,5,4,3,2,1,0],pakad:[2,3,4,2,1,0,7,6,5,4,3,2,1,0],detail:'Introductory Kafi scale with komal Ga and komal Ni.'}
};
function getRagaSequenceNotes(ragaKey,phrase){
 const raga=ragaLessons[ragaKey]||ragaLessons.bhupali,base=Number($('saScale').value);
 return raga[phrase].map(degree=>{
  const midi=base+raga.offsets[degree],sourceIndex=raga.source[degree];
  const swaraLabel=['Sa','Re','Ga','Ma','Pa','Dha','Ni','Sa′'][degree];
  return {name:swaraLabel,label:noteLabel(midi),midi,hz:midiHz(midi),index:sourceIndex};
 });
}
async function playRagaSequence(phrase='pakad'){
 stopSargamPlayback();
 const key=$('ragaSelect').value,raga=ragaLessons[key]||ragaLessons.bhupali,notes=getRagaSequenceNotes(key,phrase);
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Audio playback is not supported.');
  if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  const version=sargamQueueVersion,buffer=await loadAmolVoiceBank(ctx);if(version!==sargamQueueVersion)return;
  const step=Number($('alankarSpeed').value)||1.2,start=ctx.currentTime+.08,master=ctx.createGain();master.gain.value=.94;master.connect(ctx.destination);
  notes.forEach((note,i)=>scheduleRecordedSwara(ctx,buffer,note,start+i*step,step*.88,master));
  const duration=(notes.length-1)*step+step*.88;
  const swaras=notes.map(note=>note.name).join(' · ');
  $('sargamText').textContent=raga.name+' · Amol’s recorded singing: '+swaras+'. '+raga.detail+' Listen, then sing the phrase.';
  $('chatStatus').textContent='Playing recorded vocal demonstration · '+raga.name+' · '+phrase+'.';
  await new Promise(resolve=>{sargamActiveResolve=resolve;sargamActiveTimer=setTimeout(()=>{sargamActiveTimer=null;sargamActiveResolve=null;resolve();},Math.ceil(duration*1000)+150);});
 }catch(error){$('chatStatus').textContent='Raag vocal demonstration unavailable: '+(error.message||error);$('sargamText').textContent='Could not play the recorded vocal demonstration. Check that assets/amol-vocal-notes.ogg is available.';}
}
async function teacherGuideRaga(){
 const key=$('ragaSelect').value,raga=ragaLessons[key]||ragaLessons.bhupali;
 const notes=getRagaSequenceNotes(key,'pakad');
 await playRagaSequence('pakad');
 const phrase=notes.map(note=>note.name).join(' ');
 const prompt='Teach the beginner '+raga.name+' in '+selectedLanguageName()+'. Explain its introductory swara structure and pakad phrase. The exact recorded-voice demonstration just played was: '+phrase+'. Important: this is an introductory phrase, not a complete authoritative bandish or a full Raag grammar. Ask the student to listen once, then sing the phrase slowly. Explain that the current pitch checker checks one held note at a time, not the whole phrase. Give one short next practice action.';
 await speakTeacherGuidance(prompt,'Listen to the phrase once, then sing it slowly.');
}

function estimatePitch(buffer,sampleRate){
 let energy=0;for(let i=0;i<buffer.length;i++)energy+=buffer[i]*buffer[i];if(Math.sqrt(energy/buffer.length)<.0035)return null;
 const minLag=Math.floor(sampleRate/1000),maxLag=Math.min(Math.floor(sampleRate/70),buffer.length-2);let bestLag=-1,bestCorr=0;
 for(let lag=minLag;lag<=maxLag;lag++){let corr=0,a=0,b=0;for(let i=0;i<buffer.length-lag;i++){const x=buffer[i],y=buffer[i+lag];corr+=x*y;a+=x*x;b+=y*y;}const c=corr/Math.sqrt((a*b)||1);if(c>bestCorr){bestCorr=c;bestLag=lag;}}
 return bestLag>0&&bestCorr>.58?sampleRate/bestLag:null;
}
let guidedSargamFlow=[],guidedSargamIndex=0,guidedSargamActive=false;
function buildGuidedSargamFlow(){
 const flow=[];
 [0,1,2,3,4,5,6,7].forEach(i=>flow.push({phase:'Individual swara',index:i,sequence:'Swaras'}));
 [0,1,2,3,4,5,6,7].forEach(i=>flow.push({phase:'Aaroh',index:i,sequence:'Aaroh'}));
 [7,6,5,4,3,2,1,0].forEach(i=>flow.push({phase:'Avroh',index:i,sequence:'Avroh'}));
 alankarPatterns.slice(0,4).forEach((pattern,p)=>pattern.forEach(i=>flow.push({phase:'Alankar '+(p+1),index:i,sequence:'Alankar '+(p+1)})));
 return flow;
}
function showGuidedSargamStep(){
 if(!guidedSargamActive||guidedSargamIndex>=guidedSargamFlow.length){guidedSargamActive=false;$('sargamText').textContent='Excellent work. You have completed this guided Sargam lesson. Ask your teacher to begin the next lesson.';$('targetReadout').textContent='Lesson completed';$('playTarget').textContent='▶ Play';$('pitchCheck').disabled=true;return;}
 const step=guidedSargamFlow[guidedSargamIndex];selectSwara(step.index,false);
 const note=currentVocalNote;
 $('targetReadout').textContent=step.phase+' · '+swaraHindi[step.index]+' ('+note.name+') · '+note.label+' · '+note.hz.toFixed(1)+' Hz';
 $('sargamText').textContent='Step '+(guidedSargamIndex+1)+' of '+guidedSargamFlow.length+' · '+step.phase+'. Listen to the note, press Play, then sing it steadily.';
 $('playTarget').textContent='▶ Play '+note.name;
 $('pitchCheck').textContent='🎤 Sing '+note.name;
 $('pitchCheck').disabled=false;
 $('pitchResult').textContent='First listen to '+note.name+'. Then sing the same note for about 2 seconds.';
 $('pitchMeterFill').style.width='0%';
}
let guidedSargamPendingConsent=false;
async function startGuidedSargam(){
 guidedSargamFlow=buildGuidedSargamFlow();guidedSargamIndex=0;guidedSargamActive=false;guidedSargamPendingConsent=true;
 $('swaraGrid').style.display='grid';
 $('playScale').parentElement.style.display='flex';
 $('saScale').parentElement.style.display='flex';
 $('playAaroh').parentElement.style.display='flex';
 $('alankarSelect').parentElement.style.display='flex';
 $('teacherSwara').style.display='inline-flex';
 $('sargamText').style.display='block';
 $('playTarget').style.display='inline-flex';
 $('pitchCheck').style.display='inline-flex';
 $('pitchCheck').disabled=true;
 $('targetReadout').textContent='All Sargam keys are ready · choose your Sa scale';
 $('pitchResult').textContent='Your teacher will guide you one swara at a time.';
 $('sargamText').textContent='Complete harmonium keyboard: सा रे ग म प ध नि सा′. All keys remain visible. Wait for your teacher’s first instruction.';
 await speakGuidedSargam('Greet the student and ask: “Shall we start with Sa Re Ga Ma and learn the complete Sargam step by step?” Wait for the student to say yes before beginning any note practice. Do not teach or list practice steps yet.');
}
async function beginSargamAfterConsent(){
 if(!guidedSargamPendingConsent)return;
 guidedSargamPendingConsent=false;guidedSargamActive=true;awaitingActivity=true;guidedSargamIndex=0;
 showGuidedSargamStep();
 await speakGuidedSargam('The student agreed. Begin with Sa only. Ask them to press the highlighted Sa harmonium key to hear it, then sing Sa steadily for two seconds and press Sing Sa to check. Do not mention Re or any other note yet.');
}
function guidedSargamFallback(){
 const lang=$('voiceLang')?.value||'en-US';
 if(lang==='mr-IN')return "आज आपण फक्त 'सा' हा एक स्वर शिकणार आहोत. स्क्रीनवर हायलाइट केलेले 'सा' बटण दाबून त्याचा सूर ऐका. त्यानंतर 'Sing & check pitch' बटण दाबा आणि तोच सूर दोन सेकंद गा.";
 if(lang==='hi-IN')return "आज हम केवल 'सा' स्वर सीखेंगे। स्क्रीन पर हाइलाइट किया हुआ 'सा' बटन दबाकर उसका स्वर सुनें। फिर 'Sing & check pitch' बटन दबाएँ और उसी स्वर को दो सेकंड तक गाएँ।";
 return 'Listen to the highlighted Sa reference note. Press its visible note button to hear it, then press Sing & check pitch and sing the same note for two seconds.';
}
async function speakGuidedSargam(instruction){
 const fallback=guidedSargamFallback();
 const finish=()=>{voiceProcessing=false;if(voiceMode)startListening();};
 if(!chatSession){$('lessonText').textContent=fallback;addMsg('Teacher',fallback);read(fallback,finish);return;}
 try{
  const controls=getVisibleControlGuide();const result=await chatSession.sendMessage('LANGUAGE REQUIREMENT: Respond entirely in '+selectedLanguageName()+' ('+$('voiceLang').value+'). Write in that language native script. Do not use English sentences; preserve only literal on-screen button labels. You are conducting a strict one-note-at-a-time Hindustani singing lesson and website navigation lesson. '+instruction+' CURRENT VISIBLE CONTROLS:\n'+controls+'\nUse the exact label of the enabled control that performs the next action. Explain where it is on this page and exactly what to tap. Guide only the single note currently shown. Do not list other notes or multiple exercises. Keep it to 1 or 2 short spoken sentences.');
  const raw=String(result.response.text()||'').trim();
  const reply=await localizeSpeechText(raw,selectedLanguageName(),$('voiceLang').value);
  if(!reply)throw new Error('The teacher returned an empty lesson.');
  $('lessonText').textContent=reply;addMsg('Teacher',reply);lastLesson=reply;read(reply,finish);
 }catch(e){
  console.error('Guided lesson language generation failed:',e);
  $('lessonText').textContent=fallback;addMsg('Teacher',fallback);
  $('chatStatus').textContent='Using the built-in '+selectedLanguageName()+' lesson instruction. AI language response error: '+(e?.message||String(e));
  read(fallback,finish);
 }
}
async function guidedPitchResult(cents,hz){
 const step=guidedSargamFlow[guidedSargamIndex];if(!step||!guidedSargamActive)return;
 const note=currentVocalNote,abs=Math.abs(cents),passed=abs<=40;
 const score=Math.max(0,Math.min(100,Math.round(100-abs*.8)));
 $('pitchMeterFill').style.width=score+'%';
 $('pitchMeterFill').style.background=passed?'#36c98f':abs<=90?'#f5c542':'#e06a54';
 const feedback=passed?'Good work. Your note is close to the reference.':cents>0?'Your note is sharp. Relax and bring it slightly lower, then try again.':'Your note is flat. Bring it slightly higher, then try again.';
 $('pitchResult').textContent='Practice estimate '+score+'/100 · '+hz.toFixed(1)+' Hz · '+(cents>0?'+':'')+cents+' cents. '+feedback;
 let teacherMessage;
 if(passed){
  guidedSargamIndex++;
  const next=guidedSargamFlow[guidedSargamIndex];
  showGuidedSargamStep();
  teacherMessage=next?'Good. You matched '+note.name+'. Now practise only '+swaraNames[next.index]+'.':'Good work. You have completed the guided practice.';
  if(next)teacherMessage+=' Ask the student to press Play '+swaraNames[next.index]+' and sing only that note.';
 }else teacherMessage=feedback+' Ask the student to repeat only '+note.name+'. Do not move to the next note yet.';
 if(liveSession){await liveSession.sendTextRealtime('The microphone pitch check for '+note.name+' measured '+hz.toFixed(1)+' Hz, '+(cents>0?'plus ':'')+cents+' cents from the target. Approximate practice score '+score+'/100. '+teacherMessage+' Respond warmly and briefly in the selected language.');return;}
 await speakGuidedSargam(teacherMessage);
}

function startPitchCheck(){
 if(pitchCheckActive||pitchCheckPending){stopPitchCheck();return}
 const C=window.AudioContext||window.webkitAudioContext;
 if(!navigator.mediaDevices?.getUserMedia||!C){
  $('pitchResult').textContent='Microphone access is unavailable. Open the Academy in Chrome using its secure https:// address.';
  $('chatStatus').textContent='Microphone needs Chrome, HTTPS and permission.';
  return;
 }
 pitchCheckPending=true;
 const button=$('pitchCheck');
 if(button){button.disabled=true;button.textContent='Requesting microphone…';}
 $('pitchResult').textContent='Allow microphone access if asked. Sing the selected note steadily for 2–3 seconds.';
 $('chatStatus').textContent='Connecting to your microphone…';
 const shared=!!(voiceMode&&liveMicStream&&liveAudioContext);
 const openMic=shared?Promise.resolve(liveMicStream):navigator.mediaDevices.getUserMedia({
  audio:{echoCancellation:{ideal:false},noiseSuppression:{ideal:false},autoGainControl:{ideal:false},channelCount:{ideal:1}},
  video:false
 });
 openMic.then(async stream=>{
  if(!pitchCheckPending){if(!shared)stream.getTracks().forEach(t=>t.stop());return;}
  pitchCheckPending=false;pitchCheckSharedStream=shared;pitchCheckStream=stream;
  if(!sampleNoteContext)sampleNoteContext=new C();
  const ctx=sampleNoteContext;
  if(ctx.state!=='running')await ctx.resume();
  pitchCheckSource=ctx.createMediaStreamSource(stream);
  pitchCheckAnalyser=ctx.createAnalyser();pitchCheckAnalyser.fftSize=4096;pitchCheckAnalyser.smoothingTimeConstant=0;
  pitchCheckSource.connect(pitchCheckAnalyser);pitchCheckBuffer=new Float32Array(pitchCheckAnalyser.fftSize);pitchCheckActive=true;
  if(button){button.disabled=false;button.textContent='Listening… sing now';}
  const settings=stream.getAudioTracks()[0]?.getSettings?.()||{};
  $('chatStatus').textContent='Microphone connected'+(settings.sampleRate?' · '+settings.sampleRate+' Hz':'')+'. Sing now.';
  $('pitchResult').textContent='Listening. Hold '+currentVocalNote.name+' steadily for 2–3 seconds.';
  const samples=[];const started=performance.now();let last=0;
  const tick=()=>{
   if(!pitchCheckActive||!pitchCheckAnalyser)return;
   const now=performance.now();
   if(now-last>=120){
    last=now;pitchCheckAnalyser.getFloatTimeDomainData(pitchCheckBuffer);
    const hz=estimatePitch(pitchCheckBuffer,ctx.sampleRate);
    if(hz&&hz>=65&&hz<=1100)samples.push(hz);
   }
   if(now-started<2800){pitchCheckFrame=requestAnimationFrame(tick);return;}
   const valid=samples;stopPitchCheck();
   if(valid.length<5){
    $('pitchResult').textContent='I could not detect a steady sung note. Check microphone permission and try a clear “aa” sound for 3 seconds.';
    $('chatStatus').textContent='No clear pitch detected. Try again with the microphone closer to your mouth.';
    $('pitchMeterFill').style.width='0%';return;
   }
   valid.sort((a,b)=>a-b);const hz=valid[Math.floor(valid.length/2)];
   const deviations=valid.map(v=>Math.abs(1200*Math.log2(v/hz))).sort((a,b)=>a-b);
   const stability=deviations[Math.floor(deviations.length/2)];
   if(stability>65){
    $('pitchResult').textContent='I heard your voice, but the note changed too much to score fairly. Hold one comfortable note steadily and try again.';
    $('chatStatus').textContent='Note was not steady enough for a reliable estimate.';$('pitchMeterFill').style.width='0%';return;
   }
   const cents=Math.round(1200*Math.log2(hz/currentVocalNote.hz));
   $('chatStatus').textContent='Pitch measured from your microphone · approximate practice feedback.';
   if(guidedSargamActive)guidedPitchResult(cents,hz);
   else{
    const abs=Math.abs(cents),score=Math.max(0,Math.min(100,Math.round(100-abs*.8))),passed=abs<=40;
    $('pitchMeterFill').style.width=score+'%';$('pitchMeterFill').style.background=passed?'#36c98f':abs<=90?'#f5c542':'#e06a54';
    const feedback=passed?'Good — your note is close.':cents>0?'Your note is sharp; bring it slightly lower.':'Your note is flat; bring it slightly higher.';
    $('pitchResult').textContent='Practice estimate '+score+'/100 · '+hz.toFixed(1)+' Hz · '+(cents>0?'+':'')+cents+' cents. '+feedback;
    if(liveSession)liveSession.sendTextRealtime('The student sang '+currentVocalNote.name+'. Pitch estimate '+score+'/100, '+(cents>0?'plus ':'')+cents+' cents from target. '+feedback+' Give one short spoken correction in the selected language.').catch(e=>$('chatStatus').textContent='Teacher response error: '+e.message);
   }
  };tick();
 }).catch(error=>{
  pitchCheckPending=false;
  const reason=error?.name||error?.message||'Unknown microphone error';
  const help=error?.name==='NotAllowedError'?'Allow microphone permission for this site in Chrome site settings.':
   error?.name==='NotFoundError'?'No microphone was found. Connect a headset or use the phone microphone.':
   error?.name==='NotReadableError'?'The microphone is busy in another app. Close other apps using it and retry.':
   error?.name==='OverconstrainedError'?'The microphone could not use the requested audio settings.':'Check Chrome microphone permission and try again.';
  $('pitchResult').textContent='Microphone error ('+reason+'). '+help;$('chatStatus').textContent='Microphone could not start: '+reason;stopPitchCheck();
 });
}
function stopPitchCheck(){
 pitchCheckPending=false;pitchCheckActive=false;
 if(pitchCheckFrame)cancelAnimationFrame(pitchCheckFrame);pitchCheckFrame=0;
 try{pitchCheckSource?.disconnect()}catch{}
 if(!pitchCheckSharedStream){try{pitchCheckStream?.getTracks().forEach(t=>t.stop())}catch{}}
 pitchCheckSharedStream=false;pitchCheckStream=null;pitchCheckSource=null;pitchCheckAnalyser=null;pitchCheckBuffer=null;
 const b=$('pitchCheck');if(b){b.disabled=false;b.textContent=guidedSargamActive?'🎤 Sing '+currentVocalNote.name:'🎤 Sing & check pitch';}
}

function waitForVoices(synth,timeout=1200){return new Promise(resolve=>{const existing=synth.getVoices();if(existing.length)return resolve(existing);let done=false;const finish=()=>{if(done)return;done=true;synth.removeEventListener?.('voiceschanged',changed);resolve(synth.getVoices()||[])};const changed=()=>finish();synth.addEventListener?.('voiceschanged',changed);setTimeout(finish,timeout);});}
let ttsAudioContext=null,ttsMediaDestination=null,ttsStreamAttached=false,ttsCurrentSource=null,ttsCooldownUntil=0;
async function prepareTtsPlayback(){
 try{
  if(!ttsAudioContext)ttsAudioContext=new (window.AudioContext||window.webkitAudioContext)();
  if(ttsAudioContext.state==='suspended')await ttsAudioContext.resume();
  if(!ttsMediaDestination)ttsMediaDestination=ttsAudioContext.createMediaStreamDestination();
 }catch(e){console.warn('Audio output preparation failed',e)}
}
document.addEventListener('pointerdown',()=>{prepareTtsPlayback()},{once:true});
function selectedLanguageName(){
 const names={'en-US':'English','hi-IN':'Hindi (हिन्दी)','mr-IN':'Marathi (मराठी)','bn-IN':'Bengali (বাংলা)','ta-IN':'Tamil (தமிழ்)','te-IN':'Telugu (తెలుగు)','ur-PK':'Urdu (اردو)','gu-IN':'Gujarati (ગુજરાતી)','pa-IN':'Punjabi (ਪੰਜਾਬੀ)','es-ES':'Spanish','fr-FR':'French','de-DE':'German','pt-BR':'Portuguese','it-IT':'Italian','ar-SA':'Arabic','zh-CN':'Chinese','ja-JP':'Japanese','ko-KR':'Korean','ru-RU':'Russian','id-ID':'Indonesian','tr-TR':'Turkish','nl-NL':'Dutch','th-TH':'Thai','vi-VN':'Vietnamese','sw-KE':'Swahili'};
 return names[$('voiceLang').value]||'English';
}
async function localizeSpeechText(text,languageName,languageCode){
 const source=String(text||'').trim();
 if(!source||languageCode==='en-US')return source;
 if(!ai)throw new Error('AI language service is not initialized.');
 const translator=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',generationConfig:{temperature:0.05,maxOutputTokens:220}});
 const prompt='Translate the following music-teacher message into '+languageName+' ('+languageCode+'). The result MUST be entirely in the selected language and its normal native writing system. Do not leave English sentences untranslated. Keep proper names, musical note names such as Sa/Re/Ga/Ma, note labels, numbers, Hz values, and exact on-screen button/control labels in English only when they are literal interface labels the student must find. Do not add explanations, greetings, or new instructions. Return only the translated message.\n\nMESSAGE:\n'+source;
 const result=await translator.generateContent(prompt);
 let translated=String(result.response.text()||'').trim();
 if(!translated)throw new Error('The selected-language translation returned no text.');
 const scriptPattern=languageCode==='mr-IN'||languageCode==='hi-IN'?/[\\u0900-\\u097F]/:null;
 if(scriptPattern&&!scriptPattern.test(translated)){
  const strict=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',generationConfig:{temperature:0,maxOutputTokens:260}});
  const retry=await strict.generateContent('You are a native '+languageName+' music teacher. Rewrite this complete message in fluent natural '+languageName+' using ONLY its native script. Do not write English sentences. Keep only exact interface button labels such as Sing & check pitch in English. Return only the rewritten message:\\n'+translated);
  translated=String(retry.response.text()||'').trim();
 }
 if(scriptPattern&&!scriptPattern.test(translated))throw new Error('The AI did not return the selected language. Please retry the lesson.');
 return translated;
}

let nativeSpeechRun=0,lastSpokenText='',teacherVoiceMuted=false;
const teacherAudioCache=new Map();
async function makeTeacherAudio(spoken,lang,voice){
 const cacheKey=lang+'|'+voice+'|'+spoken;
 if(teacherAudioCache.has(cacheKey))return teacherAudioCache.get(cacheKey);
 if(!ai)throw new Error('AI speech is not initialized.');
 const tts=getGenerativeModel(ai,{
  model:'gemini-3.8-flash-lite-tts',
  generationConfig:{
   responseModalities:[ResponseModality.AUDIO],
   speechConfig:{
    voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}},
    languageCode:lang
   }
  }
 });
 const result=await tts.generateContent({
  contents:[{
   role:'user',
   parts:[{text:spoken}]
  }]
 });
 const parts=result.response.inlineDataParts();
 const part=parts?.find(p=>String(p.mimeType||'').startsWith('audio/'))||parts?.[0];
 const base64=part?.inlineData?.data||part?.data;
 if(!base64)throw new Error('The speech service returned no audio.');
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 const mime=String(part.mimeType||'audio/wav');
 let blob;
 if(/audio\/(?:l16|pcm)/i.test(mime)){
  const rate=Number(mime.match(/rate=(\d+)/i)?.[1]||24000),channels=1;
  const wav=new ArrayBuffer(44+bytes.length),view=new DataView(wav);
  const put=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
  put(0,'RIFF');view.setUint32(4,36+bytes.length,true);put(8,'WAVE');put(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);put(36,'data');view.setUint32(40,bytes.length,true);new Uint8Array(wav,44).set(bytes);blob=new Blob([wav],{type:'audio/wav'});
 }else blob=new Blob([bytes],{type:mime});
 teacherAudioCache.set(cacheKey,blob);
 if(teacherAudioCache.size>30)teacherAudioCache.delete(teacherAudioCache.keys().next().value);
 return blob;
}
function speakWithDeviceVoice(spoken,lang,run,onDone){
 const synth=window.speechSynthesis;
 if(!synth||!window.SpeechSynthesisUtterance){
  $('chatStatus').textContent='Speech is unavailable in this browser.';
  onDone?.();return;
 }
 synth.cancel();
 const start=()=>{
  if(run!==nativeSpeechRun)return;
  try{
   const utterance=new SpeechSynthesisUtterance(spoken);
   const voices=synth.getVoices()||[];
   const matching=voices.filter(v=>(v.lang||'').toLowerCase().startsWith(lang.split('-')[0].toLowerCase()));
   const femaleVoiceName=/\b(female|woman|zira|samantha|susan|karen|heera|veena|kalpana|hazel|aria|jenny|sara|eva)\b/i;
   const maleVoiceName=/\b(male|man|david|mark|daniel|guy|james|richard|george|aaron|hemant|madhur|ravi|prabhat)\b/i;
   const pool=matching.length?matching:voices;
   const preferred=gender==='male'
    ?pool.find(v=>maleVoiceName.test(v.name)&&!femaleVoiceName.test(v.name))
    :pool.find(v=>femaleVoiceName.test(v.name));
   // Do not silence the teacher just because a device voice is not labelled
   // male/female. Prefer the requested gender, then the selected language,
   // then the browser default so the student still hears the lesson.
   const selected=preferred||matching[0]||voices.find(v=>v.default)||voices[0]||null;
   if(!selected){$('chatStatus').textContent='No speech voice is installed in this browser. Install a Windows/Android text-to-speech voice and reload.';onDone?.();return;}
   utterance.voice=selected;utterance.lang=lang;utterance.rate=.9;utterance.pitch=1;utterance.volume=1;
   $('chatStatus').textContent='Starting teacher voice · '+selected.name+' ('+selected.lang+')…';
   utterance.onstart=()=>{$('chatStatus').textContent='Teacher speaking · device voice (3D lip-sync unavailable)';};
   utterance.onend=()=>{if(run!==nativeSpeechRun)return;$('chatStatus').textContent='Teacher finished speaking.';onDone?.();};
   utterance.onerror=e=>{if(run!==nativeSpeechRun)return;$('chatStatus').textContent='Device voice error: '+(e.error||'unknown');onDone?.();};
   synth.resume();synth.speak(utterance);
   setTimeout(()=>{if(run===nativeSpeechRun&&synth.paused)synth.resume();},250);
  }catch(e){$('chatStatus').textContent='Device voice failed: '+(e.message||e);onDone?.();}
 };
 if(!synth.getVoices().length){
  let done=false;const ready=()=>{if(done)return;done=true;synth.removeEventListener?.('voiceschanged',ready);start();};
  synth.addEventListener?.('voiceschanged',ready);setTimeout(ready,1000);
 }else start();
}
async function playTeacherAudioBlob(blob,run,onDone){
 try{
  await prepareTtsPlayback();
  if(!ttsAudioContext)throw new Error('Audio output could not initialize.');
  if(ttsAudioContext.state==='suspended')await ttsAudioContext.resume();
  const buffer=await ttsAudioContext.decodeAudioData(await blob.arrayBuffer());
  if(run!==nativeSpeechRun)return;
  const source=ttsAudioContext.createBufferSource();source.buffer=buffer;source.connect(ttsAudioContext.destination);
  source.onended=()=>{if(run!==nativeSpeechRun)return;ttsCurrentSource=null;$('chatStatus').textContent='Teacher finished speaking.';onDone?.();};
  ttsCurrentSource=source;source.start();
  $('chatStatus').textContent='AI teacher speaking…';
 }catch(error){
  if(run!==nativeSpeechRun)return;
  console.error('AI teacher audio playback failed; using browser speech fallback:',error);
  $('chatStatus').textContent='AI audio playback unavailable. Switching to the device teacher voice…';
  speakWithDeviceVoice(lastSpokenText||'Let us continue the lesson.', $('voiceLang')?.value||'en-US', run, onDone);
 }
}
async function read(text,onDone){
 let spoken=String(text||'').trim();if(!spoken||teacherVoiceMuted){onDone?.();return;}
 const run=++nativeSpeechRun,lang=$('voiceLang')?.value||'en-US';
 window.speechSynthesis?.cancel();
 try{avatar3d?.stopSpeaking?.();}catch{}
 $('chatStatus').textContent='Preparing '+selectedLanguageName()+' teacher voice…';
 try{
  // Final language gate: every spoken response is translated here as well,
  // so no lesson path can accidentally send English text to the voice engine.
  if(lang!=='en-US'){
   spoken=await localizeSpeechText(spoken,selectedLanguageName(),lang);
   if((lang==='mr-IN'||lang==='hi-IN')&&!/[\u0900-\u097F]/.test(spoken)){
    const retry=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',generationConfig:{temperature:0,maxOutputTokens:220}});
    const result=await retry.generateContent('Write this teacher instruction entirely in native '+selectedLanguageName()+' script. Do not use English sentences. Preserve only literal interface button labels. Return only the translated text:\n'+spoken);
    spoken=String(result.response.text()||'').trim();
    if(!/[\u0900-\u097F]/.test(spoken))throw new Error('The selected-language teacher text was not returned in Marathi/Hindi script. Please try again.');
   }
  }
  if(run!==nativeSpeechRun)return;
  lastSpokenText=spoken;
  const voice=gender==='female'?'Aoede':'Charon';
  const audio=await makeTeacherAudio(spoken,lang,voice);
  if(run!==nativeSpeechRun)return;
  // Always play the generated audio directly through the page audio output.
  // The 3D avatar can resolve its speak() promise without audible playback on
  // some browsers, which previously caused the teacher to appear silently done.
  try{avatar3d?.stopSpeaking?.()}catch{}
  await playTeacherAudioBlob(audio,run,onDone);
 }catch(error){
  if(run!==nativeSpeechRun)return;
  console.error('Selected-language AI speech failed; using browser speech fallback:',error);
  $('chatStatus').textContent='AI voice service unavailable. Switching to the device voice for this lesson…';
  speakWithDeviceVoice(spoken,lang,run,onDone);
 }
}

function addMsg(who,text,cls=''){const div=document.createElement('div');div.className='msg '+cls;div.textContent=who+': '+text;$('chat').append(div);$('chat').scrollTop=$('chat').scrollHeight}
function getConfig(){try{return JSON.parse(localStorage.getItem('mmacademy-firebase-config')||'{}')}catch{return {}}}
function saveConfig(){const conf={apiKey:$('apiKey').value.trim(),authDomain:$('authDomain').value.trim(),projectId:$('projectId').value.trim(),appId:$('appId').value.trim(),storageBucket:$('storageBucket').value.trim(),messagingSenderId:$('messagingSenderId').value.trim()};if(!conf.apiKey||!conf.projectId||!conf.appId){status('Please enter apiKey, projectId and appId.');return false;}localStorage.setItem('mmacademy-firebase-config',JSON.stringify(conf));if(setupAI(conf)){status('Firebase config saved. AI teacher initialized.');return true;}return false}
function setupAI(conf){try{if(!app)app=initializeApp(conf);if(!appCheck){try{appCheck=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});}catch(checkError){console.error('App Check initialization failed:',checkError);throw new Error('App Check could not initialize: '+(checkError.message||checkError));}}ai=getAI(app,{backend:new GoogleAIBackend()});refreshChatSession();return true;}catch(e){ai=null;chatModel=null;chatSession=null;window.__mmAiInitError=e;status('AI connection setup failed: '+(e.message||e));return false;}}
function refreshChatSession(){if(!ai)return;chatModel=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',systemInstruction:teacherPrompt()+' STRICT LANGUAGE LOCK: reply only in '+$('voiceLang').selectedOptions[0].text+'. Never reply in Hindi unless Hindi is selected; never switch based on student language. Keep every answer concise: usually 1–3 short spoken sentences, then one simple follow-up question. Never answer in English when another language is selected.',generationConfig:{maxOutputTokens:120,temperature:0.35}});chatSession=chatModel.startChat();}
if($('subject')?.value==='singing'){renderSwaraGrid();}
const saved=getConfig();const conf=saved.apiKey?saved:DEFAULT_FIREBASE_CONFIG;for(const k of Object.keys(conf))if($(k))$(k).value=conf[k]||'';
const localTeacherLanguage=localStorage.getItem('mmacademy-teacher-language');
const localTeacherSubject=localStorage.getItem('mmacademy-teacher-subject');
if(localTeacherLanguage&&[...$('voiceLang').options].some(o=>o.value===localTeacherLanguage))$('voiceLang').value=localTeacherLanguage;
if(localTeacherSubject&&[...$('subject').options].some(o=>o.value===localTeacherSubject))$('subject').value=localTeacherSubject;
const prefUser=await new Promise(resolve=>{const unsub=onAuthStateChanged(auth,user=>{unsub();resolve(user)});});
if(prefUser){try{
 const prefSnap=await getDoc(doc(db,'studentProgress',prefUser.uid));const prefs=prefSnap.data()||{};
 if(prefs.teacherGender==='male'||prefs.teacherGender==='female')gender=prefs.teacherGender;
 if(prefs.teacherLanguage&&[...$('voiceLang').options].some(o=>o.value===prefs.teacherLanguage))$('voiceLang').value=prefs.teacherLanguage;
 if(prefs.teacherSubject&&[...$('subject').options].some(o=>o.value===prefs.teacherSubject))$('subject').value=prefs.teacherSubject;
 await setDoc(doc(db,'studentProgress',prefUser.uid),{teacherGender:gender,teacherLanguage:$('voiceLang').value,teacherSubject:$('subject').value},{merge:true});
 }catch(error){console.warn('Could not sync teacher preferences; using this device preference.',error);}}
localStorage.setItem('mmacademy-teacher-gender',gender);applyGenderButtons();
const aiReady=setupAI(conf);load3DTeacher();if(aiReady){status('Firebase AI connection initialized. Choose a lesson or start voice conversation.');$('chatStatus').textContent='AI connected. Choose a subject and start voice conversation.';}else{$('chatStatus').textContent='AI setup failed: '+(window.__mmAiInitError?.message||'Check Firebase App Check settings and web app configuration.');}
$('saveConfig').onclick=saveConfig;$('clearConfig').onclick=()=>{localStorage.removeItem('mmacademy-firebase-config');location.reload()};

$('subject').addEventListener('change',async()=>{const subject=$('subject').value;localStorage.setItem('mmacademy-teacher-subject',subject);refreshChatSession();activeSteps=[];updateStepPanel();$('sargamPractice').style.display=['singing','hindustani'].includes(subject)?'block':'none';$('amolVoiceReference').style.display='none';if($('vocalScale'))$('vocalScale').style.display='none';if(['singing','hindustani'].includes(subject))renderSwaraGrid();$('lessonText').textContent='Subject changed. Press Start guided lesson to begin the first step.';const user=auth.currentUser;if(user){try{await setDoc(doc(db,'studentProgress',user.uid),{teacherSubject:subject},{merge:true});$('chatStatus').textContent='Course selection synced to your account.';}catch(error){$('chatStatus').textContent='Course selected, but account sync failed: '+(error.message||error);}}else $('chatStatus').textContent='Course selected on this device. Sign in to sync it to your other device.';});
function applyGenderButtons(){ $('male')?.classList.toggle('active',gender==='male'); $('female')?.classList.toggle('active',gender==='female'); }
async function setGender(g){
 if(g!=='male'&&g!=='female')return;
 gender=g;localStorage.setItem('mmacademy-teacher-gender',gender);applyGenderButtons();
 nativeSpeechRun++;window.speechSynthesis?.cancel();try{avatar3d?.stopSpeaking?.()}catch{}
 load3DTeacher();refreshChatSession();
 const user=auth.currentUser;
 if(user){try{await setDoc(doc(db,'studentProgress',user.uid),{teacherGender:gender},{merge:true});$('chatStatus').textContent=(gender==='male'?'Male':'Female')+' AI teacher selected and saved to your account.';}
 catch(error){$('chatStatus').textContent='Teacher selected on this device. Account sync failed: '+(error.message||error);}}
 else $('chatStatus').textContent=(gender==='male'?'Male':'Female')+' teacher selected on this device.';
}
// Hide/show is handled by the floating teacher controls created in setupMovableConversation().
$('male').onclick=()=>setGender('male');$('female').onclick=()=>setGender('female');
$('begin').onclick=async()=>{const subject=$('subject').value;activeSteps=(stepPlans[subject]||[["Introduction",lessons[subject]||"Let's begin with the basics."],["Guided practice","Practise the skill slowly."],["Build confidence","Repeat and improve accuracy."],["Advanced practice","Ask for a more challenging exercise."]]).slice();activeStep=0;activeAdvanced=false;const practice=$('sargamPractice'),reference=$('amolVoiceReference'),scale=$('vocalScale');if(practice)practice.style.display=(subject==='singing'||subject==='hindustani')?'block':'none';if(reference)reference.style.display='none';if(scale)scale.style.display='none';if(subject==='singing'||subject==='hindustani'){renderSwaraGrid();await startGuidedSargam();return;}await teachCurrentStep();};
$('repeatStep').onclick=()=>teachCurrentStep();
$('previousStep').onclick=()=>{if(activeStep>0){activeStep--;teachCurrentStep();}};
$('nextStep').onclick=()=>{if(activeStep<activeSteps.length-1){activeStep++;teachCurrentStep();}else{activeStep=0;teachCurrentStep();}};
$('advancedStep').onclick=()=>{activeAdvanced=true;const subject=$('subject').value;const advanced={singing:["Advanced vocal agility","Practise a three-octave or faster pattern only within your comfortable range; stop if there is strain."],hindustani:["Advanced Alankar variation","Try a more complex skip-and-return pattern, slowly first, then increase speed only when accurate."],carnatic:["Advanced swara patterns","Try a longer janta or melakarta-based pattern at a slow tempo."],guitar:["Advanced guitar technique","Choose barre chords, alternate picking or a scale sequence."],keyboard:["Advanced keyboard practice","Try inversions, arpeggios or a two-hand scale."],drums:["Advanced rhythm","Try syncopation, ghost notes or a short fill."],theory:["Advanced music theory","Explore modes, seventh chords and harmonic function."]};const entry=advanced[subject]||["Advanced challenge","Give the student a challenging exercise in this subject, explain it in small steps, and check understanding."];activeSteps.push(entry);activeStep=activeSteps.length-1;teachCurrentStep();};

$('playRagaAaroh').onclick=()=>playRagaSequence('aroh');$('playRagaAvroh').onclick=()=>playRagaSequence('avroh');$('playRagaPhrase').onclick=()=>playRagaSequence('pakad');$('teacherRaga').onclick=teacherGuideRaga;$('ragaSelect').onchange=()=>{const r=ragaLessons[$('ragaSelect').value];$('ragaInfo').textContent=r.name+' · '+r.detail;};
$('pitchCheck').onclick=startPitchCheck;$('playTarget').onclick=()=>playSampleNote(currentVocalNote);$('teacherSwara').onclick=()=>teacherGuideSwara(currentSwaraIndex);$('teacherAlankar').onclick=teacherGuideAlankar;$('playScale').onclick=()=>playSargamSequence([0,1,2,3,4,5,6,7]);$('stopScale').onclick=()=>{if(sampleNoteContext)sampleNoteContext.suspend();$('sargamText').textContent='Reference playback stopped.';};renderSwaraGrid();
window.addEventListener('beforeunload',stopPitchCheck);
async function sendQuestion(question,autoVoice=false){
 if(guidedSargamPendingConsent){
  if(/^(yes|yeah|yep|ok|okay|haan|ha|हो|हाँ|होय|जी|start|sure)[.!\s]*$/i.test(question.trim())||/\b(yes|haan|हाँ|होय|start sargam|start the lesson)\b/i.test(question)){
   addMsg('You',question,'user');await beginSargamAfterConsent();return;
  }
  if(/\b(no|not now|later|नहीं|नको)\b/i.test(question)){
   guidedSargamPendingConsent=false;addMsg('You',question,'user');const reply='No problem. The complete Sargam keyboard will stay here. Tell me whenever you are ready to begin.';addMsg('Teacher',reply);read(reply);return;
  }
 }
 question=question.trim();if(!question)return;
 // During an assigned exercise, background singing/noise must not trigger another AI lesson reply.
 if(autoVoice&&guidedSargamActive){
  if(/\b(repeat|again|help|how|why|explain)\b/i.test(question)){
   voiceProcessing=false;await speakGuidedSargam('The student requested help. Briefly clarify only the current highlighted swara and the current practice action. Do not advance or introduce another note.');return;
  }
  voiceProcessing=false;$('chatStatus').textContent='Practice in progress · I am waiting for your pitch check.';return;
 }
 if(autoVoice&&activeSteps.length&&awaitingActivity){
  if(/\b(finished|i am done|done|completed|complete|ready for next|next exercise)\b/i.test(question)){
   awaitingActivity=false;addMsg('You',question,'user');
   if(activeStep<activeSteps.length-1){activeStep++;await teachCurrentStep();}
   else{const msg='You have completed the planned steps for this lesson. I will wait for your next course session.';addMsg('Teacher',msg);read(msg);}
   voiceProcessing=false;return;
  }
  if(/\b(repeat|again|help|how|why|explain|question)\b/i.test(question)){
   addMsg('You',question,'user');voiceProcessing=false;await teachCurrentStep();return;
  }
  voiceProcessing=false;$('chatStatus').textContent='Practice in progress · I am waiting for you to finish this activity.';return;
 }
 addMsg('You',question,'user');
 if(activeSteps.length&&/\b(advanced|harder|more difficult|challenge|next level|higher level)\b/i.test(question)){
  activeAdvanced=true;const subject=$('subject').value;const advanced={singing:["Advanced vocal agility","Try a more challenging swara pattern within your comfortable range. Keep the sound relaxed and stop if you feel strain."],hindustani:["Advanced Alankar variation","Try a complex skip-and-return Alankar slowly, then increase speed only when accurate."],carnatic:["Advanced swara exercise","Try a longer janta or swara pattern at a slow, steady tempo."],guitar:["Advanced guitar challenge","Try barre chords, alternate picking or a scale sequence."],keyboard:["Advanced keyboard challenge","Try inversions, arpeggios or a two-hand scale."],drums:["Advanced rhythm challenge","Try syncopation, ghost notes or a short fill."],theory:["Advanced theory challenge","Explore modes, seventh chords and harmonic function."]};const entry=advanced[subject]||["Advanced challenge","Give the student a harder exercise in this subject, break it into small steps, and check understanding."];activeSteps.push(entry);activeStep=activeSteps.length-1;await teachCurrentStep();return;
 }
 if(activeSteps.length&&/\b(next step|continue lesson|move on|next exercise)\b/i.test(question)&&activeStep<activeSteps.length-1){activeStep++;await teachCurrentStep();return;}
 if(!chatSession){$('chatStatus').textContent='Save Firebase web config first.';voiceProcessing=false;return;}
 try{
  $('chatStatus').textContent='Teacher is thinking…';
  const lang=selectedLanguageName();
  const context=activeSteps.length?' Current lesson step: '+activeSteps[activeStep][0]+'. The student is currently performing this assigned activity. Do not repeat its instruction or give another activity unless the student explicitly asks for help/repetition or says the activity is finished. Answer only their actual question.':' No guided lesson is active.';const r=await chatSession.sendMessage('Reply to the student in '+lang+' only. Write naturally in its native script. Do not use English sentences. Keep it to 1–3 short spoken sentences. Do not add a follow-up question or repeat the assigned exercise. Answer only what the student asked.'+context+' Student says: '+question);
  const answer=await localizeSpeechText(r.response.text().trim(),lang,$('voiceLang').value);addMsg('Teacher',answer);
  $('chatStatus').textContent=voiceMode?'Teacher speaking…':'AI reply received.';
  read(answer,()=>{voiceProcessing=false;if(voiceMode){ $('chatStatus').textContent='Listening… speak when ready.';startListening();}});
 }catch(err){$('chatStatus').textContent='AI error: '+err.message;voiceProcessing=false;if(voiceMode)startListening();}
}
$('chatForm').onsubmit=e=>{e.preventDefault();const q=$('question').value.trim();$('question').value='';sendQuestion(q,false);};
$('voiceLang').addEventListener('change',async()=>{const language=$('voiceLang').value;localStorage.setItem('mmacademy-teacher-language',language);refreshChatSession();const user=auth.currentUser;if(user){try{await setDoc(doc(db,'studentProgress',user.uid),{teacherLanguage:language},{merge:true});$('chatStatus').textContent=$('voiceLang').selectedOptions[0].text+' selected and synced to your account. Start a new lesson to hear the change.';}catch(error){$('chatStatus').textContent='Language selected on this device, but account sync failed: '+(error.message||error);}}else $('chatStatus').textContent=$('voiceLang').selectedOptions[0].text+' selected on this device. Sign in to sync it to your other device.';});
function startListening(){
 if(!voiceMode||voiceProcessing||speechRec)return;
 // Keep one recognition instance alive for the conversation. Repeatedly
 // stopping and recreating Android Chrome SpeechRecognition can force the
 // 3.5 mm headset audio route to reconnect on every recognition cycle.
 if(startListening.restartTimer){clearTimeout(startListening.restartTimer);startListening.restartTimer=null;}
 SpeechRecognitionCtor=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognitionCtor){voiceMode=false;$('voiceMessage').textContent='🎙️ Start live voice conversation';$('chatStatus').textContent='Voice input is not supported in this browser. Try Chrome.';return;}
 try{
  const recognition=new SpeechRecognitionCtor();
  speechRec=recognition;
  recognition.lang=$('voiceLang').value;
  recognition.interimResults=false;
  recognition.continuous=true;
  recognition.maxAlternatives=1;
  recognition.onstart=()=>{$('chatStatus').textContent='Listening… speak naturally.'};
  recognition.onresult=e=>{
   for(let i=e.resultIndex||0;i<e.results.length;i++){
    const result=e.results[i];
    if(result.isFinal){
     const spoken=result[0]?.transcript||'';
     if(spoken&&voiceMode&&!voiceProcessing){
      voiceProcessing=true;
      // Pause recognition while the teacher answers; it is restarted once
      // after playback completes, never in a rapid onend loop.
      try{recognition.stop()}catch{}
      sendQuestion(spoken,true);
     }
    }
   }
  };
  recognition.onerror=e=>{
   if(voiceMode&&e.error!=='no-speech')$('chatStatus').textContent='Microphone: '+e.error;
  };
  recognition.onend=()=>{
   if(speechRec===recognition)speechRec=null;
   // No automatic rapid restart. The teacher's speech-complete callback
   // explicitly starts the next listening turn after audio playback.
  };
  recognition.start();
 }catch(e){
  speechRec=null;
  $('chatStatus').textContent='Could not start the microphone: '+(e.message||e);
 }
}
function createLiveTeacherModel(){
 return getLiveGenerativeModel(ai,{
  model:'gemini-3.1-flash-live-preview',
  systemInstruction:teacherPrompt()+' Speak naturally and conversationally. The spoken language MUST match the selected Conversation language. For Hindi, speak fluent native Indian Hindi with accurate Hindi pronunciation and natural Indian rhythm; never use English pronunciation for Hindi words. Keep the selected speaker identity: '+(gender==='female'?'adult female voice':'adult male voice')+'. Teach interactively according to the selected course syllabus and required practice sequence. Never ask what the student likes, wants to do, or wants to learn; select and teach the next required activity yourself. Ask only a brief question that checks understanding or the current exercise. Do not ask the student to type or press Send. For singing, use gentle and safe vocal guidance.',
  generationConfig:{
   responseModalities:[ResponseModality.AUDIO],
   speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:gender==='female'?'Aoede':'Charon'}},languageCode:$('voiceLang')?.value||'en-US'},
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
 if(teacherVoiceMuted||!liveAudioContext||!liveOutput)return;
 const samples=pcm16ToFloat32(bytes);if(!samples.length)return;
 const buffer=liveAudioContext.createBuffer(1,samples.length,24000);buffer.copyToChannel(samples,0);
 const source=liveAudioContext.createBufferSource();source.buffer=buffer;source.connect(liveOutput);
 const now=liveAudioContext.currentTime;liveNextPlayTime=Math.max(liveNextPlayTime,now+.04);
 source.connect(liveAudioContext.destination);source.start(liveNextPlayTime);liveNextPlayTime+=buffer.duration;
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
 if(!liveAudioContext)liveAudioContext=new (window.AudioContext||window.webkitAudioContext)();
 if(liveAudioContext.state!=='running')await liveAudioContext.resume();
 liveOutput=liveAudioContext.createMediaStreamDestination();
 if(avatar3d?.attachStream)await avatar3d.attachStream(liveOutput.stream).catch(e=>console.warn('Avatar audio sync unavailable:',e));
 if(!liveMicStream)liveMicStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});
 liveMicSource=liveAudioContext.createMediaStreamSource(liveMicStream);
 liveProcessor=liveAudioContext.createScriptProcessor(4096,1,1);
 liveMuteNode=liveAudioContext.createGain();liveMuteNode.gain.value=0;
 liveProcessor.onaudioprocess=e=>{
  if(!voiceMode||!liveSession||pitchCheckActive)return;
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
 if(!ai||!chatSession){$('chatStatus').textContent='AI teacher is not connected. Firebase AI and App Check must be ready.';return;}
 if(!navigator.mediaDevices?.getUserMedia){$('chatStatus').textContent='Live microphone is not supported in this browser. Open the academy in the latest Chrome.';return;}
 voiceMode=true;voiceProcessing=true;$('voiceMessage').textContent='⏹️ Stop live AI teacher';
 $('chatStatus').textContent='Connecting to your live music teacher…';
 const subject=$('subject').value;
 activeSteps=(stepPlans[subject]||[['Introduction',lessons[subject]||'Let us begin with the basics.'],['Guided practice','Practise the skill slowly.'],['Build confidence','Repeat and improve accuracy.'],['Advanced practice','Build on the skill carefully.']]).slice();
 activeStep=0;activeAdvanced=false;awaitingActivity=true;
 const practice=$('sargamPractice'),reference=$('amolVoiceReference'),scale=$('vocalScale');
 if(practice)practice.style.display=(subject==='singing'||subject==='hindustani')?'block':'none';
 if(reference)reference.style.display='none';if(scale)scale.style.display='none';
 if(subject==='singing'||subject==='hindustani'){
  guidedSargamFlow=buildGuidedSargamFlow();guidedSargamIndex=0;guidedSargamPendingConsent=false;guidedSargamActive=true;
  $('swaraGrid').style.display='grid';$('playScale').parentElement.style.display='flex';$('saScale').parentElement.style.display='flex';$('playAaroh').parentElement.style.display='flex';$('alankarSelect').parentElement.style.display='flex';$('teacherSwara').style.display='inline-flex';$('sargamText').style.display='block';$('playTarget').style.display='inline-flex';$('pitchCheck').style.display='inline-flex';
  showGuidedSargamStep();
  $('lessonText').textContent='Live singing lesson · '+currentVocalNote.name+'. Your teacher will demonstrate, listen, and guide your practice.';
 }else{
  $('lessonText').textContent='Your live '+$('subject').selectedOptions[0].text+' lesson is starting. Speak to your teacher naturally.';
 }
 try{
  liveSession=await createLiveTeacherModel().connect();
  if(liveSession.connectionPromise)await liveSession.connectionPromise;
  liveController=await startAudioConversation(liveSession);
  voiceProcessing=false;
  $('chatStatus').textContent='LIVE · Your teacher is listening. Speak naturally.';
  $('status').textContent='Live AI music teacher connected.';
  avatar3d?.setStatus?.('listening');
  const lang=selectedLanguageName();
  const opening=subject==='singing'||subject==='hindustani'
   ?'Start the live lesson now in '+lang+'. Greet the student briefly, then teach only the first highlighted swara '+swaraHindi[guidedSargamFlow[0].index]+'. Explain how to hear its reference and sing it. Tell them the exact visible Play and Sing & check pitch controls. Wait for the student to sing; listen to their live voice and give specific, kind feedback. Do not jump ahead.'
   :'Start teaching the selected course now in '+lang+'. Greet the student briefly, introduce the first lesson step: '+activeSteps[0][0]+'. Explain one small idea, demonstrate verbally where useful, give one exercise, then pause and listen. Respond to the student naturally in real time. Correct mistakes and progress step by step. Do not ask what they want to learn.';
  await liveSession.send(opening,true);
 }catch(error){
  voiceMode=false;voiceProcessing=false;
  try{await liveController?.stop()}catch{}try{await liveSession?.close()}catch{}
  liveController=null;liveSession=null;
  $('voiceMessage').textContent='🎙️ Start live voice conversation';
  $('chatStatus').textContent='Live teacher could not connect: '+(error?.message||String(error));
  $('status').textContent='Live connection unavailable. Check microphone permission and Firebase AI Live API access.';
 }
}
$('voiceMessage').onclick=async()=>{if(voiceMode){
 voiceMode=false;voiceProcessing=false;stopPitchCheck();try{speechRec?.stop()}catch{}
 try{await liveController?.stop()}catch{}try{await liveSession?.close()}catch{}
 liveController=null;liveSession=null;liveReceiveTask=null;await cleanupLiveAudio();
 nativeSpeechRun++;window.speechSynthesis?.cancel();
 $('voiceMessage').textContent='🎙️ Start voice conversation';$('chatStatus').textContent='Voice conversation stopped.';return;
 }beginVoiceConversation()};
window.addEventListener('beforeunload',()=>{try{speechRec?.stop()}catch{};try{liveSession?.close()}catch{}});

window.addEventListener('beforeunload',()=>{try{speechRec?.stop()}catch{}});
}