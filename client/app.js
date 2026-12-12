"use strict";

const $ = (id) => document.getElementById(id);
const inputText = $("inputText");
const resultCard = $("resultCard");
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
function cleanLine(s){return String(s ?? "").replace(/\u200c|\u200d/g,"").replace(/\s+/g," ").trim();}
function hasBangla(s){return /[\u0980-\u09FF]/.test(s);}
function isLabel(s){
  const t=cleanLine(s).replace(/[：ঃ:–—-]+$/,"").trim().toLowerCase();
  return !t || /^(?:নাম|পিতা|পিতার নাম|মাতা|মাতার নাম|father|father name|father's name|mother|mother name|mother's name|name|জন্ম তারিখ|জন্মতারিখ|date of birth|dob|birth registration number|জন্ম নিবন্ধন নম্বর|সিতার নাম|সিভার জন্ম নিবন্ধন নম্বর|পিতার জাতীয় পরিচয়পত্র নম্বর|পিতার জাতীয় পরিচয়পত্র নম্বর|মাতার জাতীয় পরিচয়পত্র নম্বর|মাতার জাতীয় পরিচয়পত্র নম্বর|মাতার জন্ম নিবন্ধন নম্বর|পিতার জন্ম নিবন্ধন নম্বর|জাতীয় পরিচয়পত্র নম্বর|জাতীয় পরিচয়পত্র নম্বর|জাতীয়তা|জাতীয়তা|nationality|sex|লিঙ্গ|জন্মস্থান|জন্ম স্থান|স্থায়ী ঠিকানা|স্থায়ী ঠিকানা|permanent address|present address|in word|কথায়|কথায়|নিবন্ধনের তারিখ|date of registration|date of issuance|সনদ প্রদানের তারিখ|সনদ ইস্যুর তারিখ)$/i.test(t);
}
function emptyData(){return {dob:"",nid:"",nameEn:"",nameBn:"",motherEn:"",motherBn:"",fatherEn:"",fatherBn:""};}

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
function transliterateWord(word){
  const w=word.replace(/[।,;:()[\]]/g,"");
  if(words[w]) return words[w];
  let out="",chars=[...w];
  for(let i=0;i<chars.length;i++){
    const c=chars[i],n=chars[i+1];
    if(consonants[c]){
      out+=consonants[c];
      if(signs[n]){out+=signs[n];i++;}
      else if(n==="্"){i++;}
      else if(n && consonants[n]) out+="O";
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
function namesMatch(en,bn){
  if(!en||!bn) return false;
  const a=normalizeEnglish(en),b=normalizeEnglish(transliterate(bn));
  return a===b || (a.length>3 && b.length>3 && (a.includes(b)||b.includes(a)));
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
function parseBanglaWordsDate(s){
  const t=cleanLine(s).replace(/[।,:]/g," ").replace(/\s+/g," ");
  const tokens=t.split(" ");
  const monthIndex=tokens.findIndex(x=>bnMonths[x]);
  if(monthIndex<1) return "";
  const day=bnNumbers[tokens[monthIndex-1]];
  if(!day) return "";
  const tail=tokens.slice(monthIndex+1).join(" ");
  let year=0;
  const y=tail.match(/দুই\s*হাজার\s+([^\s]+)/);
  if(y){
    const n=bnNumbers[y[1]];
    if(n) year=2000+n;
  }
  const direct=tail.match(/(?:উনিশ|ঊনিশ)\s*শত\s*([^\s]+)/);
  if(!year&&direct&&bnNumbers[direct[1]]) year=1900+bnNumbers[direct[1]];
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
  d.dob=spokenDob||numericDob;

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
  if(!d.nameEn&&d.nameBn)d.nameEn=transliterate(d.nameBn);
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
  resultCard.hidden=false;
}
function runFormat(mode){
  const raw=inputText.value.trim();
  if(!raw){statusText.textContent="আগে তথ্য লিখুন অথবা Paste করুন।";inputText.focus();return;}
  if(mode==="birth"){latestData=parseBirthRegistration(raw);latestFields=birthFields;latestGroups=null;}
  else if(mode==="other"){latestData=parseNid(raw);latestFields=otherFields;latestGroups=null;}
  else{latestData=parseNid(raw);latestFields=selfFields;latestGroups=selfGroups;}
  renderResults(latestData,latestFields,latestGroups);
  statusText.textContent="তথ্য সাজানো হয়েছে। অনুগ্রহ করে মূল ডকুমেন্টের সঙ্গে যাচাই করুন।";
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
  inputText.value="";resultList.innerHTML="";resultCard.hidden=true;latestData=null;
  copyAllBtn.textContent="সব তথ্য Copy করুন";statusText.textContent="ইনপুট ও ফলাফল পরিষ্কার করা হয়েছে।";inputText.focus();
});
copyAllBtn.addEventListener("click",async()=>{
  if(!latestData){statusText.textContent="আগে একটি ফরম্যাট বাটনে চাপুন।";return;}
  const text=latestFields.map(f=>`${f.label} : ${latestData[f.key]||""}`).join("\n");
  try{await navigator.clipboard.writeText(text);}
  catch{fallbackCopy(text);}
  copyAllBtn.textContent="Copied!";setTimeout(()=>copyAllBtn.textContent="সব তথ্য Copy করুন",1200);
});
