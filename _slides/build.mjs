import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import katex from 'katex';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const read = p => fs.readFileSync(p,'utf8');
const out = '../lectures';
const write = (p,s) => fs.writeFileSync(path.join(out,p),s);
fs.mkdirSync(out+'/fonts',{recursive:true});
execFileSync('Rscript',['--vanilla','run.R'],{stdio:'inherit'});
for(const f of fs.readdirSync('assets'))fs.copyFileSync('assets/'+f,out+'/'+f);
for(const f of ['slides.css','slides.js','demos.js','examples.R'])fs.copyFileSync(f,out+'/'+f);
const dist='node_modules/katex/dist/';
for(const f of fs.readdirSync(dist+'fonts'))if(f.endsWith('.woff2'))fs.copyFileSync(dist+'fonts/'+f,out+'/fonts/'+f);
write('katex.css',read(dist+'katex.min.css').replace(/,url\(fonts\/[^)]+\.(woff|ttf)\) format\("[^"]+"\)/g,''));
write('KaTeX-LICENSE.txt',read('node_modules/katex/LICENSE'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const format=(s,displayMode=false)=>s.split('$').map((t,i)=>i%2?katex.renderToString(t,{displayMode,throwOnError:true,strict:"error"}):escape(t)).join('');
const examples={};
for (const part of read('examples.R').split(/^# @ /m).slice(1)){
 const [id,...lines]=part.trim().split('\n');
 examples[id]={lines,result:read('results/'+id).trimEnd().split('\n')};
}
function parsePage(line){
    const [head,...fields]=line.split(/(?<!\\)\|/);
    if(fields.length<2||fields.length>3 || fields.some(t=>t.split('$').length%2===0))throw Error(line);
    return {head,fields};
}
const decks=[];
let deck,section;
for(const file of ['lectures.txt','simulation.txt','models.txt']){
 for (const line of read(file).trim().split('\n').filter(Boolean)){
  if(line.startsWith('# ')){
    const [title,chapter,,label]=line.slice(2).split('|');
    deck={title,chapter,label,parts:[],pages:[],id:'L'+String(decks.length+1).padStart(2,'0')};
    decks.push(deck);
  }else if(line.startsWith(':')){
    section=line.slice(1);
    deck.parts.push({section});
  }else{
    deck.pages.push({...parsePage(line),section});
  }
 }
}
const num=i=>String(i).padStart(2,'0');
const links=[
['','why-bayesian','some-bayesian-topics-and-their-computational-focus'],
['r-scripts','vectors','data-sets'],['exm-income-education','def-quantile','thm-de-finetti'],
['exm-happiness','exm-binomial-interval','exm-birth-rates','exm-poisson-family'],
['exm-rate-comparison','exm-college-group','alg-posterior-predictive'],
['exm-midge','alg-gibbs-normal','alg-gibbs-sweep'],['exm-jags-count','exm-jags-poisson','summary-and-take-home-message'],
['a-motivating-example-a-three-component-mixture-distribution','exm-autocorrelation','exm-mcmc-diagnostics'],
['def-multivariate-gaussian','exm-conditional-gaussian','gibbs-sampling-for-the-mean-and-covariance'],
['bayesian-linear-regression-as-probabilistic-machine-learning','regularization-as-prior-modeling','prediction-and-uncertainty'],
['def-kl','gaussian-processes','gps-and-multivariate-gaussian-distributions']
];
function code(spec){
 const [key,from,to]=spec.split(':');
 const {lines,result}=examples[key];
 const code=lines.slice(from?+from-1:0,to?+to:undefined);
 const output=(key==='jags'?(from==='13'?result.slice(0,4):from==='19'?result.slice(4):[]):result).map(s=>s.trimEnd());
 const font=code.length>9||key==='ridge'?' compact':'';
 return '<div class="sample'+font+'"><div><a href="examples.R" download>R script ↓</a><strong>R code</strong><pre><code>'+escape(code.join('\n'))+'</code></pre></div>'+
 (output.length?'<div class="output"><strong>Output</strong><pre>'+escape(output.join('\n'))+'</pre></div>':'')+'</div>';
}
function answer(q,a){
 return '<div class="question"><p>'+format(q)+'</p><details><summary><span>Show answer</span><span>Hide answer</span></summary><p>'+format(a)+'</p></details></div>';
}
function piece(t,d){
 if(t[0]==='=')return '<div class="equation">'+format(t.slice(1).trim(),true)+'</div>';
 if(t[0]==='%')return code(t.slice(1));
 if(t[0]==='~')return '<div class="demo" data-demo="'+t.slice(1)+'"></div>';
 if(t[0]==='!')return '<img class="figure" src="../'+d.chapter+'_files/figure-html/'+t.slice(1)+'-1.png" alt="'+escape(d.currentTitle)+'">';
 const qa=t.split(/(?<=[?.])\^/);
 if(qa.length===2)return answer(qa[0],qa[1]);
 return '<p>'+format(t)+'</p>';
}
// Keep the original chapter files and their slide numbers stable for bookmarked links.
// Named breakpoints avoid silent shifts in lesson boundaries when a slide is inserted.
let source, lesson;
for(const line of read('sessions.txt').trim().split('\n').filter(Boolean)){
  if(line.startsWith('# ')){
    source=decks.find(d=>d.id===line.slice(2));
    if(!source || source.sessions) throw Error('Unknown or repeated chapter '+line);
    source.sessions=[];
  }else if(line.startsWith(':')){
    const [title,start,transition,minutesA,minutesB]=line.slice(1).split('|');
    const matches=source.pages.filter(p=>p.head===start);
    if(matches.length!==1) throw Error('Expected one starting slide for '+line);
    const letter=String.fromCharCode(65+source.sessions.length);
    lesson={id:source.id+letter,title,timing:[transition,+minutesA,+minutesB],start:source.pages.indexOf(matches[0]),extras:[]};
    source.sessions.push(lesson);
  }else{
    lesson.extras.push(parsePage(line));
  }
}
for(const [idx,d] of decks.entries()){
  d.notes='../'+d.chapter+'.html';
  d.pages.forEach(p=>{
    const j=d.parts.findIndex(part=>part.section===p.section);
    const ref=links[idx][j];
    p.notes=d.notes+(ref?'#'+ref:'');
  });
  if(d.sessions.length<2 || d.sessions[0].start!==0) throw Error('Check sessions for '+d.id);
  for(const [i,s] of d.sessions.entries()){
    const stop=d.sessions[i+1]?.start??d.pages.length;
    if(stop<=s.start || s.extras.length<3 || !s.extras.at(-1).head.startsWith('?')) throw Error(s.id);
    const core=d.pages.slice(s.start,stop);
    const first=core[0], last=core.at(-1);
    s.notes=first.notes;
    const [opener,...practice]=s.extras;
    s.pages=[{...opener,section:'Warm-up',notes:first.notes},...core,
      ...practice.map(p=>({...p,section:'Practice',notes:last.notes}))];
    s.parts=plan(s,core,practice);
  }
}

// The numeric title follows the course order. The file IDs stay stable for bookmarks.
const sessions=decks.flatMap(d=>d.sessions);
const version='lecture75';
const url=item=>item.id+'.html?v='+version;
const logos='<span class="course-marks"><img src="georgia-state-mark.svg" alt="Georgia State University" class="gsu"><img src="sleepimon.jpg" alt="Sleepimon" class="sleepimon"></span>';
function clock(minutes){return num(Math.floor(minutes/60))+':'+num(minutes%60);}
function plan(s,core,practice){
  // A named transition splits the common material into two teaching blocks.
  const [second,a,b]=s.timing;
  const cut=core.findIndex(p=>p.head===second);
  const firstHeading=core[0].section===core[cut]?.section?core[0].head:core[0].section;
  if(cut<1||!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a+b>=63)
    throw Error('Check class timing for '+s.id);
  let t=17*60+30;
  const blocks=[
    [7,3,s.pages[0].head],
    [a,4,firstHeading],
    [b,4+cut,core[cut-1].section===core[cut].section?core[cut].head:core[cut].section],
    [63-a-b,4+core.length,'Practice and discussion'],
    [5,s.pages.length+2,'Exit question']
  ].map(([minutes,n,section])=>{
    const start=t;
    t+=minutes;
    return {n,section,minutes,time:clock(start)+'–'+clock(t)};
  });
  if(t!==18*60+45||practice.length<2) throw Error('Incomplete plan for '+s.id);
  return blocks;
}
function lectureSlides(d,s,offset,combined){
  const label=d.label+' &nbsp; · &nbsp; '+s.name;
  const slides=[];
  const home='../index.html#'+s.id;
  const next=sessions[s.number];
  const target=next&&combined&&d.sessions.includes(next)?'#'+(offset+s.pages.length+3):next&&url(next);
  slides.push('<section class="cover" data-notes="'+s.notes+'"><div><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; Spring 2027 &nbsp; · &nbsp; '+label+'</div>'+
    '<h1>'+s.title+'</h1><div class="credit"><strong>Chi-Kuang Yeh</strong></div>'+
    '<p class="department">Department of Mathematics and Statistics<br>Georgia State University</p></div></section>');
  const outline=s.parts.map(({section,n,time,minutes})=>
    '<li><a href="#'+(offset+n)+'"><b>'+time+'</b> <span>'+format(section)+'</span><small>'+minutes+' min</small></a></li>').join('');
  slides.push('<section class="outline agenda" data-notes="'+s.notes+'"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; '+label+' &nbsp; · &nbsp; 75 minutes</div>'+
    '<h2>Lecture outline</h2><ol>'+outline+'</ol><p><a href="'+s.notes+'">'+d.label+' notes</a> &nbsp; · &nbsp; '+
    '<a href="examples.R" download>R examples</a> &nbsp; · &nbsp; '+
    (combined?'<a href="#1">Chapter outline</a>':'<a href="'+url(d)+'">Full chapter</a>')+'</p></section>');
  for(const [i,p] of s.pages.entries()){
    const ending=i===s.pages.length-1;
    const quiz=p.head.startsWith('?');
    if(ending&&!quiz) throw Error('Missing exit question '+s.id);
    const kind=ending?'closing':p.fields.some(t=>t.startsWith('!'))?'visual':p.fields.some(t=>t.startsWith('%'))?'lab':p.fields.some(t=>t.startsWith('~'))?'interactive':'lesson';
    const head=p.head.replace(/^\?/,'');
    let body=quiz?answer(...p.fields):p.fields.map(t=>piece(t,{chapter:d.chapter,currentTitle:head})).join('');
    if(ending){
      const advance=next?'<a href="'+target+'">Next &nbsp;·&nbsp; '+next.name+' &nbsp; '+next.title+' →</a>':'<a href="../project.html">Project guidelines →</a>';
      body+='<p class="continue"><a href="'+home+'">Lecture list</a>'+advance+'</p>';
    }
    slides.push('<section class="'+kind+'" data-notes="'+p.notes+'"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; '+s.name+' &nbsp; · &nbsp; '+(ending?'Exit question':p.section)+'</div><h2>'+format(head)+'</h2><div class="body">'+body+'</div></section>');
  }
  return slides;
}
function publish(item,slides,outlinePage){
  const title='STAT 8310 · '+item.name+' · '+item.title+' | Chi-Kuang Yeh';
  const home='../index.html#'+item.id;
  const total=slides.length;
  const body=slides.map((s,i)=>s.replace('<section ','<section id="'+(i+1)+'" '+(i?'hidden ':''))).join('\n');
  write(item.id+'.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><meta name="author" content="Chi-Kuang Yeh"><link rel="icon" href="sleepimon.jpg"><link rel="stylesheet" href="katex.css"><link rel="stylesheet" href="slides.css?v='+version+'"><script defer src="demos.js"></script><script defer src="slides.js?v='+version+'"></script></head>\n<body><main aria-label="'+title+'">'+logos+body+
    '<footer><a class="back" href="'+home+'" title="Return to the lecture list" aria-label="Return to the lecture list"><span id="counter">1 / '+total+'</span></a><span class="byline">Chi-Kuang Yeh</span><nav aria-label="Presentation controls"><a id="notes" href="'+item.notes+'" target="_blank" rel="noopener">Notes ↗</a><a id="outline" href="#'+outlinePage+'" title="Outline (O)">Outline</a><button id="full" title="Full screen (F)" aria-label="Full screen">⛶</button><button id="prev" aria-label="Previous slide">←</button><button id="next" aria-label="Next slide">→</button></nav></footer><progress aria-label="Lecture progress" max="'+total+'" value="1"></progress><span class="sr" role="status" aria-live="polite"></span></main></body></html>\n');
  console.log(item.name,total,item.title);
}
// The chapter view contains one index followed by all slides from each lecture.
sessions.forEach((s,i)=>{s.number=i+1; s.name='Lecture '+s.number;});
for(const d of decks){
  d.name=d.label+' · Full chapter';
  const chapter=[''];
  let entries='';
  for(const s of d.sessions){
    const start=chapter.length+1;
    const pages=lectureSlides(d,s,chapter.length,true);
    chapter.push(...pages);
    entries+='<li><a href="#'+start+'"><b>'+s.name+'</b> <span>'+s.title+'</span><small>Slides '+start+'–'+chapter.length+'</small></a></li>';
    publish(s,lectureSlides(d,s,0,false),2);
  }
  d.count=chapter.length;
  chapter[0]='<section class="outline chapter-index"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; Spring 2027 &nbsp; · &nbsp; '+d.name+'</div><h1>'+d.title+'</h1><ol>'+entries+'</ol><p><a href="'+d.notes+'">'+d.label+' notes</a> &nbsp; · &nbsp; <a href="../index.html#'+d.id+'">Lecture list</a></p></section>';
  publish(d,chapter,1);
}
let directory='<img class="index-sleepimon" src="lectures/sleepimon.jpg" alt="Sleepimon">'+
  '<p class="lecturer"><a href="https://chikuang.github.io/">Chi-Kuang Yeh</a> &nbsp; · &nbsp; 75 minutes per lecture</p>\n'+
  '<nav class="lecture-list" aria-label="HTML lecture slides">\n';
// Keep the instructor’s status, topic and date fields as the source for both formats.
let rows=0;
const index=read('../index.qmd').replace(/^\|[^|]+\|[^|]+\|[^|]+\|[^|]+\|[^|]+\|$/gm,row=>{
  const cells=row.split('|');
  const d=decks.find(item=>cells[3].includes('('+item.chapter+'.qmd)'));
  if(!d)return row;
  if(decks[rows++]!==d) throw Error('Check the teaching order in Planned Topics');
  const status=escape(cells[1].trim()), date=escape(cells[4].trim());
  const first=d.sessions[0].number;
  directory+='<div class="chapter-group" id="'+d.id+'"><div class="chapter-row"><a class="chapter-notes" href="'+d.chapter+'.html" title="Open '+d.label+' notes">'+d.label+' &nbsp; '+d.title+'</a>'+
    '<span class="schedule">'+status+' '+date+'</span><a class="full" href="lectures/'+url(d)+'" aria-label="Full chapter, '+d.label+', '+d.count+' slides">Full chapter</a></div>\n'+
    '<ol start="'+first+'" aria-label="'+d.label+' lectures">\n';
  for(const s of d.sessions){
    directory+='<li><a class="topic" id="'+s.id+'" href="lectures/'+url(s)+'"><b>'+s.name+'</b> <span>'+s.title+'</span><small>'+(s.pages.length+2)+' slides →</small></a></li>\n';
  }
  directory+='</ol></div>\n';
  cells[2]=' ['+d.label+'](lectures/'+d.id+'.html) ';
  cells[5]=' '+d.sessions.map(s=>'[Lecture '+s.number+'](lectures/'+s.id+'.html)').join(' · ')+' ';
  return cells.join('|');
});
if(rows!==decks.length) throw Error('Check Planned Topics against the slide chapters');
fs.writeFileSync('../index.qmd',index);
fs.writeFileSync('_list.md','\x60\x60\x60{=html}\n'+directory+'</nav>\n\x60\x60\x60\n');
