// Verovio falls back to automatic wrapping when encoded mode has no breaks.
export function layoutBreaks(xml, recipe) {
 return !recipe.barsPerLine ? 'auto' : xml.includes('new-system="yes"') ? 'encoded' : 'none';
}

// Fill unused system slots only while engraving; these measures are removed
// from the SVG and never enter playback or the exported MusicXML.
export function prepareLayout(xml, recipe) {
 const measures=xml.match(/<measure\b[^>]*>[\s\S]*?<\/measure>/g)||[];
 const count=measures.length, slots=recipe.barsPerLine;
 if(!slots||!count||count%slots===0)return {xml,count};
 let padding='';
 for(let i=count%slots;i<slots;i++){
  const source=measures[Math.min(i,count-1)];
  padding+=source.replace(/<measure[^>]*>/,`<measure number="${count+i}">`)
   .replace(/<(print|attributes|direction|barline)\b[^>]*>[\s\S]*?<\/\1>/g,'')
   .replace(/<print\b[^>]*\/>/g,'');
 }
 return {xml:xml.replace('</part>',padding+'</part>'),count};
}
