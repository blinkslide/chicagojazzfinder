export const LETTERS='abcdefghijklmnopqrstuvwx';
const NAT={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const FLATS=[['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
export const mod=(x,n)=>((x%n)+n)%n;
export const midi=p=>12*(p.octave+1)+NAT[p.step]+p.alter;
export const noteText=p=>p.step+(p.alter===-1?'b':p.alter===1?'#':p.alter===-2?'bb':p.alter===2?'##':'')+p.octave;
export const isRest=value=>value==null||/^(?:r|rest|null|0|—|-)?$/i.test(String(value).trim());
export const seedValue=value=>isRest(value)?'R':noteText(parseNote(String(value)));
export function parseNote(s){
 const m=/^([a-gA-G])(bb|##|b|#|♭|♯)?(-?\d)$/.exec(s.trim());
 if(!m)throw Error(`“${s}” is not a pitch. Try D#3, F3, or Bb4.`);
 const p={step:m[1].toUpperCase(),alter:({'b':-1,'♭':-1,'#':1,'♯':1,'bb':-2,'##':2}[m[2]]||0),octave:Number(m[3])};
 if(midi(p)<0||midi(p)>127)throw Error('Pitches must be within MIDI range C-1 to G9.');
 return p;
}
export const factorial=n=>{let f=1n;for(let i=2;i<=n;i++)f*=BigInt(i);return f;};
export function permutation(n,rank){
 rank=BigInt(rank);if(rank<0n||rank>=factorial(n))throw Error('Permutation number is outside the available set.');
 const pool=Array.from({length:n},(_,i)=>i),out=[];
 while(pool.length){const f=factorial(pool.length-1),index=Number(rank/f);rank%=f;out.push(pool.splice(index,1)[0]);}return out;
}
export const defaultRecipe=()=>({version:1,title:'Interpreted Diminished Pattern',seed:['D#3','F3','G3','A3'],levels:[{count:4,interval:-3},{count:6,interval:2}],depth:2,rank:'0',duration:8,beats:4,beatType:4,beatGrouping:'',barsPerLine:4,durationsLinked:false,sound:'sine',articulation:'legato',tempo:112,clef:'F',chords:false,register:'range',low:'D3',high:'B4',maxLeap:10});
export function beatGroups(r){
 if(r.beatGrouping)return r.beatGrouping.split('+').map(Number);
 const n=Number(r.beats);
 if(r.beatType>=8){
  if(n>3&&n%3===0)return Array(n/3).fill(3);
  if(n===5)return [3,2];
  if(n>3&&n%2)return [...Array((n-3)/2).fill(2),3];
  if(n>3&&n%2===0)return Array(n/2).fill(2);
  return [n];
 }
 return Array(n).fill(1);
}
export function groupingOptions(r){
 const base=beatGroups({...r,beatGrouping:''}),choices=[base];
 for(let i=1;i<base.length;i++)choices.push([...base.slice(i),...base.slice(0,i)]);
 if(r.beats%2===0)choices.push(Array(r.beats/2).fill(2));
 if(r.beats%3===0)choices.push(Array(r.beats/3).fill(3));
 choices.push(Array(r.beats).fill(1));
 return [...new Set(choices.map(a=>a.join('+')))];
}
export function validate(input){
 if(!input||input.version!==1)throw Error('This is not a Kaleidoscope version 1 recipe.');
 const r={...defaultRecipe(),...input};
 if(!Array.isArray(r.seed)||r.seed.length<1||r.seed.length>24)throw Error('Use between 1 and 24 seed notes.');
 r.seed=r.seed.map(seedValue);
 if(!Array.isArray(r.levels)||r.levels.length>6)throw Error('Use up to six nested levels.');
 r.levels=r.levels.map(l=>{const count=Number(l.count),interval=Number(l.interval);if(!Number.isInteger(count)||count<1||count>128||!Number.isInteger(interval)||Math.abs(interval)>48)throw Error('Each level needs 1–128 appearances and a transposition from −48 to +48 semitones.');return {count,interval};});
 r.depth=Number(r.depth);if(!Number.isInteger(r.depth)||r.depth<0||r.depth>r.levels.length)throw Error('Choose an existing expansion level.');
 r.rank=String(r.rank);if(!/^\d+$/.test(r.rank)||BigInt(r.rank)>=factorial(r.seed.length))throw Error('Choose an available permutation.');
 if(![4,8,16].includes(Number(r.duration)))throw Error('Choose quarter, eighth, or sixteenth notes.');r.duration=Number(r.duration);
 r.durationsLinked=!!r.durationsLinked;
 r.seedDurations=r.seedDurations??r.seed.map(()=>r.duration);
 if(!Array.isArray(r.seedDurations)||r.seedDurations.length!==r.seed.length||r.seedDurations.some(d=>![4,8,16].includes(Number(d))))throw Error('Choose a duration for each seed note.');
 r.seedDurations=r.seedDurations.map(Number);
 r.beats=Number(r.beats);r.beatType=Number(r.beatType);if(!Number.isInteger(r.beats)||r.beats<1||r.beats>96||![2,4,8,16].includes(r.beatType))throw Error('Time signature needs 1–96 beats and a denominator of 2, 4, 8, or 16.');
 r.beatGrouping=String(r.beatGrouping??'').replace(/\s/g,'');
 if(r.beatGrouping&&(!/^[1-9]\d*(\+[1-9]\d*)*$/.test(r.beatGrouping)||beatGroups(r).reduce((a,b)=>a+b,0)!==r.beats))throw Error(`Beat groups must be positive numbers adding up to ${r.beats}, separated by +.`);
 r.barsPerLine=Number(r.barsPerLine);if(!Number.isInteger(r.barsPerLine)||r.barsPerLine<0||r.barsPerLine>16)throw Error('Choose Auto or 1–16 bars per line.');
 if(r.sound==='triangle')r.sound='sine';if(r.sound==='reed')r.sound='sawtooth';
 if(!['sine','sawtooth'].includes(r.sound))throw Error('Choose Sine or Saw.');
 if(!['legato','staccato'].includes(r.articulation))throw Error('Choose Legato or Staccato.');
 r.tempo=Number(r.tempo);if(!Number.isFinite(r.tempo)||r.tempo<30||r.tempo>300)throw Error('Tempo must be 30–300 BPM.');
 if(!['F','G'].includes(r.clef))throw Error('Choose bass or treble clef.');
 if(!['preserve','range','contour','smooth'].includes(r.register))throw Error('Choose a register mode.');
 const low=midi(parseNote(r.low)),high=midi(parseNote(r.high));if(low>high)throw Error('The lowest note must be below the highest note.');
 r.maxLeap=Number(r.maxLeap);if(!Number.isInteger(r.maxLeap)||r.maxLeap<1||r.maxLeap>12)throw Error('Maximum leap must be 1–12 semitones.');
 r.title=String(r.title).slice(0,120);r.chords=false;
 return r;
}
export const cellCount=r=>r.levels.slice(0,r.depth).reduce((n,l)=>n*BigInt(l.count),1n);
export function offsetAt(r,index){let result=0;index=BigInt(index);for(const l of r.levels.slice(0,r.depth)){result+=Number(index%BigInt(l.count))*l.interval;index/=BigInt(l.count);}return result;}
export function isPreset(r){return r.seed.length===4&&r.levels.length>=2&&r.levels[0].count===4&&r.levels[0].interval===-3&&r.levels[1].count===6&&r.levels[1].interval===2&&r.depth<=2;}
function shifted(p,delta,reference){
 const value=midi(p)+delta;
 if(delta===0&&!reference)return {...p};
 let step,alter;
 if(reference&&mod(midi(reference),12)===mod(value,12)){step=reference.step;alter=reference.alter;}
 else [step,alter]=FLATS[mod(value,12)];
 return {step,alter,octave:(value-NAT[step]-alter)/12-1};
}
export function rawNotes(r,preset,start=0n,count=1,rank=BigInt(r.rank)){
 const out=[],order=permutation(r.seed.length,rank),seed=r.seed.map(n=>isRest(n)?{rest:true}:parseNote(n)),total=cellCount(r);
 for(let c=0;c<count&&start+BigInt(c)<total;c++){
  const index=start+BigInt(c),delta=offsetAt(r,index),ref=isPreset(r)&&index!==0n?preset.cells[Number(index)]:null;
  const cell=seed.map((p,j)=>({...(p.rest?p:shifted(p,delta,ref?.[j])),letter:LETTERS[j],cell:String(index),rank:String(rank)}));
  order.forEach((j,k)=>out.push({...cell[j],duration:r.seedDurations?.[r.durationsLinked?j:k]??r.duration,cellStart:k===0}));
 }return out;
}
function place(n,value){const p={...n};p.octave+=(value-midi(n))/12;return p;}
export function applyRegister(notes,r){
 if(notes.some(n=>n.rest)){const pitched=applyRegister(notes.filter(n=>!n.rest),r);let i=0;return notes.map(n=>n.rest?n:pitched[i++]);}
 if(r.register==='preserve'){if(notes.some(n=>midi(n)<0||midi(n)>127))throw Error('Unrestricted transposition leaves MIDI range. Enable Fit to range or reduce the intervals.');return notes;}
 if(!notes.length)return [];
 const lo=midi(parseNote(r.low)),hi=midi(parseNote(r.high));
 // Keep each cell rigid: only its octave placement may change.
 if(r.register==='contour'){
  const out=[];
  for(let start=0;start<notes.length;){
   let end=start+1;while(end<notes.length&&notes[end].cell===notes[start].cell&&notes[end].rank===notes[start].rank)end++;
   const cell=notes.slice(start,end),values=cell.map(midi),min=Math.min(...values),max=Math.max(...values);
   let best=null;
   for(let oct=Math.ceil(-min/12);oct<=Math.floor((127-max)/12);oct++){
    const shift=oct*12,overflow=Math.max(0,lo-min-shift)+Math.max(0,max+shift-hi);
    if(!best||overflow<best.overflow||(overflow===best.overflow&&Math.abs(shift)<Math.abs(best.shift)))best={shift,overflow};
   }
   if(!best)throw Error('This cell is wider than the MIDI pitch range. Reduce its intervals.');
   out.push(...cell.map(n=>place(n,midi(n)+best.shift)));start=end;
  }
  return out;
 }
 const candidates=notes.map(n=>{const a=[];for(let p=lo;p<=hi;p++)if(mod(p,12)===mod(midi(n),12))a.push(p);if(!a.length)throw Error(`${noteText(n)} has no octave inside ${r.low}–${r.high}. Widen the range.`);return a;});
 if(r.register==='range')return notes.map((n,i)=>place(n,candidates[i].reduce((a,b)=>Math.abs(a-midi(n))<=Math.abs(b-midi(n))?a:b)));
 let states=new Map(),history=[];
 for(let i=0;i<notes.length;i++){
  const next=new Map(),back=new Map();
  for(const p of candidates[i]){
   const delta=Math.abs(p-midi(notes[i]));const local=(delta?1000000:0)+delta*100;
   if(!i){next.set(p,local);continue;}
   for(const [prev,cost] of states){if(Math.abs(p-prev)>r.maxLeap)continue;const c=cost+local+Math.abs(p-prev);if(c<(next.get(p)??Infinity)){next.set(p,c);back.set(p,prev);}}
  }
  if(!next.size)throw Error(`No octave-only solution within ${r.low}–${r.high} and a ${r.maxLeap}-semitone leap limit (near note ${i+1}). Widen the range or allow a larger leap.`);
  states=next;history.push(back);
 }
 let p=[...states.keys()].reduce((a,b)=>states.get(a)<=states.get(b)?a:b),path=[p];
 for(let i=history.length-1;i>0;i--){p=history[i].get(p);path.push(p);}path.reverse();
 return notes.map((n,i)=>place(n,path[i]));
}
export function selection(r,preset,{start=0n,count=8,passes=1,full=false}={}){
 r=validate(r);const total=cellCount(r);let notes=[];
 if(full){
  if(!Number.isInteger(passes)||passes<1||passes>128)throw Error('Export between 1 and 128 permutations at a time.');
  if(BigInt(r.rank)+BigInt(passes)>factorial(r.seed.length))throw Error('That selection runs past the final permutation.');
  if(total*BigInt(r.seed.length)*BigInt(passes)>20000n)throw Error('This export exceeds 20,000 notes. Choose fewer levels or permutations.');
  for(let p=0;p<passes;p++)notes.push(...rawNotes(r,preset,0n,Number(total),BigInt(r.rank)+BigInt(p)));
  return applyRegister(notes,r);
 }
 if(r.register==='smooth'){
  if(total*BigInt(r.seed.length)>20000n)throw Error('Smooth-register preview needs the full current pass. Collapse a level to keep it below 20,000 notes.');
  notes=applyRegister(rawNotes(r,preset,0n,Number(total)),r);
  return notes.slice(Number(start)*r.seed.length,(Number(start)+count)*r.seed.length);
 }
 return applyRegister(rawNotes(r,preset,start,count),r);
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
export function musicXML(notes,r){
 r=validate(r);
 const unit=16/r.duration,barLength=r.beats*16/r.beatType,types={1:'16th',2:'eighth',3:'eighth',4:'quarter',8:'half',16:'whole'};
 const boundaries=[];let boundary=0;for(const beats of beatGroups(r)){boundary+=beats*16/r.beatType;boundaries.push(boundary);}
 // Odd meters follow beat groups; even meters retain the midpoint rule.
 // A half-sixteenth midpoint cannot split the shortest supported duration.
 const middle=barLength/2;
 const splitBoundaries=r.beats%2 ? boundaries : [...(Number.isInteger(middle)&&middle<barLength?[middle]:[]),barLength];
 const measures=[];let group=[],used=0;
 for(const n of notes){
  const noteUnit=16/(n.duration??r.duration);let left=noteUnit;
  while(left){
   const space=Math.min(left,barLength-used,splitBoundaries.find(b=>b>used)-used),length=space===3?3:2**Math.floor(Math.log2(space));
   group.push({...n,length,tieStop:left<noteUnit,tieStart:left>length,cellStart:n.cellStart&&left===noteUnit});
   left-=length;used+=length;
   if(used===barLength){measures.push(group);group=[];used=0;}
  }
 }
 if(group.length){while(used<barLength){const length=Math.min(unit,2**Math.floor(Math.log2(barLength-used)));group.push({rest:true,length});used+=length;}measures.push(group);}
 let body='';
 measures.forEach((group,index)=>{
  const active=new Map();body+=`<measure number="${index+1}">`;
  if(r.barsPerLine&&index>0&&index%r.barsPerLine===0)body+='<print new-system="yes"/>';
  if(!index)body+=`<attributes><divisions>4</divisions><key><fifths>0</fifths></key><time><beats>${r.beats}</beats><beat-type>${r.beatType}</beat-type></time><clef><sign>${r.clef}</sign><line>${r.clef==='F'?4:2}</line></clef></attributes><direction><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${r.tempo}</per-minute></metronome></direction-type><sound tempo="${r.tempo}"/></direction>`;
  let onset=0;const beamGroups=group.map(n=>{const id=boundaries.findIndex(b=>onset<b);onset+=n.length;return id;});
  group.forEach((n,j)=>{
   if(n.cell==='0'&&n.cellStart)body+=`<direction placement="above"><direction-type><words>${esc(permutation(r.seed.length,BigInt(n.rank)).map(i=>LETTERS[i]).join(''))}</words></direction-type></direction>`;
   if(n.rest){body+=`<note><rest/><duration>${n.length}</duration><type>${types[n.length]}</type>${n.length===3?'<dot/>':''}</note>`;return;}
   const key=n.step+n.octave,show=(active.get(key)??0)!==n.alter;active.set(key,n.alter);
   let beams='';
   if(!n.tieStart&&!n.tieStop)for(let level=1;level<=(n.length===1?2:n.length===2?1:0);level++){
    const neighbor=p=>p&&!p.rest&&!p.tieStart&&!p.tieStop&&p.length===n.length;
    const prev=j>0&&neighbor(group[j-1])&&beamGroups[j-1]===beamGroups[j],next=neighbor(group[j+1])&&beamGroups[j+1]===beamGroups[j];
    if(prev||next)beams+=`<beam number="${level}">${!prev?'begin':!next?'end':'continue'}</beam>`;
   }
   const ties=[...(n.tieStop?['stop']:[]),...(n.tieStart?['start']:[])];
   body+=`<note><pitch><step>${n.step}</step>${n.alter?`<alter>${n.alter}</alter>`:''}<octave>${n.octave}</octave></pitch><duration>${n.length}</duration>${ties.map(t=>`<tie type="${t}"/>`).join('')}<type>${types[n.length]}</type>${n.length===3?'<dot/>':''}${show&&!n.tieStop?`<accidental>${({'-2':'flat-flat','-1':'flat',0:'natural',1:'sharp',2:'double-sharp'})[n.alter]}</accidental>`:''}${beams}${ties.length?`<notations>${ties.map(t=>`<tied type="${t}"/>`).join('')}</notations>`:''}</note>`;
  });if(index===measures.length-1)body+='<barline location="right"><bar-style>light-heavy</bar-style></barline>';body+='</measure>';
 });
 return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>${esc(r.title)}</work-title></work><identification><creator type="composer">Note Kaleidoscope</creator></identification><part-list><score-part id="P1"><part-name>Pattern</part-name></score-part></part-list><part id="P1">${body}</part></score-partwise>`;
}

function vlq(value){let b=[value&127];while(value>>=7)b.unshift((value&127)|128);return b;}
export function midiFile(notes,recipe){
 recipe=validate(recipe);
 let pending=0;const track=[0,255,88,4,recipe.beats,Math.log2(recipe.beatType),24,8,0,255,81,3,...[16,8,0].map(s=>(Math.round(60000000/recipe.tempo)>>s)&255)],ticks=480*4/recipe.duration;
 notes.forEach(n=>{const duration=480*4/(n.duration??recipe.duration);if(n.rest){pending+=duration;return;}track.push(...vlq(pending),144,midi(n),85,...vlq(duration),128,midi(n),0);pending=0;});track.push(...vlq(pending),255,47,0);
 return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,...[24,16,8,0].map(s=>(track.length>>s)&255),...track]);
}

export function stepPitch(text,semitones){
 if(isRest(text))return 'C4';
 const p=parseNote(text),value=midi(p)+semitones;
 if(value<0||value>127)throw Error('Pitch must stay within MIDI range C-1 to G9.');
 if(semitones%12===0)return noteText({...p,octave:p.octave+semitones/12});
 const names=text.includes('b')?['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
 return names[value%12]+(Math.floor(value/12)-1);
}

export const cellUnits=recipe=>(recipe.seedDurations??recipe.seed.map(()=>recipe.duration)).reduce((sum,d)=>sum+16/Number(d),0);
export function fitCellMeter(recipe,previousCellUnits=cellUnits(recipe)){
 const previousBarUnits=recipe.beats*16/recipe.beatType;
 const cellsPerBar=Math.max(1,Math.round(previousBarUnits/previousCellUnits));
 const units=cellUnits(recipe)*cellsPerBar;
 const beatType=units%4===0?4:units%2===0?8:16;
 return {...recipe,beats:units*beatType/16,beatType,beatGrouping:''};
}

export function stepMeterCell(recipe,step){
 const units=recipe.beats*16/recipe.beatType+step*cellUnits(recipe);
 if(units<=0)throw Error('A bar must have a positive duration.');
 const beatType=units%4===0?4:units%2===0?8:16;
 return validate({...recipe,beats:units*beatType/16,beatType,beatGrouping:''});
}
