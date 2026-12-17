import { mkdirSync, writeFileSync } from 'node:fs';
import { CHAPTERS } from '../js/chapters/index.js';
import { layout, plain } from '../js/engine/timing.js';

const film = layout(CHAPTERS);
const ms = t => Math.round(t * 1000);
const voice = 'Charon';
const notes = [
  ['חישוף', 'חִישּׂוּף, בשי״ן שמאלית'], ['דחפור', 'דַּחְפּוֹר'], ['יעה אופני', 'יָעֶה אוֹפַנִּי'],
  ['שופל', 'שׁוֹפֶל, דגש קולי בהברה הראשונה'], ['מחפר', 'מַחְפֵּר'], ['מכבש', 'מַכְבֵּשׁ'],
  ['כלונסאות', 'כְּלוֹנְסָאוֹת'], ['כלונס', 'כְּלוֹנָס'], ['טפסנות', 'טַפְסָנוּת'], ['אשפרה', 'אַשְׁפָּרָה'],
  ['ממ״ד', 'מָמָד, כמילה אחת ולא כשמות אותיות'], ['טיט', 'טִיט'], ['טיח', 'טִיחַ'],
  ['רובה', 'רוֹבָּה, חומר למילוי המישקים'], ['פיגום', 'פִּגּוּם'], ['ביטומן', 'בִּיטוּמֶן'],
  ['מוני המים', 'מוֹנֵי הַמַּיִם'], ['אכלוס', 'אִכְלוּס'],
];
const chapters = film.chapters.map(ch => {
  const sentences = [];
  let parts = [];
  function flush() {
    if (!parts.length) return;
    const id = `${String(ch.index).padStart(2,'0')}-${ch.id}-${String(sentences.length + 1).padStart(3,'0')}`;
    const text = parts.map(p => p.text).join(' ');
    // Plaster has a prefixed form, but the letters also occur inside "carpet".
    const plaster = /(?:^|[^\p{L}\p{M}])ב?טיח(?![\p{L}\p{M}])/u;
    const pronunciation = notes.filter(([word]) => word === 'טיח' ? plaster.test(text) : text.includes(word))
      .filter(([word]) => word !== 'כלונס' || text.replaceAll('כלונסאות','').includes(word));
    sentences.push({ id, file: `${id}.wav`, text, parts, pronunciation });
    parts = [];
  }
  for (const cue of film.cues.filter(c => c.chapter === ch.index)) {
    const words = plain(cue.text).trim();
    const units = words.match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|$)/gu)?.map(s => s.trim()).filter(Boolean) || [];
    if (units.join(' ') !== words.replace(/\s+/g,' ')) throw Error(`Unmapped punctuation: ${cue.id}`);
    for (const unit of units) {
      parts.push({ cue:cue.id, startMs:ms(cue.t0), endMs:ms(cue.t1), text:unit });
      if (/[.!?…]$/u.test(unit)) flush();
    }
  }
  flush();
  return { chapter: ch.index, id: ch.id, title: ch.title, sentences };
});
const expected = film.cues.map(c => plain(c.text)).join(' ').replace(/\s+/g,' ').trim();
const actual = chapters.flatMap(ch => ch.sentences.map(s=>s.text)).join(' ');
if (actual !== expected) throw Error('Narration does not reproduce the complete subtitle track.');
const out = 'narration';
mkdirSync(out,{recursive:true});
writeFileSync(`${out}/plan.json`, JSON.stringify({ voice, durationMs:ms(film.total), chapters }, null, 2)+'\n');

const guide = `# הוראות הקראה: איך בונים בניין

**קול:** Charon, קול גברי אחד לכל הסרט. עברית ישראלית טבעית. קריין מסביר לצופה מה הוא רואה, בעוצמת דיבור רגילה, בקצב נינוח וברור ובאותו גוון לאורך הסרט.

קרא רק את הטקסט של כל משפט, במילים המדויקות ובאותו סדר. אל תקרא שמות קבצים, זמנים או הערות. אל תוסיף מילות מעבר, חזרות, מוזיקה או אפקטים. אל תלחש ואל תעצור לשם הדרמה. אין צורך במשיכת הברות, בהתלהבות או בקול של פרסומת. בשאלה יש רק עלייה קלה וטבעית; בהגדרה או בניגוד אפשר להטעים קלות את המילה החשובה. גם כשהבנייה מסתיימת, מספיק שינוי קטן וחם בטון.

הפק קובץ אחד לכל משפט, במונו, WAV PCM 16-bit, בתדר 24 kHz. את צירופי ההגייה שלהלן יש להחיל בתוך המשפט ולא להקריא בנפרד. משפט שחוצה שתי כתוביות מוקלט כמשפט אחד, בלי עצירה מלאכותית בנקודת המעבר. בשילוב בסרט יש ליישר את חלקי המשפט לזמני הכתוביות, תוך השארת ההפסקות המתוכננות באנימציה. שמור את זמן הסרט; אל תאיץ את הקריאה כדי לפצות על שגיאה.

טקסטים על שלטים וממשק, שמות פרקים ותוויות בתוך האיור אינם קריינות נוספת; הטקסט להקראה הוא ערוץ הכתוביות בלבד.
`;
const ts = val => `${String(Math.floor(val/60000)).padStart(2,'0')}:${(val%60000/1000).toFixed(3).padStart(6,'0')}`;
const rows=chapters.map(ch=>`## ${String(ch.chapter).padStart(2,'0')}. ${ch.title}\n\n`+ch.sentences.map(s =>
  `- \`${s.file}\` (${s.parts.map(p=>`${ts(p.startMs)}–${ts(p.endMs)}`).join(', ')}): ${s.text}`+
  (s.pronunciation.length?'\n  הגייה: '+s.pronunciation.map(([w,n])=>`${w}: ${n}`).join('; '):'')).join('\n')).join('\n\n');
writeFileSync(`${out}/gemini-reading-guide.md`,guide+'\n'+rows+'\n');
console.log(`${chapters.length} chapters, ${film.cues.length} cues, ${chapters.flatMap(ch=>ch.sentences).length} sentences`);
