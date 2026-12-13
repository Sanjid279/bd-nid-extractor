"use strict";

const $ = (id) => document.getElementById(id);
const inputText = $("inputText");
const resultCard = $("resultCard");
const emptyState = $("emptyState");
const resultList = $("resultList");
const statusText = $("status");
const copyAllBtn = $("copyAllBtn");

const selfFields = [
  {key:"dob",label:"Date of Birth"},
  {key:"nid",label:"NID No"},
  {key:"nameEn",label:"Name EN"},
  {key:"nameBn",label:"Name BN"},
  {key:"motherEn",label:"Mother EN"},
  {key:"motherBn",label:"Mother BN"},
  {key:"fatherEn",label:"Father EN"},
  {key:"fatherBn",label:"Father BN"}
];
const selfGroups = [
  {title:"Personal Information",keys:["dob","nid","nameEn","nameBn"]},
  {title:"Parents Information",keys:["motherEn","motherBn","fatherEn","fatherBn"]}
];
const otherFields = [
  {key:"nid",label:"NID Number"},
  {key:"dob",label:"Date of Birth"},
  {key:"motherBn",label:"Mother Name (Bangla)"},
  {key:"fatherBn",label:"Father Name (Bangla)"},
  {key:"nameEn",label:"Name (English)"},
  {key:"nameBn",label:"Name (Bangla)"}
];
const birthFields = [
  {key:"nid",label:"Birth Registration Number"},
  {key:"dob",label:"Date of Birth"},
  {key:"motherBn",label:"Mother Name (Bangla)"},
  {key:"fatherBn",label:"Father Name (Bangla)"},
  {key:"nameEn",label:"Name (English)"},
  {key:"nameBn",label:"Name (Bangla)"}
];

let latestData = null;
let latestFields = selfFields;
let latestGroups = selfGroups;

const bnDigits = "০১২৩৪৫৬৭৮৯";
const arDigits = "٠١٢٣٤٥٦٧٨٩";
function digits(value){
  return String(value ?? "")
    .replace(/[০-৯]/g, d => String(bnDigits.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(arDigits.indexOf(d)));
}
function cleanLine(s){return String(s ?? "").normalize("NFC").replace(/\u09CD(?=[\u09BE-\u09CC])/g,"").replace(/\u200c|\u200d/g,"").replace(/\s+/g," ").trim();}
function hasBangla(s){return /[\u0980-\u09FF]/.test(s);}
function isLabel(s){
  const t=cleanLine(s).replace(/[：ঃ:–—-]+$/,"").trim().toLowerCase();
  return !t || /^(?:নাম|পিতা|পিতার নাম|মাতা|মাতার নাম|father|father name|father's name|mother|mother name|mother's name|name|জন্ম তারিখ|জন্মতারিখ|date of birth|dob|birth registration number|জন্ম নিবন্ধন নম্বর|সিতার নাম|সিভার জন্ম নিবন্ধন নম্বর|পিতার জাতীয় পরিচয়পত্র নম্বর|পিতার জাতীয় পরিচয়পত্র নম্বর|মাতার জাতীয় পরিচয়পত্র নম্বর|মাতার জাতীয় পরিচয়পত্র নম্বর|মাতার জন্ম নিবন্ধন নম্বর|পিতার জন্ম নিবন্ধন নম্বর|জাতীয় পরিচয়পত্র নম্বর|জাতীয় পরিচয়পত্র নম্বর|জাতীয়তা|জাতীয়তা|nationality|sex|লিঙ্গ|জন্মস্থান|জন্ম স্থান|স্থায়ী ঠিকানা|স্থায়ী ঠিকানা|permanent address|present address|in word|কথায়|কথায়|নিবন্ধনের তারিখ|date of registration|date of issuance|সনদ প্রদানের তারিখ|সনদ ইস্যুর তারিখ)$/i.test(t);
}
function emptyData(){return {dob:"",nid:"",nameEn:"",nameBn:"",motherEn:"",motherBn:"",fatherEn:"",fatherBn:"",warnings:[]};}

const words = {
 "মোঃ":"MD","মো:":"MD","মো.":"MD","মোহাম্মদ":"MOHAMMAD","মোসাঃ":"MST","মোসা:":"MST","মোসা":"MST",
 "মোছাঃ":"MST","মোছা:":"MST","মোছা":"MST","মোছাঃ":"MST",
 "ফারদিন":"FARDIN","ফারদীন":"FARDIN","করম":"KOROM","ইব্রাহীম":"IBRAHIM","ইব্রাহিম":"IBRAHIM",
 "ঝর্না":"JHORNA","ঝর্ণা":"JHORNA","রিনা":"RINA","রীনা":"RINA","পারভীন":"PARVIN","পারভিন":"PARVIN",
 "সুলতানা":"SULTANA","আলী":"ALI","মতবর":"MOTOBOR","হালিমা":"HALIMA","আক্তার":"AKTER","আখতার":"AKHTAR",
 "খাতুন":"KHATUN","বেগম":"BEGUM","মিয়া":"MIA","মিয়া":"MIA","রহিম":"ROHIM","রহিমা":"ROHIMA",
 "নাজমা":"NAZMA","আয়েশা":"AYESHA","আয়েশা":"AYESHA","খান":"KHAN","ইসলাম":"ISLAM",
 "হোসেন":"HOSSAIN","হোসাইন":"HOSSAIN","উদ্দিন":"UDDIN","আহমেদ":"AHMED","আহমদ":"AHMAD",
 "আব্দুল":"ABDUL","আবদুল":"ABDUL","মোস্তফা":"MOSTOFA","নূর":"NOOR","নুর":"NUR","লিপি":"LIPI",
 "আক্কাছ":"AKKAS","আক্কাস":"AKKAS","রাবেয়া":"RABEYA","রাবেয়া":"RABEYA","তালহা":"TALHA",
 "মিশকাত":"MISHKAT","মজিবর":"MOJIBOR","রহমান":"RAHMAN","সালমা":"SALMA","আমেনা":"AMENA",
 "সাওদা":"SAUDA","সোহেল":"SOHEL","আরমান":"ARMAN","মাছুম":"MASHUM","লাভলী":"LOVELY",
 "মারিয়া":"MARIA","মারিয়া":"MARIA","জান্নাতুল":"JANNATUL","তাসলিমা":"TASLIMA","রজু":"ROJU"
};
const consonants={"ক":"K","খ":"KH","গ":"G","ঘ":"GH","ঙ":"NG","চ":"CH","ছ":"CHH","জ":"J","ঝ":"JH","ঞ":"N","ট":"T","ঠ":"TH","ড":"D","ঢ":"DH","ণ":"N","ত":"T","থ":"TH","দ":"D","ধ":"DH","ন":"N","প":"P","ফ":"F","ব":"B","ভ":"BH","ম":"M","য":"J","র":"R","ল":"L","শ":"SH","ষ":"SH","স":"S","হ":"H","ড়":"R","ঢ়":"RH","য়":"Y"};
const vowels={"অ":"O","আ":"A","ই":"I","ঈ":"I","উ":"U","ঊ":"U","ঋ":"RI","এ":"E","ঐ":"OI","ও":"O","ঔ":"OU"};
const signs={"া":"A","ি":"I","ী":"I","ু":"U","ূ":"U","ৃ":"RI","ে":"E","ৈ":"OI","ো":"O","ৌ":"OU"};
const wordsNFC={};
for(const k of Object.keys(words)) wordsNFC[k.normalize("NFC")]=words[k];
wordsNFC["মো"]="MD";
function lookupWord(w){
  if(wordsNFC[w]) return wordsNFC[w];
  const t=w.replace(/[।,;:()[\]]+$/g,"").replace(/^[।,;:()[\]]+/g,"");
  if(wordsNFC[t]) return wordsNFC[t];
  const t2=t.replace(/[.:ঃ]+$/g,"");
  return wordsNFC[t2]||"";
}
function transliterateWord(word){
  const raw=word.normalize("NFC");
  const hit=lookupWord(raw);
  if(hit) return hit;
  const w=raw.replace(/[।,;:()[\]]/g,"")
    .replace(/\u09DC/g,"\u09A1\u09BC").replace(/\u09DD/g,"\u09A2\u09BC").replace(/\u09DF/g,"\u09AF\u09BC");
  let out="";const chars=[...w];
  for(let i=0;i<chars.length;i++){
    const c=chars[i];
    if(consonants[c]){
      let base=consonants[c];
      if(chars[i+1]==="়"){base=({"ড":"R","ঢ":"RH","য":"Y"})[c]||base;i++;}
      out+=base;
      const nn=chars[i+1];
      if(signs[nn]){out+=signs[nn];i++;}
      else if(nn==="্"){i++;}
      else if(nn&&consonants[nn]) out+="O";
    }else if(vowels[c]) out+=vowels[c];
    else if(c==="ং") out+="NG";
    else if(c==="ঃ") out+="H";
    else if(c==="ঁ") out+="N";
  }
  return out;
}
function transliterate(s){
  return cleanLine(s).split(/\s+/).map(transliterateWord).filter(Boolean).join(" ").toUpperCase();
}
function normalizeEnglish(s){return cleanLine(s).toUpperCase().replace(/[^A-Z]/g,"");}
function skeleton(s){
  return normalizeEnglish(s).replace(/PH/g,"F").replace(/Z/g,"J").replace(/Q/g,"K").replace(/W/g,"B")
    .replace(/[AEIOUYH]/g,"").replace(/(.)\1+/g,"$1");
}
function editDistance(a,b){
  const m=a.length,n=b.length;if(!m)return n;if(!n)return m;
  let prev=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=m;i++){
    const cur=[i];
    for(let j=1;j<=n;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    prev=cur;
  }
  return prev[n];
}
// An OCR English name is accepted only if it clearly corresponds to the Bangla name.
// Official spellings differ from our transliteration, so compare consonant skeletons loosely.
function namesMatch(en,bn){
  if(!en||!bn) return false;
  const a=normalizeEnglish(en),b=normalizeEnglish(transliterate(bn));
  if(a===b) return true;
  const sa=skeleton(en),sb=skeleton(transliterate(bn));
  if(!sa||!sb) return false;
  if(sa===sb) return true;
  return 1-editDistance(sa,sb)/Math.max(sa.length,sb.length)>=0.75;
}
function parseDate(s){
  const t=digits(cleanLine(s)).replace(/^[:：]\s*/,"");
  const months={jan:"01",january:"01",feb:"02",february:"02",mar:"03",march:"03",apr:"04",april:"04",may:"05",jun:"06",june:"06",jul:"07",july:"07",aug:"08",august:"08",sep:"09",sept:"09",september:"09",oct:"10",october:"10",nov:"11",november:"11",dec:"12",december:"12"};
  let m=t.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i);
  if(m&&months[m[2].toLowerCase()]) return `${m[1].padStart(2,"0")}/${months[m[2].toLowerCase()]}/${m[3]}`;
  m=t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if(m) return validDate(+m[3],+m[2],+m[1]);
  m=t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if(m) return validDate(+m[1],+m[2],+m[3]);
  return "";
}
function validDate(d,m,y){
  if(y<1800||y>2200||m<1||m>12||d<1||d>31) return "";
  const dt=new Date(Date.UTC(y,m-1,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d) return "";
  return `${String(d).padStart(2,"0")}/${String(m).padStart(2,"0")}/${y}`;
}
const bnNumbers={"এক":1,"একই":1,"দুই":2,"তিন":3,"চার":4,"পাঁচ":5,"ছয়":6,"ছয়":6,"সাত":7,"আট":8,"নয়":9,"নয়":9,"দশ":10,"এগারো":11,"বারো":12,"তেরো":13,"চৌদ্দ":14,"পনের":15,"পনেরো":15,"ষোল":16,"সতের":17,"সতেরো":17,"আঠারো":18,"উনিশ":19,"বিশ":20,"একুশ":21,"বাইশ":22,"তেইশ":23,"চব্বিশ":24,"পঁচিশ":25,"ছাব্বিশ":26,"সাতাশ":27,"আটাশ":28,"উনত্রিশ":29,"ঊনত্রিশ":29,"ত্রিশ":30,"একত্রিশ":31};
const bnMonths={"জানুয়ারি":1,"জানুয়ারি":1,"ফেব্রুয়ারি":2,"ফেব্রুয়ারি":2,"মার্চ":3,"এপ্রিল":4,"মে":5,"জুন":6,"জুলাই":7,"আগস্ট":8,"সেপ্টেম্বর":9,"অক্টোবর":10,"নভেম্বর":11,"ডিসেম্বর":12};
const bnTens={"বিশ":20,"ত্রিশ":30,"চল্লিশ":40,"পঞ্চাশ":50,"ষাট":60,"সত্তর":70,"আশি":80,"নব্বই":90};
const bnYearUnits={"এক":1,"দুই":2,"তিন":3,"চার":4,"পাঁচ":5,"ছয়":6,"সাত":7,"আট":8,"নয়":9,
 "দশ":10,"এগারো":11,"বারো":12,"তেরো":13,"চৌদ্দ":14,"পনেরো":15,"পনের":15,"ষোল":16,"সতেরো":17,"সতের":17,"আঠারো":18,"আঠার":18,"উনিশ":19,"ঊনিশ":19,
 "বিশ":20,"একুশ":21,"বাইশ":22,"তেইশ":23,"চব্বিশ":24,"পঁচিশ":25,"ছাব্বিশ":26,"সাতাশ":27,"আটাশ":28,"ঊনত্রিশ":29,"উনত্রিশ":29,
 "ত্রিশ":30,"একত্রিশ":31,"বত্রিশ":32,"তেত্রিশ":33,"চৌত্রিশ":34,"পঁয়ত্রিশ":35,"ছত্রিশ":36,"সাঁইত্রিশ":37,"আটত্রিশ":38,"ঊনচল্লিশ":39,"উনচল্লিশ":39,
 "চল্লিশ":40,"একচল্লিশ":41,"বিয়াল্লিশ":42,"তেতাল্লিশ":43,"চুয়াল্লিশ":44,"পঁয়তাল্লিশ":45,"ছেচল্লিশ":46,"সাতচল্লিশ":47,"আটচল্লিশ":48,"ঊনপঞ্চাশ":49,"উনপঞ্চাশ":49,
 "পঞ্চাশ":50,"একান্ন":51,"বাহান্ন":52,"তিপ্পান্ন":53,"চুয়ান্ন":54,"পঞ্চান্ন":55,"ছাপ্পান্ন":56,"সাতান্ন":57,"আটান্ন":58,"ঊনষাট":59,"উনষাট":59,
 "ষাট":60,"একষট্টি":61,"বাষট্টি":62,"তেষট্টি":63,"চৌষট্টি":64,"পঁয়ষট্টি":65,"ছেষট্টি":66,"সাতষট্টি":67,"আটষট্টি":68,"ঊনসত্তর":69,"উনসত্তর":69,
 "সত্তর":70,"একাত্তর":71,"বাহাত্তর":72,"তিয়াত্তর":73,"চুয়াত্তর":74,"পঁচাত্তর":75,"ছিয়াত্তর":76,"সাতাত্তর":77,"আটাত্তর":78,"ঊনআশি":79,"উনআশি":79,
 "আশি":80,"একাশি":81,"বিরাশি":82,"তিরাশি":83,"চুরাশি":84,"পঁচাশি":85,"ছিয়াশি":86,"সাতাশি":87,"আটাশি":88,"ঊননব্বই":89,"উননব্বই":89,
 "নব্বই":90,"একানব্বই":91,"বিরানব্বই":92,"তিরানব্বই":93,"চুরানব্বই":94,"পঁচানব্বই":95,"ছিয়ানব্বই":96,"সাতানব্বই":97,"আটানব্বই":98,"নিরানব্বই":99,"নিরানব্বই":99};
function parseBanglaWordsDate(s){
  const t=cleanLine(s).replace(/[।,:]/g," ").replace(/\s+/g," ").trim();
  const tokens=t.split(" ");
  const monthIndex=tokens.findIndex(x=>bnMonths[x]);
  if(monthIndex<1) return "";
  const day=bnNumbers[tokens[monthIndex-1]]||bnYearUnits[tokens[monthIndex-1]];
  if(!day||day>31) return "";
  const tail=tokens.slice(monthIndex+1);
  let year=0;
  const iH=tail.indexOf("হাজার");
  if(iH>0){
    const th=bnYearUnits[tail[iH-1]];
    if(th&&th<=2){
      year=th*1000;
      let rest=tail.slice(iH+1);
      const iS=rest.indexOf("শত");
      if(iS>0){
        const h=bnYearUnits[rest[iS-1]];
        if(!h||h>9) return "";
        year+=h*100; rest=rest.slice(iS+1);
      }
      // remaining year tokens (0-99): one token, or a tens + unit pair
      if(rest.length){
        let tail2=0;
        if(bnYearUnits[rest[0]]!==undefined&&bnYearUnits[rest[0]]>=10) tail2=bnYearUnits[rest[0]];
        else if(bnYearUnits[rest[0]]!==undefined) tail2=bnYearUnits[rest[0]];
        else return "";
        year+=tail2;
      }
    }
  }else{
    const iS=tail.indexOf("শত");
    if(iS>0){
      const h=bnYearUnits[tail[iS-1]];
      if(h===19||h===18){
        year=h*100;
        const rest=tail.slice(iS+1);
        if(rest.length){
          if(bnYearUnits[rest[0]]===undefined) return "";
          year+=bnYearUnits[rest[0]];
        }
      }
    }
  }
  if(!year) return "";
  return validDate(day,bnMonths[tokens[monthIndex]],year);
}
const enOrdinals={"first":1,"second":2,"third":3,"fourth":4,"fifth":5,"sixth":6,"seventh":7,"eighth":8,"ninth":9,"tenth":10,"eleventh":11,"twelfth":12,"thirteenth":13,"fourteenth":14,"fifteenth":15,"sixteenth":16,"seventeenth":17,"eighteenth":18,"nineteenth":19,"twentieth":20,"twenty-first":21,"twenty second":22,"twenty-second":22,"twenty-third":23,"twenty-fourth":24,"twenty-fifth":25,"twenty-sixth":26,"twenty-seventh":27,"twenty-eighth":28,"twenty-ninth":29,"thirtieth":30,"thirty-first":31};
const enMonths={"january":1,"february":2,"march":3,"april":4,"may":5,"june":6,"july":7,"august":8,"september":9,"october":10,"november":11,"december":12};
const enSmall={"one":1,"two":2,"three":3,"four":4,"five":5,"six":6,"seven":7,"eight":8,"nine":9,"ten":10,"eleven":11,"twelve":12,"thirteen":13,"fourteen":14,"fifteen":15,"sixteen":16,"seventeen":17,"eighteen":18,"nineteen":19};
function parseEnglishWordsDate(s){
  const t=cleanLine(s).toLowerCase().replace(/[,.:]/g," ").replace(/\s+/g," ");
  const month=Object.keys(enMonths).find(x=>new RegExp("\\b"+x+"\\b").test(t));
  if(!month) return "";
  let day=0;
  for(const [word,n] of Object.entries(enOrdinals)) if(new RegExp("\\b"+word.replace(/-/g,"[- ]")+"\\b").test(t)){day=n;break;}
  if(!day){
    const before=t.slice(0,t.indexOf(month)).trim().split(" ");
    day=enSmall[before[before.length-1]]||0;
  }
  const yearMatch=t.match(/two thousand (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|twenty one|twenty-one|twenty two|twenty-two|twenty three|twenty-three|twenty four|twenty-four|twenty five|twenty-five|twenty six|twenty-six|twenty seven|twenty-seven|twenty eight|twenty-eight|twenty nine|twenty-nine|thirty|thirty one|thirty-one)/);
  let year=0;
  if(yearMatch){
    const y=yearMatch[1].replace(/-/g," ").split(" ");
    const units={"one":1,"two":2,"three":3,"four":4,"five":5,"six":6,"seven":7,"eight":8,"nine":9,"ten":10,"eleven":11,"twelve":12,"thirteen":13,"fourteen":14,"fifteen":15,"sixteen":16,"seventeen":17,"eighteen":18,"nineteen":19,"twenty":20,"thirty":30};
    year=2000+(units[y[0]]||0)+(y[1]?units[y[1]]||0:0);
  }
  if(!year){const m=t.match(/\b(19\d{2}|20\d{2})\b/);if(m)year=+m[1];}
  return day&&year?validDate(day,enMonths[month],year):"";
}
function linesOf(raw){return String(raw||"").replace(/\r/g,"").split("\n").map(cleanLine).filter(Boolean);}
function valueAfterLabel(lines, regex, opts={}){
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(regex);
    if(!m) continue;
    const inline=cleanLine(m[1]||"").replace(/^[:：ঃ–—-]\s*/,"");
    if(inline && !isLabel(inline)) return inline;
    for(let j=i+1;j<Math.min(lines.length,i+5);j++){
      const v=cleanLine(lines[j]).replace(/^[:：ঃ–—-]\s*/,"");
      if(!v) continue;
      if(isLabel(v)) break;
      if(opts.script==="bn"&&!hasBangla(v)) continue;
      if(opts.script==="en"&&hasBangla(v)) continue;
      if(opts.numeric&&!/^[\d\s-]+$/.test(digits(v))) continue;
      return v;
    }
  }
  return "";
}
function englishNameCandidate(lines, labelRegex){
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(labelRegex);
    if(m){
      let v=cleanLine(m[1]||"").replace(/^[:：ঃ–—-]\s*/,"");
      if(v&&!isLabel(v)&&/[A-Za-z]/.test(v)) return v.toUpperCase();
      for(let j=i+1;j<Math.min(lines.length,i+4);j++){
        const x=lines[j].replace(/^[:：ঃ–—-]\s*/,"");
        if(isLabel(x)) continue;
        if(/[A-Za-z]/.test(x)&&!hasBangla(x)) return x.toUpperCase();
      }
    }
  }
  return "";
}
function normalizePersonName(s){
  return cleanLine(s).replace(/^[,;:：–—-]+|[,;:：–—-]+$/g,"").replace(/\s+/g," ");
}
function parseNid(raw){
  const lines=linesOf(raw),d=emptyData();
  const dateLine=/^(?:date of birth|dob|জন্ম তারিখ|জন্মতারিখ)\s*[:：ঃ–—-]?\s*(.*)$/i;
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(dateLine);
    if(m){
      d.dob=parseDate(m[1])||parseDate(lines[i+1]||"");
      if(d.dob) break;
    }
  }
  const idLabel=/^(?:nid(?:\s*(?:number|no\.?))?|national id(?:\s*(?:number|no\.?))?|id(?:\s*(?:number|no\.?))?|জাতীয় পরিচয়পত্র নম্বর|জাতীয় পরিচয়পত্র নম্বর)\s*[:：ঃ–—-]?\s*(.*)$/i;
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(idLabel);
    if(m){
      const candidate=(m[1]||"")+" "+(lines[i+1]||"");
      const n=digits(candidate).replace(/\D/g,"");
      if([10,13,17].includes(n.length)){d.nid=n;break;}
    }
  }
  if(!d.nid){
    for(const line of lines){
      if(/(?:birth registration|জন্ম নিবন্ধন)/i.test(line)) continue;
      const n=digits(line).replace(/\D/g,"");
      if([10,13,17].includes(n.length)){d.nid=n;break;}
    }
  }
  d.nameBn=valueAfterLabel(lines,/^(?:নাম|name\s*bn)\s*[:：ঃ–—-]?\s*(.*)$/i,{script:"bn"});
  d.nameEn=englishNameCandidate(lines,/^(?:name(?:\s*en)?|english name)\s*[:：ঃ–—-]?\s*(.*)$/i);
  d.fatherBn=valueAfterLabel(lines,/^(?:পিতার নাম|পিতা|বাবার নাম|বাবা|father(?:'s)?\s*name|father)\s*[:：ঃ–—-]?\s*(.*)$/i,{script:"bn"});
  d.motherBn=valueAfterLabel(lines,/^(?:মাতার নাম|মাতা|মায়ের নাম|মায়ের নাম|মা|mother(?:'s)?\s*name|mother)\s*[:：ঃ–—-]?\s*(.*)$/i,{script:"bn"});
  d.fatherEn=englishNameCandidate(lines,/^(?:father(?:'s)?\s*name|father\s*en)\s*[:：ঃ–—-]?\s*(.*)$/i);
  d.motherEn=englishNameCandidate(lines,/^(?:mother(?:'s)?\s*name|mother\s*en)\s*[:：ঃ–—-]?\s*(.*)$/i);

  const ignored=/^(?:জাতীয়তা|জাতীয়তা|nationality|sex|লিঙ্গ|জন্মস্থান|জন্ম স্থান|স্থায়ী ঠিকানা|স্থায়ী ঠিকানা|ঠিকানা|address|present address|permanent address|নিবন্ধন|সনদ|পেশা|রক্তের গ্রুপ)/i;
  const candidates=lines.filter(x=>hasBangla(x)&&!ignored.test(x)&&!isLabel(x)&&!/\d/.test(x)&&x.length<70);
  if(!d.nameBn&&candidates.length) d.nameBn=candidates[0];
  const leftover=candidates.filter(x=>x!==d.nameBn);
  if(!d.fatherBn&&leftover.length) d.fatherBn=leftover[0];
  if(!d.motherBn&&leftover.length>1) d.motherBn=leftover[1];

  if(d.nameEn&&!namesMatch(d.nameEn,d.nameBn)) d.nameEn="";
  if(d.fatherEn&&!namesMatch(d.fatherEn,d.fatherBn)) d.fatherEn="";
  if(d.motherEn&&!namesMatch(d.motherEn,d.motherBn)) d.motherEn="";
  if(!d.nameEn&&d.nameBn)d.nameEn=transliterate(d.nameBn);
  if(!d.fatherEn&&d.fatherBn)d.fatherEn=transliterate(d.fatherBn);
  if(!d.motherEn&&d.motherBn)d.motherEn=transliterate(d.motherBn);
  return d;
}

function parseBirthRegistration(raw){
  const lines=linesOf(raw),d=emptyData();
  // Number: collect only the consecutive numeric blocks immediately following the BR-number label.
  const brLabel=/^(?:birth registration number|জন্ম নিবন্ধন নম্বর)\s*[:：ঃ–—-]?\s*(.*)$/i;
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(brLabel);
    if(!m) continue;
    const chunks=[];
    const first=digits(m[1]||"").replace(/\D/g,"");
    if(first) chunks.push(first);
    for(let j=i+1;j<lines.length;j++){
      const v=digits(lines[j]).replace(/[\s-]/g,"");
      if(/^\d+$/.test(v)){chunks.push(v);continue;}
      break;
    }
    if(chunks.length) d.nid=chunks.join("");
    break;
  }
  if(!d.nid){
    for(let i=0;i<lines.length;i++){
      if(/জন্ম নিবন্ধন নম্বর|birth registration number/i.test(lines[i])){
        const m=lines[i].match(/(\d[\d\s-]{8,})/);
        if(m)d.nid=digits(m[1]).replace(/\D/g,"");
      }
    }
  }

  // Fallback when the label is missing/cropped: a standalone line that is exactly 17 digits.
  let nidLineIdx=-1;
  if(!d.nid){
    for(let i=0;i<lines.length;i++){
      const v=digits(lines[i]).replace(/[\s|-]/g,"");
      if(/^\d{17}$/.test(v)){d.nid=v;nidLineIdx=i;break;}
    }
  }
  // Numeric DOB and spoken DOB are kept separate from registration/issuance dates.
  let numericDob="";
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(/^(?:date of birth|জন্ম তারিখ|জন্মতারিখ)\s*[:：ঃ–—-]?\s*(.*)$/i);
    if(!m) continue;
    numericDob=parseDate(m[1]||"");
    if(!numericDob){
      const inlineDigits=digits(m[1]||"").replace(/\D/g,"");
      const firstValue=inlineDigits || digits(lines[i+1]||"").replace(/\D/g,"");
      const secondValue=inlineDigits ? digits(lines[i+1]||"").replace(/\D/g,"") : digits(lines[i+2]||"").replace(/\D/g,"");
      if(firstValue.length===4&&secondValue.length===4){
        const day=+firstValue.slice(0,2),month=+firstValue.slice(2,4),year=+secondValue;
        numericDob=validDate(day,month,year);
      }else if(firstValue.length===8) numericDob=parseDate(lines[i+1]||m[1]||"");
      else if(/^\d{4}$/.test(firstValue) && /^\d{4}$/.test(secondValue) && firstValue===secondValue) numericDob="";
      else numericDob=parseDate(lines[i+1]||"");
    }
    break;
  }
  let spokenDob="";
  for(let i=0;i<lines.length;i++){
    if(/^(?:কথায়|কথায়|in word)\s*[:：ঃ–—-]?\s*(.*)$/i.test(lines[i])){
      const inline=lines[i].replace(/^(?:কথায়|কথায়|in word)\s*[:：ঃ–—-]?\s*/i,"");
      const spoken=[inline,...lines.slice(i+1,Math.min(lines.length,i+4))].filter(Boolean).join(" ");
      spokenDob=parseBanglaWordsDate(spoken)||parseEnglishWordsDate(spoken);
      if(spokenDob)break;
    }
  }
  if(!spokenDob){
    for(const ln of lines){
      const sp=parseBanglaWordsDate(ln)||parseEnglishWordsDate(ln);
      if(sp){spokenDob=sp;break;}
    }
  }
  if(!numericDob){
    for(const ln of lines){
      const m=digits(ln).match(/^(\d{1,2})[\s|]+(\d{1,2})[\s|]+(\d{4})$/);
      if(m){numericDob=validDate(+m[1],+m[2],+m[3]);if(numericDob)break;}
    }
  }
  d.dob=spokenDob||numericDob;
  if(spokenDob&&numericDob&&spokenDob!==numericDob) d.warnings.push("কথায় লেখা জন্মতারিখ ("+spokenDob+") আর সংখ্যার তারিখ ("+numericDob+") মিলছে না। মূল সনদ দেখে যাচাই করুন।");
  else if(!spokenDob&&numericDob&&/(?:কথায়|in word)/i.test(raw)) d.warnings.push("কথায় লেখা তারিখ পড়া যায়নি, তাই শুধু সংখ্যার তারিখ নেওয়া হয়েছে। মূল সনদের সঙ্গে যাচাই করুন।");
  if(!d.dob) d.warnings.push("জন্মতারিখ নিশ্চিতভাবে পাওয়া যায়নি। হাতে যাচাই করুন।");

  // Explicit child name in Bangla.
  for(let i=0;i<lines.length;i++){
    const m=lines[i].match(/^(?:নাম|name\s*bn)\s*[:：ঃ–—-]?\s*(.*)$/i);
    if(m){
      let v=cleanLine(m[1]||"").replace(/^[:：]\s*/,"");
      if(v&&hasBangla(v)&&!isLabel(v)) d.nameBn=normalizePersonName(v);
      else {
        for(let j=i+1;j<Math.min(lines.length,i+5);j++){
          const x=lines[j].replace(/^[:：]\s*/,"");
          if(hasBangla(x)&&!isLabel(x)&&!/\d/.test(x)){d.nameBn=normalizePersonName(x);break;}
        }
      }
      if(d.nameBn)break;
    }
  }
  // Some certificates print the Bangla child name after "In Word".
  if(!d.nameBn){
    for(let i=0;i<lines.length;i++){
      if(/^in word\s*[:：ঃ–—-]?\s*$/i.test(lines[i])){
        for(let j=i+1;j<Math.min(lines.length,i+4);j++){
          const x=lines[j].replace(/^[:：]\s*/,"");
          if(hasBangla(x)&&!isLabel(x)&&!/\d/.test(x)){d.nameBn=normalizePersonName(x);break;}
        }
      }
      if(d.nameBn)break;
    }
  }
  if(!d.nameBn&&nidLineIdx<0){
    const gi=lines.findIndex(x=>/লিঙ্গ/.test(x));
    const isNameLike=x=>hasBangla(x)&&!isLabel(x)&&!/[A-Za-z0-9০-৯:：ঃ|.]/.test(x)&&x.split(" ").length<=5;
    if(gi>0){
      for(let j=gi-1;j>=Math.max(0,gi-2);j--){
        if(isNameLike(lines[j])){d.nameBn=normalizePersonName(lines[j]);d.nameGuessed=true;break;}
      }
    }
  }
  if(!d.nameBn&&nidLineIdx>=0){
    for(let j=nidLineIdx+1;j<Math.min(lines.length,nidLineIdx+4);j++){
      const x=lines[j];
      if(hasBangla(x)&&!isLabel(x)&&!/[0-9০-৯]/.test(x)&&!/[:：ঃ]/.test(x)&&x.split(" ").length<=5){d.nameBn=normalizePersonName(x);break;}
    }
  }
  d.nameEn=englishNameCandidate(lines,/^name\s*[:：ঃ–—-]?\s*(.*)$/i);
  if(d.nameEn&&!/[A-Za-z]/.test(d.nameEn))d.nameEn="";
  if(d.nameEn&&!d.nameBn)d.nameBn="";

  // Parent values can be immediately after labels or printed in a later value block.
  const delayedParentBlock=/সিতার নাম|সিভার জন্ম নিবন্ধন নম্বর|পিতার (?:জাতীয়|জাতীয়)|মাতার (?:জাতীয়|জাতীয়|জন্ম নিবন্ধন)/.test(raw);
  if(!delayedParentBlock){
    d.fatherBn=valueAfterLabel(lines,/^(?:পিতার নাম|পিতার|পিতা|father(?:'s)?\s*name|father)\s*[:：ঃ–—-]?\s*(.*)$/i,{script:"bn"});
    d.motherBn=valueAfterLabel(lines,/^(?:মাতার নাম|মাতার|মাতা|মায়ের নাম|মায়ের নাম|mother(?:'s)?\s*name|mother)\s*[:：ঃ–—-]?\s*(.*)$/i,{script:"bn"});
  }

  // In OCR layouts where parent labels and values are separated, use the final
  // two name-only Bangla values in their printed order: father, then mother.
  if(delayedParentBlock||!d.fatherBn||!d.motherBn){
    const lastNameSection=lines.filter(x=>hasBangla(x)&&!isLabel(x)&&!/[0-9০-৯٠-٩]/.test(x)&&x.length<65&&
      !/জাতীয়তা|জাতীয়তা|জাতীয় পরিচয়পত্র|জাতীয় পরিচয়পত্র|জন্ম নিবন্ধন নম্বর|ঠিকানা|বাংলাদেশী|বাংলাদেশি|জন্মস্থান|জন্ম স্থান|পুরুষ|নারী/.test(x));
    if(delayedParentBlock){
      if(lastNameSection.length>=2){d.fatherBn=lastNameSection[lastNameSection.length-2];d.motherBn=lastNameSection[lastNameSection.length-1];}
    }else{
      if(!d.fatherBn&&lastNameSection.length>=2)d.fatherBn=lastNameSection[lastNameSection.length-2];
      if(!d.motherBn&&lastNameSection.length>=1)d.motherBn=lastNameSection[lastNameSection.length-1];
    }
  }
  if(d.nameEn&&!d.nameBn){
    // Avoid interpreting English name as Bangla; keep the field blank if no Bangla text exists.
    d.nameBn="";
  }
  return finishBirth(d);
}
function finishBirth(d){
  const labels={nameBn:"শিশুর নাম",fatherBn:"পিতার নাম",motherBn:"মাতার নাম"};
  for(const k of Object.keys(labels)){
    let v=normalizePersonName(d[k]||"").replace(/^[.·•"'“”‘’()\[\]|]+|[.·•"'“”‘’()\[\]|]+$/g,"").trim();
    if(/[A-Za-z0-9০-৯]/.test(v)){
      d.warnings.push(labels[k]+" OCR-এ ভাঙা এসেছে (\""+v+"\")। মূল সনদ দেখে নিজে লিখুন।");
      v="";
    }
    d[k]=v;
  }
  if(d.nameGuessed) d.warnings.push("শিশুর নাম Label ছাড়াই ধরা হয়েছে, মূল সনদের সঙ্গে মিলিয়ে নিন।");
  delete d.nameGuessed;
  if(!d.nameEn&&d.nameBn)d.nameEn=transliterate(d.nameBn);
  if(d.nid&&d.nid.length===17&&d.dob&&d.nid.slice(0,4)!==d.dob.slice(6)) d.warnings.push("নম্বরের প্রথম ৪ অঙ্ক ("+d.nid.slice(0,4)+") জন্মসালের ("+d.dob.slice(6)+") সঙ্গে মিলছে না। নম্বর বা তারিখ যাচাই করুন।");
  if(!d.nid) d.warnings.push("জন্ম নিবন্ধন নম্বর পাওয়া যায়নি।");
  else if(d.nid.length!==17) d.warnings.push("জন্ম নিবন্ধন নম্বর "+d.nid.length+" ডিজিটের এসেছে (সাধারণত ১৭)। নম্বরের কোনো অংশ বাদ বা বাড়তি হয়েছে কি না যাচাই করুন।");
  return d;
}

function makeRow(field,value){
  const row=document.createElement("div");row.className="result-row";
  const info=document.createElement("div");info.className="result-info";
  const label=document.createElement("span");label.className="result-label";label.textContent=field.label;
  const val=document.createElement("strong");val.className="result-value";val.textContent=value||"—";
  info.append(label,val);
  const btn=document.createElement("button");btn.type="button";btn.className="copy-btn";btn.textContent="Copy";btn.disabled=!value;
  btn.addEventListener("click",async()=>{
    if(!value)return;
    try{await navigator.clipboard.writeText(value);btn.textContent="Copied!";setTimeout(()=>btn.textContent="Copy",1100);}
    catch{fallbackCopy(value);btn.textContent="Copied!";setTimeout(()=>btn.textContent="Copy",1100);}
  });
  row.append(info,btn);return row;
}
function fallbackCopy(value){
  const temp=document.createElement("textarea");temp.value=value;document.body.appendChild(temp);temp.select();document.execCommand("copy");temp.remove();
}
function renderResults(data,fields,groups){
  resultList.innerHTML="";
  const useGroups=groups&&groups.length;
  if(useGroups){
    for(const group of groups){
      const box=document.createElement("section");box.className="result-group";
      const h=document.createElement("h3");h.className="result-group-title";h.textContent=group.title;box.appendChild(h);
      for(const key of group.keys){const f=fields.find(x=>x.key===key);if(f)box.appendChild(makeRow(f,data[key]||""));}
      resultList.appendChild(box);
    }
  }else{
    const box=document.createElement("section");box.className="result-group";
    const h=document.createElement("h3");h.className="result-group-title";h.textContent="Formatted Information";box.appendChild(h);
    fields.forEach(f=>box.appendChild(makeRow(f,data[f.key]||"")));
    resultList.appendChild(box);
  }
  resultCard.hidden=false;emptyState.hidden=true;
}
function setActiveMode(mode){
  const map={self:"selfNidBtn",other:"otherNidBtn",birth:"birthBtn"};
  for(const [m,id] of Object.entries(map)) $(id).classList.toggle("active",m===mode);
}
function runFormat(mode){
  const raw=inputText.value.trim();
  if(!raw){statusText.textContent="আগে তথ্য লিখুন অথবা Paste করুন।";inputText.focus();return;}
  if(mode==="birth"){latestData=parseBirthRegistration(raw);latestFields=birthFields;latestGroups=null;}
  else if(mode==="other"){latestData=parseNid(raw);latestFields=otherFields;latestGroups=null;}
  else{latestData=parseNid(raw);latestFields=selfFields;latestGroups=selfGroups;}
  renderResults(latestData,latestFields,latestGroups);
  setActiveMode(mode);
  const w=latestData.warnings||[];
  statusText.textContent=w.length?("⚠️ "+w.join(" ")):"তথ্য সাজানো হয়েছে। অনুগ্রহ করে মূল ডকুমেন্টের সঙ্গে যাচাই করুন।";
}
$("selfNidBtn").addEventListener("click",()=>runFormat("self"));
$("otherNidBtn").addEventListener("click",()=>runFormat("other"));
$("birthBtn").addEventListener("click",()=>runFormat("birth"));
$("pasteBtn").addEventListener("click",async()=>{
  try{
    const value=await navigator.clipboard.readText();
    if(!value){statusText.textContent="Clipboard-এ কোনো লেখা পাওয়া যায়নি।";return;}
    inputText.value=value;inputText.focus();statusText.textContent="লেখা Paste হয়েছে।";
  }catch{statusText.textContent="Paste অনুমতি পাওয়া যায়নি। ইনপুট বক্সে ক্লিক করে Ctrl+V চাপুন।";inputText.focus();}
});
$("clearBtn").addEventListener("click",()=>{
  inputText.value="";resultList.innerHTML="";resultCard.hidden=true;emptyState.hidden=false;latestData=null;
  for(const id of ["selfNidBtn","otherNidBtn","birthBtn"]) $(id).classList.remove("active");
  copyAllBtn.textContent="সব তথ্য Copy করুন";statusText.textContent="ইনপুট ও ফলাফল পরিষ্কার করা হয়েছে।";inputText.focus();
});
copyAllBtn.addEventListener("click",async()=>{
  if(!latestData){statusText.textContent="আগে একটি ফরম্যাট বাটনে চাপুন।";return;}
  const text=latestFields.map(f=>`${f.label} : ${latestData[f.key]||""}`).join("\n");
  try{await navigator.clipboard.writeText(text);}
  catch{fallbackCopy(text);}
  copyAllBtn.textContent="Copied!";setTimeout(()=>copyAllBtn.textContent="সব তথ্য Copy করুন",1200);
});

/* ===== Image scan =====
   1) BoxReader: finds the boxed digit rows (17-box registration number, 8-box date) and reads every box separately.
   2) Tesseract.js (loaded only when needed) reads the rest of the page from a cleaned, straightened copy.
   Everything runs in the browser. The result is shown for checking and only then sent to the main input box. */
(function(){
  const fileEl=$("scanFile"),dz=$("dropzone"),img=$("scanImg"),prev=$("scanPreview");
  const btn=$("scanBtn"),sendBtn=$("scanSendBtn"),out=$("scanText"),st=$("scanStatus");
  const prog=$("scanProgress"),bar=$("scanBar");
  const boxCard=$("boxCard"),boxCells=$("boxCells"),boxNumber=$("boxNumber"),boxDob=$("boxDob"),boxHint=$("boxHint");
  let currentFile=null,worker=null;
  const setStatus=t=>{st.textContent=t;};
  const loadScript=src=>new Promise((res,rej)=>{
    if(window.Tesseract) return res();
    const el=document.createElement("script");el.src=src;el.onload=res;el.onerror=()=>rej(new Error("script"));document.head.appendChild(el);
  });
  function loadImage(file){
    return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error("image"));im.src=URL.createObjectURL(file);});
  }
  function pick(file){
    if(!file||!/^image\//.test(file.type)){setStatus("অনুগ্রহ করে একটি ছবি (JPG/PNG) বেছে নিন।");return;}
    currentFile=file;img.src=URL.createObjectURL(file);prev.style.display="block";btn.disabled=false;
    boxCard.hidden=true;out.value="";sendBtn.disabled=true;
    setStatus("ছবি প্রস্তুত। এখন Scan করুন চাপুন।");
  }
  fileEl.addEventListener("change",()=>pick(fileEl.files[0]));
  ["dragenter","dragover"].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add("drag");}));
  ["dragleave","drop"].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.remove("drag");}));
  dz.addEventListener("drop",ev=>{if(ev.dataTransfer&&ev.dataTransfer.files[0])pick(ev.dataTransfer.files[0]);});

  function fmtDob(t){
    if(t.length!==8) return "";
    const d=+t.slice(0,2),m=+t.slice(2,4),y=+t.slice(4);
    return (d>=1&&d<=31&&m>=1&&m<=12&&y>=1900&&y<=2100)?(t.slice(0,2)+"/"+t.slice(2,4)+"/"+t.slice(4)):"";
  }
  function showBoxes(box){
    boxCells.innerHTML="";boxHint.textContent="";boxHint.className="box-hint";
    const numRow=box.rows.find(r=>r.cells.length===17);
    const dobRow=box.rows.find(r=>r.cells.length===8);
    const rows=[numRow,dobRow].filter(Boolean);
    if(!rows.length){boxCard.hidden=true;return null;}
    let anyLow=false;
    rows.forEach((row,ri)=>{
      const rowDiv=document.createElement("div");rowDiv.className="box-row";boxCells.appendChild(rowDiv);
      row.cells.forEach(c=>{
        const wrap=document.createElement("div");wrap.className="bc";
        const cv=document.createElement("canvas");cv.width=30;cv.height=40;
        const b=c.box,cw=b.x1-b.x0,chh=b.y1-b.y0;
        cv.getContext("2d").drawImage(box.canvas,b.x0+cw*0.1,b.y0+chh*0.08,cw*0.8,chh*0.84,0,0,30,40);
        const lab=document.createElement("b");lab.textContent=c.d===null?"?":"০১২৩৪৫৬৭৮৯"[c.d];
        if(c.d===null||c.p<0.8){wrap.classList.add("low");anyLow=true;lab.title="অনিশ্চিত"+(c.alt!==null?" (বিকল্প: "+"০১২৩৪৫৬৭৮৯"[c.alt]+")":"");}
        wrap.append(cv,lab);rowDiv.appendChild(wrap);
      });
    });
    boxNumber.value=numRow?numRow.text.replace(/\?/g,""):"";
    boxDob.value=dobRow?fmtDob(dobRow.text):"";
    boxCard.hidden=false;
    const msgs=[];
    if(numRow&&numRow.text.includes("?")) msgs.push("কিছু বাক্স পড়া যায়নি।");
    if(anyLow) msgs.push("লাল ঘরের অঙ্ক অনিশ্চিত। ছবির সঙ্গে মিলিয়ে নিচের ঘরে ঠিক করুন।");
    if(!anyLow&&numRow) {boxHint.classList.add("ok");msgs.push("সব বাক্স নিশ্চিতভাবে পড়া গেছে। তবুও মূল সনদের সঙ্গে একবার মিলিয়ে নিন।");}
    boxHint.textContent=msgs.join(" ");
    return {numRow,dobRow};
  }
  function checkYear(){
    const n=boxNumber.value.replace(/\D/g,""),d=boxDob.value.trim();
    if(n.length>=4&&/^\d\d\/\d\d\/\d{4}$/.test(d)&&n.slice(0,4)!==d.slice(6)){
      boxHint.className="box-hint";boxHint.textContent="⚠️ নম্বরের প্রথম ৪ অঙ্ক ("+n.slice(0,4)+") জন্মসালের ("+d.slice(6)+") সঙ্গে মিলছে না। কোনো অঙ্ক ভুল হতে পারে।";
    }
  }
  boxNumber.addEventListener("input",()=>{sendBtn.disabled=false;checkYear();});
  boxDob.addEventListener("input",()=>{sendBtn.disabled=false;checkYear();});

  btn.addEventListener("click",async()=>{
    if(!currentFile) return;
    btn.disabled=true;sendBtn.disabled=true;prog.style.display="block";bar.style.width="4%";
    let box=null,ocrCanvas=null;
    try{
      setStatus("নম্বরের বাক্স খোঁজা হচ্ছে...");
      const im=await loadImage(currentFile);
      try{
        box=await BoxReader.readBoxes(im);
        showBoxes(box);
        ocrCanvas=BoxReader.flatten(box.canvas);
        bar.style.width="12%";
        if(!boxCard.hidden) sendBtn.disabled=false;
      }catch(e){box=null;}
      setStatus("OCR ইঞ্জিন লোড হচ্ছে...");
      await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
      if(!worker){
        worker=await Tesseract.createWorker("ben+eng",1,{logger:m=>{
          if(m.status==="recognizing text"){bar.style.width=(15+Math.round(m.progress*83))+"%";setStatus("লেখা পড়া হচ্ছে... "+Math.round(m.progress*100)+"%");}
          else if(m.status&&/loading|initializ/i.test(m.status)){bar.style.width=Math.max(12,Math.round((m.progress||0)*15))+"%";setStatus("বাংলা ভাষার ডেটা লোড হচ্ছে (প্রথমবার একটু সময় লাগবে)...");}
        }});
      }
      const src=ocrCanvas||await (async()=>{const c=document.createElement("canvas");const i2=await loadImage(currentFile);c.width=i2.width;c.height=i2.height;c.getContext("2d").drawImage(i2,0,0);return c;})();
      const r=await worker.recognize(src);
      const text=(r.data.text||"").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
      out.value=text;bar.style.width="100%";
      sendBtn.disabled=!(text||!boxCard.hidden);
      setStatus(text?"Scan শেষ। বাক্সের অঙ্ক আর লেখা ঠিক আছে কি না দেখুন, ভুল থাকলে এখানেই ঠিক করুন, তারপর \"উপরের বক্সে পাঠান\" চাপুন।":"লেখা পাওয়া যায়নি। আরও পরিষ্কার ও সোজা ছবি দিন।");
    }catch(e){
      if(!boxCard.hidden){sendBtn.disabled=false;setStatus("লেখা পড়া যায়নি (ইন্টারনেট লাগে), কিন্তু নম্বরের বাক্স পড়া গেছে। নম্বর যাচাই করে \"উপরের বক্সে পাঠান\" চাপতে পারেন।");}
      else setStatus("Scan করা যায়নি। ইন্টারনেট সংযোগ ঠিক আছে কি না দেখুন, তারপর আবার চেষ্টা করুন।");
    }finally{
      btn.disabled=false;setTimeout(()=>{prog.style.display="none";},600);
    }
  });
  out.addEventListener("input",()=>{sendBtn.disabled=!(out.value.trim()||!boxCard.hidden);});
  sendBtn.addEventListener("click",()=>{
    const lines=[];
    if(!boxCard.hidden){
      const n=boxNumber.value.replace(/\D/g,""),d=boxDob.value.trim();
      if(n) lines.push("জন্ম নিবন্ধন নম্বর: "+n);
      if(d) lines.push("জন্ম তারিখ: "+d);
    }
    const body=out.value.trim();
    if(!lines.length&&!body) return;
    inputText.value=lines.concat(body?[body]:[]).join("\n");
    inputText.scrollTop=0;inputText.focus();
    window.scrollTo({top:0,behavior:"smooth"});
    statusText.textContent="Scan করা লেখা বসানো হয়েছে। এখন বাটন চাপুন।";
  });
})();
