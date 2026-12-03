import {auth,onAuthStateChanged,db,doc,getDoc,setDoc,serverTimestamp} from './firebase.js';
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
}
setupMovableConversation();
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
const DEFAULT_FIREBASE_CONFIG={apiKey:"AIzaSyB-pmHqEOQfoWqIwzPPCvB5Gun5_mT5Hic",authDomain:"melody-magic-ai-academy.firebaseapp.com",projectId:"melody-magic-ai-academy",storageBucket:"melody-magic-ai-academy.firebasestorage.app",messagingSenderId:"846406793827",appId:"1:846406793827:web:e0fdbe2108743381439656",measurementId:"G-VMJDT9D9HS"};let gender='male',app=null,appCheck=null,ai=null,chatModel=null,chatSession=null,lastLesson='',speechRec=null,voiceMode=false,voiceProcessing=false,SpeechRecognitionCtor=null,liveSession=null,liveController=null,avatar3d=null,liveAudioContext=null,liveMicStream=null,liveMicSource=null,liveProcessor=null,liveMuteNode=null,liveOutput=null,liveReceiveTask=null,liveNextPlayTime=0;
const APP_CHECK_SITE_KEY='6Ld7ozguAAAAAMkIK3UdjQxmyvGKNib1UYnENIVa';
const stepPlans={
 singing:[["Breath and posture","Relax shoulders and jaw. Take a gentle breath and release it steadily without pushing."],["Find your comfortable Sa","Choose a comfortable starting pitch. Listen to Sa and hum gently for three seconds."],["Aaroh","Practise Sa Re Ga Ma Pa Dha Ni Sa slowly, one swara at a time."],["Avroh","Practise Sa′ Ni Dha Pa Ma Ga Re Sa, keeping every note steady."],["Alankar variations","Repeat simple two-note and three-note patterns, then gradually increase complexity."],["Practice checkpoint","Sing the phrase once slowly. Use the pitch guide to compare individual notes; the app does not judge your full singing performance."]],
 hindustani:[["Meet the seven shuddha swaras","Look at all eight swara cards: Sa Re Ga Ma Pa Dha Ni Sa′. Select each card to hear its calibrated reference tone and see its note name and frequency in Hz. Sing each note back one at a time, then press Sing & check pitch. Match the target within 35 cents; do not rush."],["Aaroh · ascending scale","Listen to Sa Re Ga Ma Pa Dha Ni Sa′. Play the full reference sequence, then sing along slowly. Check each swara individually if a note feels uncertain."],["Avroh · descending scale","Listen to Sa′ Ni Dha Pa Ma Ga Re Sa. Sing down slowly and keep every note steady."],["Aaroh and Avroh","Join both directions without rushing. Use the individual pitch checker to correct notes that are sharp or flat."],["Alankar 1–3","Practise straight, paired and three-note patterns. Listen first, then sing the pattern at the selected slow speed."],["Advanced Alankars","Try four-note turns, skips and wave patterns. Increase speed only when your notes are accurate."],["Practice checkpoint","Repeat your chosen pattern. Review the measured pitch feedback and ask for a harder variation when ready."]],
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
let activeSteps=[],activeStep=0,activeAdvanced=false;
function updateStepPanel(){
 const panel=$('teachingPath');if(!panel)return;panel.hidden=!activeSteps.length;
 if(!activeSteps.length)return;
 const item=activeSteps[activeStep];$('stepHeading').textContent=item[0];$('stepInstruction').textContent=item[1];
 $('stepProgress').textContent='Step '+(activeStep+1)+' of '+activeSteps.length+(activeAdvanced?' · Advanced':'');
 $('previousStep').disabled=activeStep===0;$('nextStep').textContent=activeStep===activeSteps.length-1?'Review lesson ↻':'Next step →';
}
async function teachCurrentStep(){
 if(!activeSteps.length)return;updateStepPanel();
 const [topic,instruction]=activeSteps[activeStep];
 const isSargam=['singing','hindustani'].includes($('subject').value);
 $('lessonText').textContent=topic+' — '+instruction;
 if(isSargam){$('sargamText').textContent='TEACHER STEP: '+topic+'. '+instruction+' Select a swara card to hear its reference tone and see its target Hz. Sing it back, then use Sing & check pitch. The meter checks one steady note at a time.';}
 if(!chatSession){$('chatStatus').textContent='AI is not connected. Lesson outline is shown above.';return;}
 try{
  $('chatStatus').textContent='Preparing '+topic+'…';
  const ask='Teach only this current step in '+selectedLanguageName()+'. Subject: '+$('subject').selectedOptions[0].text+'. Step '+(activeStep+1)+' of '+activeSteps.length+': '+topic+'. Teaching material: '+instruction+'. Explain briefly, demonstrate what the student should do, then ask them to practise or answer one question. Do not teach the next step yet. Student may ask for advanced material; respond to that request.';
  const result=await chatSession.sendMessage(ask);
  let reply=await localizeSpeechText(result.response.text().trim(),selectedLanguageName(),$('voiceLang').value);
  lastLesson=reply;$('lessonText').textContent=reply;addMsg('Teacher',reply);read(reply);
 }catch(e){$('chatStatus').textContent='Lesson step error: '+(e.message||e);}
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
function teacherPrompt(){const selected=$('voiceLang').selectedOptions[0].text;const raga=ragaProfiles[activeRaga];return `You are a patient, warm ${gender==='female'?'female':'male'} music teacher. STRICT LANGUAGE LOCK: The selected language is ${selected} (${ $('voiceLang').value }). Every word of your reply must be in ${selected} only. Never reply in Hindi unless Hindi is selected. Never switch languages based on the student's language. Use the selected language for greeting, lesson, questions, praise and corrections. Current subject: ${$('subject').selectedOptions[0].text}. Selected Raag: ${raga.name}. Thaat ${raga.thaat}, jati ${raga.jati}, vadi ${raga.vadi}, samvadi ${raga.samvadi}; aaroh ${raga.aroha}; avaroh ${raga.avaroha}; pakad ${raga.pakad}. Never introduce swaras outside the selected Raag's note set during Raag practice. Teach one small concept at a time in a natural spoken-teaching style: explain, demonstrate the action, pause for the student to try, then give specific feedback. Keep the warm, clear, encouraging Marathi teaching manner consistently across every subject, teacher gender and selected language. Avoid generic praise without evidence. Ask one simple practice question. Give safe gentle singing guidance. Do not claim to see or hear performance unless input actually provides it. IMPORTANT AUDIO HONESTY: Your spoken text-to-speech voice does not sing melodies. The page plays calibrated electronic swara reference tones and can measure the student's steady microphone pitch against the selected swara. Never give automatic praise such as 'wow', 'nice', 'perfect', 'excellent sur' or 'correct' just because the student spoke or speech recognition returned words. Speech recognition does not detect musical pitch. Only comment on pitch when the app provides a measured pitch result. If no measurement is supplied, clearly say: 'I have not measured your sur yet; play the reference tone and use Sing & check pitch.' For Sargam and Raag practice, teach one swara at a time: show the selected note set ${swaraNames.join(' ')}, identify only the currently selected swara, state its target note and Hz, play its reference tone, ask the student to sing it back, and explain measured sharp/flat cents feedback. Do not claim perfect pitch or grade an entire phrase from a single-note measurement. Keep replies to 1-3 short spoken sentences.`}
function status(msg){$('status').textContent=msg}
let sampleNoteContext=null;
let pitchCheckStream=null,pitchCheckFrame=0,pitchCheckActive=false,pitchCheckAnalyser=null,pitchCheckBuffer=null;
const ragaProfiles={
 shuddha:{name:'Shuddha Sargam',thaat:'—',jati:'Seven shuddha swaras',vadi:'—',samvadi:'—',time:'Any practice time',aroha:'Sa Re Ga Ma Pa Dha Ni Sa′',avaroha:'Sa′ Ni Dha Pa Ma Ga Re Sa',pakad:'Sa Re Ga Ma · Ga Ma Pa · Dha Ni Sa′',names:['Sa','Re','Ga','Ma','Pa','Dha','Ni','Sa′'],hindi:['सा','रे','ग','म','प','ध','नि','सा′'],offsets:[0,2,4,5,7,9,11,12]},
 bhupali:{name:'Raag Bhupali',thaat:'Kalyan',jati:'Audav–Audav',vadi:'Ga',samvadi:'Dha',time:'First prahar of night',aroha:'Sa Re Ga Pa Dha Sa′',avaroha:'Sa′ Dha Pa Ga Re Sa',pakad:'Ga Re Sa · Dha Sa Re Ga · Pa Ga · Dha Pa Ga Re Sa',names:['Sa','Re','Ga','Pa','Dha','Sa′'],hindi:['सा','रे','ग','प','ध','सा′'],offsets:[0,2,4,7,9,12]},
 yaman:{name:'Raag Yaman',thaat:'Kalyan',jati:'Sampurna–Sampurna',vadi:'Ga',samvadi:'Ni',time:'First prahar of night',aroha:'Ni Re Ga Ma(tivra) Pa Dha Ni Sa′',avaroha:'Sa′ Ni Dha Pa Ma(tivra) Ga Re Sa',pakad:'Ni Re Ga · Re Ga · Pa · Ma(tivra) Ga · Re Sa',names:['Sa','Re','Ga','Ma♯','Pa','Dha','Ni','Sa′'],hindi:['सा','रे','ग','म॑','प','ध','नि','सा′'],offsets:[0,2,4,6,7,9,11,12]},
 bhairav:{name:'Raag Bhairav',thaat:'Bhairav',jati:'Sampurna–Sampurna',vadi:'Dha',samvadi:'Re',time:'Morning',aroha:'Sa re Ga Ma Pa dha Ni Sa′',avaroha:'Sa′ Ni dha Pa Ma Ga re Sa',pakad:'Ga Ma re Sa · Dha Sa′ · Ni dha Pa · Ma Ga re Sa',names:['Sa','Re♭','Ga','Ma','Pa','Dha♭','Ni','Sa′'],hindi:['सा','रे॒','ग','म','प','ध॒','नि','सा′'],offsets:[0,1,4,5,7,8,11,12]},
 kafi:{name:'Raag Kafi',thaat:'Kafi',jati:'Sampurna–Sampurna',vadi:'Pa',samvadi:'Sa',time:'Night',aroha:'Sa Re ga Ma Pa Dha ni Sa′',avaroha:'Sa′ ni Dha Pa Ma ga Re Sa',pakad:'Sa Re ga Ma · Pa · Ma ga Re Sa',names:['Sa','Re','Ga♭','Ma','Pa','Dha','Ni♭','Sa′'],hindi:['सा','रे','ग॒','म','प','ध','नि॒','सा′'],offsets:[0,2,3,5,7,9,10,12]},
 durga:{name:'Raag Durga',thaat:'Bilawal',jati:'Audav–Audav',vadi:'Ma',samvadi:'Sa',time:'First prahar of night',aroha:'Sa Re Ma Pa Dha Sa′',avaroha:'Sa′ Dha Pa Ma Re Sa',pakad:'Ma Re Sa · Dha Sa′ · Dha Pa · Ma Re Sa',names:['Sa','Re','Ma','Pa','Dha','Sa′'],hindi:['सा','रे','म','प','ध','सा′'],offsets:[0,2,5,7,9,12]},
 malkauns:{name:'Raag Malkauns',thaat:'Bhairavi',jati:'Audav–Audav',vadi:'Ma',samvadi:'Sa',time:'Late night',aroha:'Sa ga Ma dha ni Sa′',avaroha:'Sa′ ni dha Ma ga Sa',pakad:'ga Ma dha · ni dha Ma · ga Ma ga Sa',names:['Sa','Ga♭','Ma','Dha♭','Ni♭','Sa′'],hindi:['सा','ग॒','म','ध॒','नि॒','सा′'],offsets:[0,3,5,8,10,12]}
};
let activeRaga='shuddha',swaraNames=ragaProfiles.shuddha.names,swaraHindi=ragaProfiles.shuddha.hindi;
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
let sargamOffsets=ragaProfiles.shuddha.offsets;
let currentSwaraIndex=0,currentVocalNote={name:'Sa',label:'C♯4',hz:277.18,midi:61};
function midiHz(midi){return 440*Math.pow(2,(midi-69)/12)}
function noteLabel(midi){const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];return names[(midi%12+12)%12]+(Math.floor(midi/12)-1)}
function currentSwaraNotes(){const base=Number($('saScale').value)+12;return swaraNames.map((name,i)=>{const midi=base+sargamOffsets[i];return {name,label:noteLabel(midi),midi,hz:midiHz(midi),index:i}})}
function selectRaga(key){const profile=ragaProfiles[key]||ragaProfiles.bhupali;activeRaga=key;swaraNames=profile.names;swaraHindi=profile.hindi;sargamOffsets=profile.offsets;currentSwaraIndex=0;renderSwaraGrid();const details=$('raagDetails');if(details){details.style.display='block';details.textContent=profile.name+' · Thaat: '+profile.thaat+' · Jati: '+profile.jati+' · Vadi: '+profile.vadi+' · Samvadi: '+profile.samvadi+' · Time: '+profile.time+'. Aaroh: '+profile.aroha+'. Avroh: '+profile.avaroha+'. Pakad: '+profile.pakad+'.';}}
function activeAlankarPatterns(){const n=swaraNames.length,up=Array.from({length:n},(_,i)=>i);return [up.concat(up.slice(0,-1).reverse()),up.flatMap((v,i)=>i?[v,v]:[v]),Array.from({length:Math.max(0,n-2)},(_,i)=>[i,i+1,i+2]).flat(),Array.from({length:Math.max(0,n-3)},(_,i)=>[i,i+1,i+2,i+3]).flat(),up.flatMap((v,i)=>i?[v,i-1]:[v])];}
function renderSwaraGrid(){
 const notes=currentSwaraNotes();$('swaraGrid').innerHTML='';
 notes.forEach((note,i)=>{const b=document.createElement('button');b.type='button';b.className='swara-card'+(i===currentSwaraIndex?' active':'');b.innerHTML='<strong>'+swaraHindi[i]+'</strong><span>'+note.name+'</span><small>'+note.label+' · '+note.hz.toFixed(1)+' Hz</small>';b.addEventListener('click',()=>selectSwara(i,true));$('swaraGrid').append(b);});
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
 const patterns=activeAlankarPatterns(),patternIndex=Math.min(Number($('alankarSelect').value)||0,patterns.length-1),indices=patterns[patternIndex],names=indices.map(i=>swaraNames[i]);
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
async function playSampleNote(note=currentVocalNote){
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Audio playback unsupported');
  if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  currentVocalNote=note;const start=ctx.currentTime+.04,duration=1.7;
  const master=ctx.createGain();master.gain.setValueAtTime(.0001,start);master.gain.exponentialRampToValueAtTime(.12,start+.1);master.gain.setTargetAtTime(.0001,start+duration-.2,.14);master.connect(ctx.destination);
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.setValueAtTime(note.hz,start);gain.gain.value=1;osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration);
  $('chatStatus').textContent='Reference tone: '+note.name+' · '+note.label+' · '+note.hz.toFixed(1)+' Hz. Sing along.';
 }catch(e){$('chatStatus').textContent='Tone playback error: '+e.message}
}
async function playSargamSequence(indices){
 try{
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error('Audio not supported');
  if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  const notes=currentSwaraNotes(),step=Number($('alankarSpeed').value)||1.2,start=ctx.currentTime+.08;
  indices.forEach((idx,i)=>{const t=start+i*step,hz=notes[idx].hz,dur=step*.88;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.setValueAtTime(hz,t);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.10,t+.06);gain.gain.setTargetAtTime(.0001,t+dur-.12,.06);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+dur);});
  $('sargamText').textContent='Listen to the full phrase: '+indices.map(i=>swaraNames[i]).join(' · ')+'. Now sing the same phrase. Select individual swaras above to check each pitch.';
 }catch(e){$('sargamText').textContent='Playback error: '+e.message}
}
async function playVoiceReferenceThenGuide(indices){await playSargamSequence(indices)}
$('playAaroh').onclick=()=>playSargamSequence(Array.from({length:swaraNames.length},(_,i)=>i));
$('playAvroh').onclick=()=>playSargamSequence(Array.from({length:swaraNames.length},(_,i)=>swaraNames.length-1-i));
$('playAlankar').onclick=()=>{const p=activeAlankarPatterns();playSargamSequence(p[Math.min(Number($('alankarSelect').value)||0,p.length-1)]);};
$('saScale').onchange=()=>{renderSwaraGrid();$('sargamText').textContent='Sa changed. The note targets and Hz values have been recalculated.'};
function estimatePitch(buffer,sampleRate){
 let energy=0;for(let i=0;i<buffer.length;i++)energy+=buffer[i]*buffer[i];if(Math.sqrt(energy/buffer.length)<.012)return null;
 const minLag=Math.floor(sampleRate/1000),maxLag=Math.min(Math.floor(sampleRate/70),buffer.length-2);let bestLag=-1,bestCorr=0;
 for(let lag=minLag;lag<=maxLag;lag++){let corr=0,a=0,b=0;for(let i=0;i<buffer.length-lag;i++){const x=buffer[i],y=buffer[i+lag];corr+=x*y;a+=x*x;b+=y*y;}const c=corr/Math.sqrt((a*b)||1);if(c>bestCorr){bestCorr=c;bestLag=lag;}}
 return bestLag>0&&bestCorr>.58?sampleRate/bestLag:null;
}
let guidedSargamFlow=[],guidedSargamIndex=0,guidedSargamActive=false;
function buildGuidedSargamFlow(){
 const flow=[];
 const up=Array.from({length:swaraNames.length},(_,i)=>i),down=up.slice().reverse();
 up.forEach(i=>flow.push({phase:'Individual swara',index:i,sequence:'Swaras'}));
 up.forEach(i=>flow.push({phase:'Aaroh',index:i,sequence:'Aaroh'}));
 down.forEach(i=>flow.push({phase:'Avroh',index:i,sequence:'Avroh'}));
 activeAlankarPatterns().slice(0,4).forEach((pattern,p)=>pattern.forEach(i=>flow.push({phase:'Alankar '+(p+1),index:i,sequence:'Alankar '+(p+1)})));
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
async function startGuidedSargam(){
 guidedSargamFlow=buildGuidedSargamFlow();guidedSargamIndex=0;guidedSargamActive=true;
 $('swaraGrid').style.display='none';
 $('playScale').parentElement.style.display='none';
 $('saScale').parentElement.style.display='none';
 $('playAaroh').parentElement.style.display='none';
 $('alankarSelect').parentElement.style.display='none';
 $('teacherSwara').style.display='none';
 $('sargamText').style.display='block';
 $('playTarget').style.display='inline-flex';
 $('pitchCheck').style.display='inline-flex';
 $('pitchCheck').disabled=false;
 showGuidedSargamStep();
 await speakGuidedSargam('Begin with Sa. Ask the student to press the visible Play Sa button, listen carefully, and then sing only Sa steadily for two seconds. Do not mention any other swara yet.');
}
async function speakGuidedSargam(instruction){
 const profile=ragaProfiles[activeRaga];instruction='Selected Raag: '+profile.name+'. Aaroh: '+profile.aroha+'. Avroh: '+profile.avaroha+'. Pakad: '+profile.pakad+'. '+instruction;
 const fallback='Listen to the reference note. Press Play, then sing only this note steadily for two seconds.';
 if(!chatSession){$('lessonText').textContent=fallback;read(fallback);return;}
 try{
  const result=await chatSession.sendMessage('You are conducting a strict one-note-at-a-time Hindustani singing lesson in '+selectedLanguageName()+'. '+instruction+' Only refer to the single note currently shown on screen. Tell the student to use the visible Play button, then sing that same note. Do not list other notes or give multiple exercises. Keep it to 1 or 2 short spoken sentences.');
  const reply=await localizeSpeechText(result.response.text().trim(),selectedLanguageName(),$('voiceLang').value);
  $('lessonText').textContent=reply;addMsg('Teacher',reply);lastLesson=reply;read(reply);
 }catch(e){$('lessonText').textContent=fallback;read(fallback);}
}
async function guidedPitchResult(cents,hz){
 const step=guidedSargamFlow[guidedSargamIndex];if(!step||!guidedSargamActive)return;
 const note=currentVocalNote,abs=Math.abs(cents),passed=abs<=35;
 $('pitchMeterFill').style.width=Math.max(0,Math.min(100,100-abs/3))+'%';
 $('pitchMeterFill').style.background=passed?'#36c98f':abs<=60?'#f5c542':'#e06a54';
 const feedback=passed?'Good work. Your measured pitch is close to the reference.':cents>0?'Your note is a little sharp. Relax and bring it slightly lower, then try again.':'Your note is a little flat. Bring it slightly higher, then try again.';
 $('pitchResult').textContent='Measured '+hz.toFixed(1)+' Hz · '+(cents>0?'+':'')+cents+' cents. '+feedback;
 if(passed){
  guidedSargamIndex++;
  const next=guidedSargamFlow[guidedSargamIndex];
  showGuidedSargamStep();
  const message=next?'Good. You matched '+note.name+'. Now practise only '+swaraNames[next.index]+'.':'Good work. You have completed the guided practice.';
  await speakGuidedSargam(message+(next?' Ask the student to press the visible Play '+swaraNames[next.index]+' button and sing only that note.':' Congratulate the student briefly.'));
 }else{
  await speakGuidedSargam(feedback+' Ask the student to press Play '+note.name+' again and repeat only this note. Do not move to the next note until the pitch is close.');
 }
}
function startPitchCheck(){
 if(pitchCheckActive){stopPitchCheck();return}
 const C=window.AudioContext||window.webkitAudioContext;if(!navigator.mediaDevices?.getUserMedia||!C){$('chatStatus').textContent='Pitch analysis needs Chrome on HTTPS and microphone permission.';return}
 navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}}).then(async stream=>{
  if(pitchCheckActive){stream.getTracks().forEach(t=>t.stop());return}
  pitchCheckStream=stream;if(!sampleNoteContext)sampleNoteContext=new C();const ctx=sampleNoteContext;if(ctx.state==='suspended')await ctx.resume();
  const source=ctx.createMediaStreamSource(stream);pitchCheckAnalyser=ctx.createAnalyser();pitchCheckAnalyser.fftSize=8192;pitchCheckAnalyser.smoothingTimeConstant=.15;source.connect(pitchCheckAnalyser);pitchCheckBuffer=new Float32Array(pitchCheckAnalyser.fftSize);pitchCheckActive=true;$('pitchCheck').textContent='Listening… sing now';$('pitchResult').textContent='Listening for your note. Hold it steadily for 2 seconds.';
  const samples=[];const started=performance.now();let last=0;
  const tick=()=>{if(!pitchCheckActive||!pitchCheckAnalyser)return;const now=performance.now();if(now-last>=120){last=now;pitchCheckAnalyser.getFloatTimeDomainData(pitchCheckBuffer);const hz=estimatePitch(pitchCheckBuffer,ctx.sampleRate);if(hz)samples.push(hz);}
   if(now-started<2200){pitchCheckFrame=requestAnimationFrame(tick);return;}
   const valid=samples.filter(v=>v>=65&&v<=1100);
   stopPitchCheck();
   if(valid.length<3){$('pitchResult').textContent='I could not detect a steady note. Please use headphones, press Play, and sing the note clearly again.';$('pitchMeterFill').style.width='0%';return;}
   valid.sort((a,b)=>a-b);const hz=valid[Math.floor(valid.length/2)];let cents=Math.round(1200*Math.log2(hz/currentVocalNote.hz));
   if(guidedSargamActive)guidedPitchResult(cents,hz);else{$('pitchResult').textContent='Measured '+hz.toFixed(1)+' Hz · '+(cents>0?'+':'')+cents+' cents from target.';}
  };tick();
 }).catch(e=>{$('pitchResult').textContent='Microphone error: '+e.message;stopPitchCheck()});
}
function playSingingDemo(){const audio=$('amolVoiceAudio');if(!audio){$('chatStatus').textContent='Recorded singing sample is unavailable.';return;}const panel=$('amolVoiceReference');panel.style.display='block';audio.currentTime=0;audio.play().then(()=>{$('chatStatus').textContent='Playing the recorded human voice sample. This is not a separate sung demonstration for every swara.';}).catch(e=>{$('chatStatus').textContent='Tap the audio player to start the recorded sample: '+e.message;});}
function stopPitchCheck(){pitchCheckActive=false;if(pitchCheckFrame)cancelAnimationFrame(pitchCheckFrame);pitchCheckFrame=0;try{pitchCheckStream?.getTracks().forEach(t=>t.stop())}catch{}pitchCheckStream=null;pitchCheckAnalyser=null;pitchCheckBuffer=null;const b=$('pitchCheck');if(b)b.textContent=guidedSargamActive?'🎤 Sing '+currentVocalNote.name:'🎤 Sing & check pitch'}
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
 // The teacher model is already instructed to answer in the selected language.
 // Avoid a second translation request so each lesson reply is fast.
 return String(text||'').trim();
}

let nativeSpeechRun=0,lastSpokenText='';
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
 const result=await tts.generateContent([{
  type:'text',
  text:spoken,
  speechMetadata:{style:'Warm, patient, natural music teacher. Clear pronunciation, friendly and expressive, moderate pace.'}
 }]);
 const parts=result.response.inlineDataParts();
 const part=parts?.find(p=>String(p.mimeType||'').startsWith('audio/'))||parts?.[0];
 const base64=part?.inlineData?.data||part?.data;
 if(!base64)throw new Error('The speech service returned no audio.');
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 const blob=new Blob([bytes],{type:part.mimeType||'audio/wav'});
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
   const femaleVoiceName=/\\b(female|woman|zira|samantha|susan|karen|heera|veena|kalpana|hazel|aria|jenny|sara|eva)\\b/i;
   const maleVoiceName=/\\b(male|man|david|mark|daniel|guy|james|richard|george|aaron|hemant|madhur|ravi|prabhat)\\b/i;
   const pool=matching.length?matching:voices;
   let selected=gender==='male'
    ?pool.find(v=>maleVoiceName.test(v.name)&&!femaleVoiceName.test(v.name))
    :pool.find(v=>femaleVoiceName.test(v.name));
   if(!selected&&gender==='male')selected=pool.find(v=>!femaleVoiceName.test(v.name)&&!/(female|woman)/i.test(v.name));
   if(!selected){$('chatStatus').textContent='No matching '+gender+' device voice is installed for '+lang+'.';onDone?.();return;}
   utterance.voice=selected;utterance.lang=lang;utterance.rate=.9;utterance.pitch=1;utterance.volume=1;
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
async function read(text,onDone){
 const spoken=String(text||'').trim();if(!spoken){onDone?.();return;}
 lastSpokenText=spoken;
 const run=++nativeSpeechRun,lang=$('voiceLang')?.value||'en-US';
 window.speechSynthesis?.cancel();
 try{avatar3d?.stopSpeaking?.();}catch{}
 if(!avatar3d){
  $('chatStatus').textContent='Loading 3D teacher before speech…';
  speakWithDeviceVoice(spoken,lang,run,onDone);return;
 }
 $('chatStatus').textContent='Preparing teacher voice and lip-sync…';
 try{
  const voice=gender==='female'?'Aoede':'Charon';
  const audio=await makeTeacherAudio(spoken,lang,voice);
  if(run!==nativeSpeechRun)return;
  await avatar3d.speak(audio);
  if(run!==nativeSpeechRun)return;
  $('chatStatus').textContent='Teacher finished speaking.';
  onDone?.();
 }catch(error){
  if(run!==nativeSpeechRun)return;
  console.warn('Avatar TTS unavailable; using device voice:',error);
  const message=String(error?.message||error);
  $('chatStatus').textContent=/429|quota|RESOURCE_EXHAUSTED/i.test(message)
   ?'AI voice quota reached. Using device voice; 3D lip-sync needs AI audio.'
   :'AI voice unavailable. Using device voice; 3D lip-sync needs AI audio.';
  speakWithDeviceVoice(spoken,lang,run,onDone);
 }
}

function addMsg(who,text,cls=''){const div=document.createElement('div');div.className='msg '+cls;div.textContent=who+': '+text;$('chat').append(div);$('chat').scrollTop=$('chat').scrollHeight}
function getConfig(){try{return JSON.parse(localStorage.getItem('mmacademy-firebase-config')||'{}')}catch{return {}}}
function saveConfig(){const conf={apiKey:$('apiKey').value.trim(),authDomain:$('authDomain').value.trim(),projectId:$('projectId').value.trim(),appId:$('appId').value.trim(),storageBucket:$('storageBucket').value.trim(),messagingSenderId:$('messagingSenderId').value.trim()};if(!conf.apiKey||!conf.projectId||!conf.appId){status('Please enter apiKey, projectId and appId.');return false;}localStorage.setItem('mmacademy-firebase-config',JSON.stringify(conf));if(setupAI(conf)){status('Firebase config saved. AI teacher initialized.');return true;}return false}
function setupAI(conf){try{if(!app)app=initializeApp(conf);if(!appCheck){try{appCheck=initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});}catch(checkError){console.error('App Check initialization failed:',checkError);throw new Error('App Check could not initialize: '+(checkError.message||checkError));}}ai=getAI(app,{backend:new GoogleAIBackend()});refreshChatSession();return true;}catch(e){ai=null;chatModel=null;chatSession=null;window.__mmAiInitError=e;status('AI connection setup failed: '+(e.message||e));return false;}}
function refreshChatSession(){if(!ai)return;chatModel=getGenerativeModel(ai,{model:'gemini-3.5-flash-lite',systemInstruction:teacherPrompt()+' STRICT LANGUAGE LOCK: reply only in '+$('voiceLang').selectedOptions[0].text+'. Never reply in Hindi unless Hindi is selected; never switch based on student language. Keep every answer concise: usually 1–3 short spoken sentences, then one simple follow-up question. Never answer in English when another language is selected.',generationConfig:{maxOutputTokens:120,temperature:0.35}});chatSession=chatModel.startChat();}
const saved=getConfig();const conf=saved.apiKey?saved:DEFAULT_FIREBASE_CONFIG;for(const k of Object.keys(conf))if($(k))$(k).value=conf[k]||'';const aiReady=setupAI(conf);load3DTeacher();if(aiReady){status('Firebase AI connection initialized. Choose a lesson or start voice conversation.');$('chatStatus').textContent='AI connected. Choose a subject and start voice conversation.';}else{$('chatStatus').textContent='AI setup failed: '+(window.__mmAiInitError?.message||'Check Firebase App Check settings and web app configuration.');}
$('saveConfig').onclick=saveConfig;$('clearConfig').onclick=()=>{localStorage.removeItem('mmacademy-firebase-config');location.reload()};
$('voiceLang').addEventListener('change',()=>{refreshChatSession();$('chatStatus').textContent='Teacher language set to '+$('voiceLang').selectedOptions[0].text+'. Start a new conversation for the change to apply.';});
$('subject').addEventListener('change',()=>{activeSteps=[];updateStepPanel();$('sargamPractice').style.display='none';$('amolVoiceReference').style.display='none';$('vocalScale').style.display='none';const isRaga=$('subject').value==='hindustani';$('raagPicker').style.display=isRaga?'flex':'none';$('raagDetails').style.display=isRaga?'block':'none';if(isRaga){$('raagSelect').value='bhupali';selectRaga('bhupali');}else if($('subject').value==='singing'){selectRaga('shuddha');}$('lessonText').textContent='Subject changed. Press Start guided lesson to begin the first step.';$('chatStatus').textContent='Teacher switched to '+$('subject').selectedOptions[0].text+'.';refreshChatSession();});
$('raagSelect').addEventListener('change',()=>{selectRaga($('raagSelect').value);refreshChatSession();$('chatStatus').textContent='Selected '+ragaProfiles[activeRaga].name+'. Swara targets updated.';});
function setGender(g){gender=g;$('male').classList.toggle('active',g==='male');$('female').classList.toggle('active',g==='female');nativeSpeechRun++;window.speechSynthesis?.cancel();load3DTeacher();refreshChatSession();}
$('toggleTeacherVideo').onclick=()=>{const hidden=document.body.classList.toggle('teacher-video-hidden');$('toggleTeacherVideo').textContent=hidden?'Show teacher video':'Hide teacher video · keep audio';$('toggleTeacherVideo').setAttribute('aria-pressed',String(hidden));};
$('male').onclick=()=>setGender('male');$('female').onclick=()=>setGender('female');
$('begin').onclick=async()=>{
 const subject=$('subject').value;
 if(subject==='hindustani'){selectRaga($('raagSelect').value);refreshChatSession();}else if(subject==='singing'){selectRaga('shuddha');refreshChatSession();}
 const profile=ragaProfiles[activeRaga];
 activeSteps=(stepPlans[subject]||[["Introduction",lessons[subject]||"Let's begin with the basics."],["Guided practice","Practise the skill slowly."],["Build confidence","Repeat and improve accuracy."],["Advanced practice","Ask for a more challenging exercise."]]).slice();
 if(subject==='hindustani'){
  activeSteps=[
   ["Raag identity and grammar",profile.name+". Thaat: "+profile.thaat+". Jati: "+profile.jati+". Vadi: "+profile.vadi+". Samvadi: "+profile.samvadi+". Traditional performance time: "+profile.time+". Learn the character and rules before singing."],
   ["Aaroh",profile.aroha+". Learn the ascending movement slowly, observing the Raag's permitted swaras."],
   ["Avroh",profile.avaroha+". Learn the descending movement and the characteristic note movements."],
   ["Pakad and Chalan",profile.pakad+". Repeat the signature phrase gently and understand how it identifies the Raag."],
   ["Swara intonation","Practise every permitted swara in the selected tonic scale. Listen to its reference tone, sing it steadily, and use the microphone pitch meter for individual notes."],
   ["Alankar and Paltas","Build note patterns using only the selected Raag's swaras. Start slowly, keep even note lengths, and increase speed only after accurate intonation."],
   ["Alaap and Taan","Develop a short, slow alaap using the Raag's grammar, then practise simple taan patterns without introducing forbidden notes."],
   ["Bandish and performance","Study a suitable bandish, its taal and mukhda, then practise a short presentation that preserves the Raag's identity."]
  ];
  $('raagPracticeTitle').textContent=profile.name+' · Sur practice';
 }
 activeStep=0;activeAdvanced=false;
 $('sargamPractice').style.display=(subject==='singing'||subject==='hindustani')?'block':'none';
 $('amolVoiceReference').style.display='none';$('vocalScale').style.display='none';
 $('startRaagPractice').style.display=subject==='hindustani'?'inline-flex':'none';
 if(subject==='singing'){renderSwaraGrid();await startGuidedSargam();return;}
 if(subject==='hindustani'){renderSwaraGrid();await teachCurrentStep();return;}
 await teachCurrentStep();
};
$('startRaagPractice').onclick=async()=>{guidedSargamIndex=0;await startGuidedSargam();};
$('readLesson').textContent='🔊 Read latest reply aloud';$('readLesson').onclick=()=>read(lastSpokenText||lastLesson||$('lessonText').textContent);
$('repeatStep').onclick=()=>teachCurrentStep();
$('previousStep').onclick=()=>{if(activeStep>0){activeStep--;teachCurrentStep();}};
$('nextStep').onclick=()=>{if(activeStep<activeSteps.length-1){activeStep++;teachCurrentStep();}else{activeStep=0;teachCurrentStep();}};
$('advancedStep').onclick=()=>{activeAdvanced=true;const subject=$('subject').value;const advanced={singing:["Advanced vocal agility","Practise a three-octave or faster pattern only within your comfortable range; stop if there is strain."],hindustani:["Advanced Alankar variation","Try a more complex skip-and-return pattern, slowly first, then increase speed only when accurate."],carnatic:["Advanced swara patterns","Try a longer janta or melakarta-based pattern at a slow tempo."],guitar:["Advanced guitar technique","Choose barre chords, alternate picking or a scale sequence."],keyboard:["Advanced keyboard practice","Try inversions, arpeggios or a two-hand scale."],drums:["Advanced rhythm","Try syncopation, ghost notes or a short fill."],theory:["Advanced music theory","Explore modes, seventh chords and harmonic function."]};const entry=advanced[subject]||["Advanced challenge","Give the student a challenging exercise in this subject, explain it in small steps, and check understanding."];activeSteps.push(entry);activeStep=activeSteps.length-1;teachCurrentStep();};

$('playSampleNote').onclick=()=>playSampleNote(currentVocalNote);
$('playSingingDemo').onclick=playSingingDemo;
$('pitchCheck').onclick=startPitchCheck;$('playTarget').onclick=()=>playSampleNote(currentVocalNote);$('teacherSwara').onclick=()=>teacherGuideSwara(currentSwaraIndex);$('teacherAlankar').onclick=teacherGuideAlankar;$('playScale').onclick=()=>playSargamSequence(Array.from({length:swaraNames.length},(_,i)=>i));$('stopScale').onclick=()=>{if(sampleNoteContext)sampleNoteContext.suspend();$('sargamText').textContent='Reference playback stopped.';};renderSwaraGrid();
$('raagSelect').value='bhupali';
$('raagPicker').style.display=$('subject').value==='hindustani'?'flex':'none';
$('raagDetails').style.display=$('subject').value==='hindustani'?'block':'none';
window.addEventListener('beforeunload',stopPitchCheck);
$('quiz').onclick=async()=>{const q={singing:'Why do we relax our shoulders before singing?',hindustani:'What is the first swara called?',carnatic:'Which swara comes after Ma?',guitar:'What are the guitar strings from thickest to thinnest?',bass:'What are the four standard bass strings?',keyboard:'Which white key is immediately to the left of two black keys?',harmonium:'Why should harmonium bellows move steadily?',drums:'What is the steady pulse in music called?',tabla:'Which tabla drum is usually played with the right hand?',violin:'Which is the highest open violin string?',flute:'Why is a steady air stream important?',theory:'Which note follows G in the repeating musical note names?',western:'How many different letter names are in the C major scale?',composition:'What is a musical motif?',songwriting:'What is the hook of a song?',production:'Why do we separate sounds onto tracks?',engineering:'What happens when an audio signal clips?'}[$('subject').value]||'What is one important beginner skill in this subject?';try{const localized=await localizeSpeechText(q,selectedLanguageName(),$('voiceLang').value);$('lessonText').textContent=localized;read(localized)}catch(e){$('chatStatus').textContent='Question translation failed: '+(e.message||e)}};
async function sendQuestion(question,autoVoice=false){
 question=question.trim();if(!question)return;addMsg('You',question,'user');
 if(activeSteps.length&&/\\b(advanced|harder|more difficult|challenge|next level|higher level)\\b/i.test(question)){
  activeAdvanced=true;const subject=$('subject').value;const advanced={singing:["Advanced vocal agility","Try a more challenging swara pattern within your comfortable range. Keep the sound relaxed and stop if you feel strain."],hindustani:["Advanced Alankar variation","Try a complex skip-and-return Alankar slowly, then increase speed only when accurate."],carnatic:["Advanced swara exercise","Try a longer janta or swara pattern at a slow, steady tempo."],guitar:["Advanced guitar challenge","Try barre chords, alternate picking or a scale sequence."],keyboard:["Advanced keyboard challenge","Try inversions, arpeggios or a two-hand scale."],drums:["Advanced rhythm challenge","Try syncopation, ghost notes or a short fill."],theory:["Advanced theory challenge","Explore modes, seventh chords and harmonic function."]};const entry=advanced[subject]||["Advanced challenge","Give the student a harder exercise in this subject, break it into small steps, and check understanding."];activeSteps.push(entry);activeStep=activeSteps.length-1;await teachCurrentStep();return;
 }
 if(activeSteps.length&&/\\b(next step|continue lesson|move on|next exercise)\\b/i.test(question)&&activeStep<activeSteps.length-1){activeStep++;await teachCurrentStep();return;}
 if(!chatSession){$('chatStatus').textContent='Save Firebase web config first.';voiceProcessing=false;return;}
 try{
  $('chatStatus').textContent='Teacher is thinking…';
  const lang=selectedLanguageName();
  const context=activeSteps.length?' Current lesson step: '+activeSteps[activeStep][0]+'. Teach only this step unless the student explicitly asks to move ahead or requests advanced material.':' No guided lesson is active.';const r=await chatSession.sendMessage('Reply to the student in '+lang+' only. Write naturally in its native script. Do not use English sentences. Keep it to 1–3 short spoken sentences and ask one brief follow-up question.'+context+' Student says: '+question);
  const answer=await localizeSpeechText(r.response.text().trim(),lang,$('voiceLang').value);addMsg('Teacher',answer);
  $('chatStatus').textContent=voiceMode?'Teacher speaking…':'AI reply received.';
  read(answer,()=>{voiceProcessing=false;if(voiceMode){ $('chatStatus').textContent='Listening… speak when ready.';startListening();}});
 }catch(err){$('chatStatus').textContent='AI error: '+err.message;voiceProcessing=false;if(voiceMode)startListening();}
}
$('chatForm').onsubmit=e=>{e.preventDefault();const q=$('question').value.trim();$('question').value='';sendQuestion(q,false);};
$('voiceLang').addEventListener('change',()=>{refreshChatSession();$('chatStatus').textContent='Language changed to '+$('voiceLang').selectedOptions[0].text+'. Teacher is ready.';});
function startListening(){if(!voiceMode||voiceProcessing)return;SpeechRecognitionCtor=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SpeechRecognitionCtor){voiceMode=false;$('voiceMessage').textContent='🎙️ Start live voice conversation';$('chatStatus').textContent='Voice conversation is not supported in this browser. Try Chrome.';return;}try{speechRec=new SpeechRecognitionCtor();speechRec.lang=$('voiceLang').value;speechRec.interimResults=false;speechRec.continuous=false;speechRec.maxAlternatives=1;speechRec.onstart=()=>{$('chatStatus').textContent='Listening… speak naturally.'};speechRec.onresult=e=>{const spoken=e.results?.[0]?.[0]?.transcript||'';if(spoken){voiceProcessing=true;sendQuestion(spoken,true)}};speechRec.onerror=e=>{if(voiceMode&&e.error!=='no-speech')$('chatStatus').textContent='Microphone: '+e.error};speechRec.onend=()=>{speechRec=null;if(voiceMode&&!voiceProcessing)setTimeout(()=>startListening(),350)};speechRec.start()}catch(e){speechRec=null;if(voiceMode)setTimeout(()=>startListening(),800)}}function createLiveTeacherModel(){
 return getLiveGenerativeModel(ai,{
  model:'gemini-3.1-flash-live-preview',
  systemInstruction:teacherPrompt()+' Speak naturally and conversationally. The spoken language MUST match the selected Conversation language. For Hindi, speak fluent native Indian Hindi with accurate Hindi pronunciation and natural Indian rhythm; never use English pronunciation for Hindi words. Keep the selected speaker identity: '+(gender==='female'?'adult female voice':'adult male voice')+'. Teach interactively, listen and respond to the student, and ask short follow-up questions. Do not ask the student to type or press Send. For singing, use gentle and safe vocal guidance.',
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
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition){$('chatStatus').textContent='Voice input is not supported in this browser. Open this page in Chrome.';return;}
 voiceMode=true;voiceProcessing=true;$('voiceMessage').textContent='⏹️ Stop voice conversation';
 $('chatStatus').textContent='Preparing '+selectedLanguageName()+' teacher…';
 const intro='Hello! I am your Melody Magic music teacher. Today we will learn '+$('subject').selectedOptions[0].text+'. You can ask your question by speaking.';
 try{
  const localizedIntro=await localizeSpeechText(intro,selectedLanguageName(),$('voiceLang').value);
  if(!voiceMode)return;
  addMsg('Teacher',localizedIntro);
  read(localizedIntro,()=>{voiceProcessing=false;if(voiceMode)startListening()});
 }catch(err){
  voiceMode=false;voiceProcessing=false;$('voiceMessage').textContent='🎙️ Start live voice conversation';
  $('chatStatus').textContent='Could not prepare '+selectedLanguageName()+' voice: '+(err.message||err);
 }
}
$('voiceMessage').onclick=async()=>{if(voiceMode){
 voiceMode=false;voiceProcessing=false;try{speechRec?.stop()}catch{}
 try{await liveController?.stop()}catch{}
 await cleanupLiveAudio();
 await cleanupLiveAudio();try{await liveSession?.close()}catch{}
 liveController=null;liveSession=null;nativeSpeechRun++;window.speechSynthesis?.cancel();
 $('voiceMessage').textContent='🎙️ Start live voice conversation';$('chatStatus').textContent='Voice conversation stopped.';return;
 }beginVoiceConversation()};
window.addEventListener('beforeunload',()=>{try{speechRec?.stop()}catch{}});
}