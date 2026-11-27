import {layoutBreaks,prepareLayout} from './layout.mjs?v=16';
import {LETTERS,defaultRecipe,validate,parseNote,noteText,midi,factorial,permutation,cellCount,selection,musicXML,isPreset,midiFile,beatGroups,groupingOptions,stepPitch,seedValue,isRest,fitCellMeter,cellUnits,stepMeterCell} from './engine.mjs?v=29';
const $=id=>document.getElementById(id),KEY='note-kaleidoscope-v1';
const preset=await fetch('./preset.json').then(r=>{if(!r.ok)throw Error('Could not load the diminished preset.');return r.json();});
let recipe=validate(defaultRecipe()),offset=0n,toolkit=null,currentNotes=[],timer,renderVersion=0,audio=null,voices=[],timeouts=[],playing=false;
try{const saved=localStorage.getItem(KEY);if(saved)recipe=validate(JSON.parse(saved));if(!localStorage.getItem(KEY+'-four-bars-default')){if(recipe.barsPerLine===0)recipe.barsPerLine=4;localStorage.setItem(KEY,JSON.stringify(recipe));localStorage.setItem(KEY+'-four-bars-default','1');}}catch{$('saveStatus').textContent='Starting with the preset';}
const undoStack=[];let committedRecipe=JSON.stringify(recipe);
function message(text,success=false){$('message').hidden=!text;$('message').textContent=text;$('message').classList.toggle('success',success);}
function store(){try{localStorage.setItem(KEY,JSON.stringify(recipe));$('saveStatus').textContent='Saved on this device';}catch{$('saveStatus').textContent='Use Save recipe to keep changes';}}
function el(tag,attributes={},text=''){const e=document.createElement(tag);Object.assign(e,attributes);e.textContent=text;return e;}
function controls(){
 $('seedNotes').classList.toggle('durations-linked',recipe.durationsLinked);$('linked').setAttribute('aria-pressed',String(recipe.durationsLinked));
 $('seedNotes').replaceChildren();recipe.seed.forEach((n,i)=>{
  const box=el('div',{className:'seednote'}),label=el('span',{},LETTERS[i]),input=el('input',{value:n});input.setAttribute('aria-label',`Seed note ${LETTERS[i]}`);
  input.addEventListener('change',()=>{try{recipe.seed[i]=seedValue(input.value);input.value=recipe.seed[i];input.removeAttribute('aria-invalid');offset=0n;changed(false);}catch(e){input.value=recipe.seed[i];message(e.message);}});
  input.addEventListener('focus',()=>input.select());const remove=el('button',{title:`Remove ${LETTERS[i]}`},'×');remove.setAttribute('aria-label',`Remove note ${LETTERS[i]}`);
  remove.disabled=recipe.seed.length===1;remove.onclick=()=>{const previousUnits=cellUnits(recipe);recipe.seed.splice(i,1);recipe.seedDurations.splice(i,1);recipe.rank='0';offset=0n;recipe=fitCellMeter(recipe,previousUnits);changed();};const nudge=delta=>{try{recipe.seed[i]=stepPitch(recipe.seed[i],delta);input.value=recipe.seed[i];offset=0n;changed(false);}catch(e){message(e.message);}};
  input.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();nudge((e.key==='ArrowUp'?1:-1)*(e.shiftKey?12:1));}});
  input.title='Type a pitch, or R, 0, or blank for a rest. ↑ / ↓ changes pitch; Shift changes octave.';input.placeholder='Rest';input.setAttribute('aria-describedby','restHint');
  const down=el('button',{className:'pitch-step',title:'Lower pitch · Shift: octave'},'−'),up=el('button',{className:'pitch-step',title:'Raise pitch · Shift: octave'},'+');
  down.setAttribute('aria-label',`Lower note ${LETTERS[i]}`);up.setAttribute('aria-label',`Raise note ${LETTERS[i]}`);
  down.onclick=e=>nudge(e.shiftKey?-12:-1);up.onclick=e=>nudge(e.shiftKey?12:1);
  const pitch=el('div',{className:'pitch-controls'});pitch.append(down,input,up);
  const rhythm=el('select',{className:'seed-duration',title:recipe.durationsLinked?'Duration travels with this pitch':'Fixed rhythm position — unchanged by pitch permutations'});rhythm.setAttribute('aria-label',recipe.durationsLinked?`Duration of note ${LETTERS[i]}`:`Duration of cell position ${i+1}`);
  for(const [value,text] of [[4,'¼'],[8,'⅛'],[16,'¹⁄₁₆']])rhythm.append(el('option',{value:String(value)},text));
  rhythm.value=String(recipe.seedDurations[i]);rhythm.onchange=()=>{const previousUnits=cellUnits(recipe);recipe.seedDurations[i]=Number(rhythm.value);recipe=fitCellMeter(recipe,previousUnits);changed(false);};
  const pitchShell=el('div',{className:'pitch-shell'});pitchShell.append(label,pitch,remove);box.append(pitchShell,rhythm);$('seedNotes').append(box);
 });
 $('addNote').disabled=recipe.seed.length>=24;
 $('levels').replaceChildren();recipe.levels.forEach((l,i)=>{
  const card=el('div',{className:'level'}),head=el('div',{className:'levelheader'}),remove=el('button',{title:`Remove level ${i+1}`},'×');remove.setAttribute('aria-label',`Remove level ${i+1}`);remove.onclick=()=>{recipe.levels.splice(i,1);recipe.depth=Math.min(recipe.depth,recipe.levels.length);offset=0n;changed();};
  head.append(el('strong',{},`Level ${i+1}`),el('span',{},i?'Repeats the level inside':'Repeats the seed cell'),remove);
  const fields=el('div',{className:'two'});for(const [key,title,min,max] of [['interval','Semitones per step',-48,48],['count','Appearances',1,128]]){
   const label=el('label',{},title),input=el('input',{type:'number',value:String(l[key]),min:String(min),max:String(max)});input.setAttribute('aria-label',`Level ${i+1} ${title}`);input.onchange=()=>{const previous=recipe.levels[i][key];recipe.levels[i][key]=input.value.trim()===''?NaN:Number(input.value);try{validate(recipe);offset=0n;changed();}catch(e){recipe.levels[i][key]=previous;input.value=String(previous);message(e.message);}};label.append(input);fields.append(label);
  }card.append(head,fields);$('levels').append(card);
 });
 $('addLevel').disabled=recipe.levels.length>=6;
 for(const id of ['register','low','high','maxLeap','duration','beats','beatType','beatGrouping','barsPerLine','clef','tempo','sound','articulation'])$(id).value=recipe[id];
 updateNav();
}
function updateNav(){
 for(const [id,step] of [['lessCell',-1],['moreCell',1]]){try{stepMeterCell(recipe,step);$(id).disabled=false;}catch{$(id).disabled=true;}}
 $('beats').value=String(recipe.beats);$('beatType').value=String(recipe.beatType);
 $('duration').value=recipe.seedDurations.every(d=>d===recipe.seedDurations[0])?String(recipe.seedDurations[0]):'';
 const n=recipe.seed.length,order=permutation(n,BigInt(recipe.rank));$('orderLetters').replaceChildren(...order.map(i=>el('span',{},LETTERS[i])));
 $('rank').value=String(BigInt(recipe.rank)+1n);$('permutationTotal').textContent=`${factorial(n).toLocaleString()} orders · ${(factorial(n)*cellCount(recipe)*BigInt(recipe.seed.filter(n=>!isRest(n)).length)).toLocaleString()} notes across all`;
 $('prevOrder').disabled=recipe.rank==='0';$('nextOrder').disabled=BigInt(recipe.rank)+1n>=factorial(n);
 $('depthTabs').replaceChildren();for(let i=0;i<=recipe.levels.length;i++){
  const b=el('button',{className:recipe.depth===i?'active':''},i?`Level ${i}`:'Seed');b.setAttribute('aria-pressed',String(recipe.depth===i));b.onclick=()=>{recipe.depth=i;offset=0n;changed(false);};$('depthTabs').append(b);
 }
 const total=cellCount(recipe),notes=total*BigInt(n);$('sizeInfo').textContent=`${total.toLocaleString()} cells · ${notes.toLocaleString()} ${recipe.seed.some(isRest)?'positions':'notes'} / pass`;

 $('low').disabled=$('high').disabled=$('maxLeap').disabled=false;
 $('register').value=recipe.register;
 const opts=groupingOptions(recipe);$('groupingPreset').replaceChildren(el('option',{value:''},`Auto (${beatGroups({...recipe,beatGrouping:''}).join('+')})`),...opts.map(v=>el('option',{value:v},v)),el('option',{value:'custom'},'Custom…'));
 $('groupingPreset').value=recipe.beatGrouping?(opts.includes(recipe.beatGrouping)?recipe.beatGrouping:'custom'):'';
 $('customGroupingLabel').hidden=$('groupingPreset').value!=='custom';$('beatGrouping').value=recipe.beatGrouping;
 $('meterStatus').textContent=`${recipe.beats}/${recipe.beatType} (${beatGroups(recipe).join('+')}) · quarter note = ${recipe.tempo}`;
 $('rangeStatus').textContent=recipe.register==='preserve'?'Range OFF — pitches are unrestricted':`Range ${recipe.low}–${recipe.high}${recipe.register==='contour'?' (preferred; expands to preserve contour)':recipe.register==='smooth'?` · leap limit ${recipe.maxLeap} semitones`:''}`;
}
function changed(rebuild=true){
 stop();try{recipe=validate(recipe);const next=JSON.stringify(recipe);if(next!==committedRecipe){undoStack.push(committedRecipe);if(undoStack.length>100)undoStack.shift();committedRecipe=next;}$('undo').disabled=!undoStack.length;store();if(rebuild)controls();else updateNav();message('');clearTimeout(timer);render();}catch(e){message(e.message);}
}
function windowSize(){return Math.min(48,Math.max(1,Math.floor(192/recipe.seed.length)));}
function svgClean(svg){return svg.replaceAll('aug9(9)','aug9');}
function renderPages(engraver,count){
 const holder=document.createElement('div');
 for(let p=1;p<=engraver.getPageCount();p++)holder.insertAdjacentHTML('beforeend',svgClean(engraver.renderToSVG(p)));
 [...holder.querySelectorAll('.measure')].slice(count).forEach(m=>m.remove());
 return holder.innerHTML;
}
async function render(){
 const version=++renderVersion;
 try{
  const total=cellCount(recipe);if(offset>=total)offset=0n;
  currentNotes=selection(recipe,preset,{start:offset,count:windowSize()});
  $('play').disabled=false;$('exportXml').disabled=false;$('exportMidi').disabled=false;$('printScore').disabled=false;
  const cells=Math.ceil(currentNotes.length/recipe.seed.length);$('windowInfo').textContent=`Cells ${(offset+1n).toLocaleString()}–${(offset+BigInt(cells)).toLocaleString()} · order ${permutation(recipe.seed.length,BigInt(recipe.rank)).map(i=>LETTERS[i]).join('')}`;
  $('pageInfo').textContent=`${offset/BigInt(windowSize())+1n} / ${(total+BigInt(windowSize())-1n)/BigInt(windowSize())}`;
  $('prevWindow').disabled=offset===0n;$('nextWindow').disabled=offset+BigInt(windowSize())>=total;
  const sounding=currentNotes.filter(n=>!n.rest),pitches=sounding.map(midi),maxLeap=Math.max(0,...pitches.slice(1).map((p,i)=>Math.abs(p-pitches[i])));
  $('previewStats').textContent=sounding.length?`${sounding.length} notes${currentNotes.length>sounding.length?` · ${currentNotes.length-sounding.length} rests`:''} · ${noteText(sounding[pitches.indexOf(Math.min(...pitches))])}–${noteText(sounding[pitches.indexOf(Math.max(...pitches))])} · largest leap ${maxLeap} semitones`:`${currentNotes.length} rests`;
  $('exportInfo').textContent='Your recipe stays editable. Export is limited to 20,000 notes per file.';
  if(!toolkit)return;
  const layout=prepareLayout(musicXML(currentNotes,recipe),recipe),xml=layout.xml;
  toolkit.setOptions({pageWidth:Math.max(1000,Math.round($('notation').clientWidth*2.2)),pageHeight:6000,scale:40,adjustPageHeight:true,header:'none',footer:'none',breaks:layoutBreaks(xml,recipe),pageMarginTop:35,pageMarginBottom:35,pageMarginLeft:40,pageMarginRight:40,minLastJustification:recipe.barsPerLine?0:0.8});
  if(!toolkit.loadData(xml))throw Error('The notation engine could not engrave this selection.');
  const svg=renderPages(toolkit,layout.count);
  if(version===renderVersion)$('notation').innerHTML=svg;
 }catch(e){currentNotes=[];message(e.message);$('notation').replaceChildren(el('div',{className:'loading'},'Adjust the rules to continue.'));for(const id of ['play','exportXml','exportMidi','printScore'])$(id).disabled=true;}
}
function stop(){timeouts.forEach(clearTimeout);timeouts=[];for(const v of voices)try{v.stop();}catch{}voices=[];playing=false;$('play').textContent='▶ Play';$('play').classList.remove('playing');}
async function play(){
 if(playing){stop();return;}if(!currentNotes.length)return;
 try{audio??=new AudioContext();await audio.resume();let elapsed=0;const start=audio.currentTime+.05;playing=true;$('play').textContent='■ Stop';$('play').classList.add('playing');
 currentNotes.forEach((n,i)=>{const at=start+elapsed,duration=60/recipe.tempo*4/(n.duration??recipe.duration);elapsed+=duration;if(n.rest)return;const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type=recipe.sound;oscillator.frequency.value=440*2**((midi(n)-69)/12);const legato=recipe.articulation==='legato',length=legato?duration+(currentNotes[i+1]&&!currentNotes[i+1].rest?.015:0):duration*.45,release=Math.min(.02,length*.2),attack=Math.min(.008,length*.15),level=recipe.sound==='sawtooth'?.09:.18;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+attack);gain.gain.setValueAtTime(level,at+length-release);gain.gain.linearRampToValueAtTime(0,at+length);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(at);oscillator.stop(at+length+.005);voices.push(oscillator);});timeouts.push(setTimeout(stop,(elapsed+.1)*1000));
 }catch(e){message(`Playback unavailable: ${e.message}`);stop();}
}
function download(data,type,name){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function exportNotes(){const scope=$('exportScope').value;return scope==='preview'?selection(recipe,preset,{start:offset,count:windowSize()}):selection(recipe,preset,{full:true,passes:scope==='batch'?Number($('passes').value):1});}
function stem(){return 'kaleidoscope-'+permutation(recipe.seed.length,BigInt(recipe.rank)).map(i=>LETTERS[i]).join('');}
function exportXML(){try{const notes=exportNotes();download(musicXML(notes,recipe),'application/vnd.recordare.musicxml+xml',stem()+'.musicxml');message(`Exported ${notes.length} notes. Open the MusicXML file in Dorico.`,true);}catch(e){message(e.message);}}
async function print(){
 try{
  if(!toolkit)throw Error('The notation engine is still loading.');const notes=exportNotes();
  document.body.classList.add('busy');await new Promise(r=>setTimeout(r,25));
  const layout=prepareLayout(musicXML(notes,recipe),recipe),xml=layout.xml;
  const printkit=new verovio.toolkit();printkit.setOptions({pageWidth:2100,pageHeight:2970,scale:40,header:'auto',footer:'auto',breaks:recipe.barsPerLine?'line':'auto',minLastJustification:recipe.barsPerLine?0:0.8});
  if(!printkit.loadData(xml))throw Error('Could not prepare the print score.');
  const html=renderPages(printkit,layout.count);$('printArea').innerHTML=html;printkit.destroy?.();
  await new Promise(r=>setTimeout(r,100));window.print();
 }catch(e){message(e.message);}finally{document.body.classList.remove('busy');}
}
for(const [id,step] of [['lessCell',-1],['moreCell',1]])$(id).onclick=()=>{try{recipe=stepMeterCell(recipe,step);changed(false);}catch(e){message(e.message);}};
$('undo').onclick=()=>{
 if(!undoStack.length)return;stop();recipe=validate(JSON.parse(undoStack.pop()));committedRecipe=JSON.stringify(recipe);offset=0n;
 $('undo').disabled=!undoStack.length;store();controls();message('');clearTimeout(timer);render();
};
document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey&&!event.target.closest('input,textarea,[contenteditable="true"]')){event.preventDefault();$('undo').click();}
});
for(const [id,side] of [['toggleLeft','left'],['toggleRight','right']]){
 const key=KEY+'-hide-'+side;let hidden=false;try{hidden=localStorage.getItem(key)==='true';}catch{}
 const update=()=>{document.body.classList.toggle('hide-'+side,hidden);$(id).textContent=`${hidden?'Show':'Hide'} ${side} panel`;$(id).setAttribute('aria-expanded',String(!hidden));};
 $(id).onclick=()=>{hidden=!hidden;try{localStorage.setItem(key,String(hidden));}catch{}update();};update();
}
$('linked').onclick=()=>{recipe.durationsLinked=!recipe.durationsLinked;changed();};
$('clearSeed').onclick=()=>{recipe.seed=['R'];recipe.seedDurations=[8];recipe.duration=8;recipe.rank='0';offset=0n;changed();const input=$('seedNotes').querySelector('input');input.value='';input.focus();};
$('clearLevels').onclick=()=>{recipe.levels=[];recipe.depth=0;offset=0n;changed();};
$('addNote').onclick=()=>{const previousUnits=cellUnits(recipe);recipe.seed.push(recipe.seed.at(-1));recipe.seedDurations.push(recipe.seedDurations.at(-1));recipe.rank='0';offset=0n;recipe=fitCellMeter(recipe,previousUnits);changed();};
$('addLevel').onclick=()=>{recipe.levels.push({count:2,interval:5});recipe.depth=recipe.levels.length;offset=0n;changed();};
$('resetPreset').onclick=()=>{recipe=defaultRecipe();offset=0n;changed();};
$('prevOrder').onclick=()=>{recipe.rank=String(BigInt(recipe.rank)-1n);changed(false);};$('nextOrder').onclick=()=>{recipe.rank=String(BigInt(recipe.rank)+1n);changed(false);};
$('rank').onchange=()=>{try{const text=$('rank').value.trim();if(!/^\d+$/.test(text))throw Error('Enter a whole permutation number.');const rank=BigInt(text)-1n;permutation(recipe.seed.length,rank);recipe.rank=String(rank);changed(false);}catch(e){$('rank').value=String(BigInt(recipe.rank)+1n);message(e.message);}};
$('randomOrder').onclick=()=>{const total=factorial(recipe.seed.length),bytes=new Uint32Array(4);crypto.getRandomValues(bytes);let n=0n;bytes.forEach(x=>n=(n<<32n)+BigInt(x));recipe.rank=String(n%total);changed(false);};
for(const id of ['register','low','high','maxLeap','duration','beats','beatType','beatGrouping','barsPerLine','clef','tempo','sound','articulation'])$(id).onchange=()=>{
 const candidate={...recipe,[id]:$(id).value};
 if(id==='duration'){candidate.seedDurations=recipe.seed.map(()=>Number(candidate.duration));Object.assign(candidate,fitCellMeter(candidate,cellUnits(recipe)));}
 if(id==='beats'||id==='beatType')candidate.beatGrouping='';
 if((id==='low'||id==='high')&&recipe.register==='preserve')candidate.register='range';
 if(id==='maxLeap')candidate.register='smooth';
 try{recipe=validate(candidate);$(id).value=recipe[id];changed(id==='duration');}catch(e){$(id).value=recipe[id];message(e.message);}
};
$('prevWindow').onclick=()=>{stop();offset-=BigInt(windowSize());render();};$('nextWindow').onclick=()=>{stop();offset+=BigInt(windowSize());render();};
$('play').onclick=play;$('exportXml').onclick=exportXML;$('exportMidi').onclick=()=>{try{const notes=exportNotes();download(midiFile(notes,recipe),'audio/midi',stem()+'.mid');message(`Exported ${notes.length} melody notes as MIDI.`,true);}catch(e){message(e.message);}};
$('exportScope').onchange=()=>{$('passesLabel').hidden=$('exportScope').value!=='batch';};$('printScore').onclick=print;
$('saveProject').onclick=()=>download(JSON.stringify(recipe,null,2),'application/json','kaleidoscope-recipe.json');$('loadProject').onclick=()=>$('projectFile').click();
$('projectFile').onchange=async()=>{try{const f=$('projectFile').files[0];if(!f)return;if(f.size>100000)throw Error('Recipe files must be under 100 KB.');const loaded=validate(JSON.parse(await f.text()));recipe=loaded;offset=0n;changed();}catch(e){message(`Could not open recipe: ${e.message}`);}finally{$('projectFile').value='';}};
$('importXml').onclick=()=>$('xmlFile').click();
$('xmlFile').onchange=async()=>{
 try{
  const f=$('xmlFile').files[0];if(!f)return;if(f.size>5000000)throw Error('Import an uncompressed MusicXML file under 5 MB.');
  const doc=new DOMParser().parseFromString(await f.text(),'application/xml');if(doc.querySelector('parsererror'))throw Error('The file is not valid XML.');
  const part=doc.querySelector('part');if(!part)throw Error('Use a score-partwise MusicXML file.');
  const count=recipe.seed.length,found=[];for(const n of part.querySelectorAll('note')){if(n.querySelector('chord'))throw Error('Import a single-note melody, not chords.');const p=n.querySelector('pitch');if(!p)continue;found.push(noteText({step:p.querySelector('step')?.textContent,alter:Number(p.querySelector('alter')?.textContent||0),octave:Number(p.querySelector('octave')?.textContent)}));if(found.length===count)break;}
  if(!found.length)throw Error('No pitched notes were found.');const previousUnits=cellUnits(recipe);recipe=validate({...recipe,seed:found,seedDurations:found.map(()=>recipe.duration),rank:'0'});recipe=fitCellMeter(recipe,previousUnits);offset=0n;changed();message(`Imported the first ${found.length} pitches as the seed. Seed length determines how many notes are imported; rhythm uses the Note length setting.`,true);
 }catch(e){message(e.message);}finally{$('xmlFile').value='';}
};
for(let beats=33;beats<=96;beats++)$('beats').append(el('option',{value:String(beats)},String(beats)));
controls();render();
try{
 await Promise.race([window.verovioReady,new Promise((_,reject)=>setTimeout(()=>reject(Error('Notation did not finish loading. Reload to retry; MusicXML export remains available.')),25000))]);
 toolkit=new verovio.toolkit();render();
}catch(e){message(e.message);}

let scoreWidth=0;new ResizeObserver(entries=>{const width=Math.round(entries[0].contentRect.width);if(width!==scoreWidth){scoreWidth=width;clearTimeout(timer);timer=setTimeout(render,150);}}).observe($('notation'));

for(const [id,panel] of [['showControls','controls'],['showSettings','settings'],['showOutput','output']])$(id).onclick=()=>{document.body.dataset.panel=panel;for(const [button,value] of [['showControls','controls'],['showSettings','settings'],['showOutput','output']])$(button).setAttribute('aria-pressed',String(panel===value));};

$('groupingPreset').onchange=()=>{const value=$('groupingPreset').value;if(value==='custom'){$('customGroupingLabel').hidden=false;$('beatGrouping').focus();return;}recipe=validate({...recipe,beatGrouping:value});changed(false);};
