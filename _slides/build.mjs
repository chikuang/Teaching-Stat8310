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
execFileSync('Rscript',['--vanilla','figures.R'],{stdio:'inherit'});
execFileSync('Rscript',['--vanilla','diagrams.R'],{stdio:'inherit'});
execFileSync('Rscript',['--vanilla','demos.R'],{stdio:'inherit'});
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
// Key each three-step explanation by its heading, so inserted pages cannot shift neighbouring explanations.
const directions=new Map(), pageLinks=new Map();
for(const line of read('steps.txt').trim().split('\n')){
  const [head,ref,...steps]=line.split('|');
  if(directions.has(head)||steps.length!==3||steps.some(x=>!x))throw Error('Check explanation for '+head);
  directions.set(head,steps);
  if(ref)pageLinks.set(head,ref);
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
const links=[
['from-inspection-data-to-a-likelihood','updating-and-predicting','updating-and-predicting'],
['r-scripts','vectors','reading-a-binomial-tail-in-r'],['exm-income-education','def-quantile','thm-de-finetti'],
['exm-happiness','exm-binomial-interval','the-poisson-model','exponential-family'],
['exm-rate-comparison','exm-college-group','exm-predictive-groups'],
['exm-midge','sampling-from-the-conditional-distribution','alg-gibbs-sweep'],['exm-jags-count','exm-jags-poisson','summary-and-take-home-message'],
['a-motivating-example-a-three-component-mixture-distribution','exm-autocorrelation','exm-mcmc-diagnostics'],
['def-multivariate-gaussian','conditional-distributions','gibbs-sampling-for-the-mean-and-covariance'],
['bayesian-linear-regression-as-probabilistic-machine-learning','regularization-as-prior-modeling','prediction-and-uncertainty'],
['variational-inference','gaussian-processes','gps-and-multivariate-gaussian-distributions']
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
const version='legends1';
const plotKeys=JSON.parse(read('plot-keys.json'));
function originalPlot(src,title){
 const key=plotKeys[src];
 if(!key)throw Error('No legend for '+src);
 const items=key.map(([kind,colour,label])=>'<span><i aria-hidden="true" class="key-'+kind+'" style="color:#'+colour+'"></i>'+escape(label)+'</span>');
 return '<div class="plot-pair"><img class="figure" src="../'+src+'" alt="'+escape(title)+'">'+
  '<div class="plot-key"><strong>Legend</strong>'+items.join('')+'</div></div>';
}
function piece(t,d){
 if(t[0]==='=')return '<div class="equation">'+format(t.slice(1).trim(),true)+'</div>';
 if(t[0]==='%')return code(t.slice(1));
 if(t[0]==='~')return '<div class="demo" data-demo="'+t.slice(1)+'"></div>';
 if(t[0]==='!')return originalPlot(d.chapter+'_files/figure-html/'+t.slice(1)+'-1.png',d.currentTitle);
 const qa=t.split(/(?<=[?.])\^/);
 if(qa.length===2)return answer(qa[0],qa[1]);
 return '<p>'+format(t)+'</p>';
}
// The same named figure appears in a lecture, its full chapter and the book.
const guides=new Map();
for(const block of read('guides.txt').trim().split(/^# /m).slice(1)){
  const [meta,...lines]=block.trim().split('\n');
  const [id,after,plot,title,alt]=meta.split('|');
  const terms=lines.filter(l=>!l.startsWith('>')).map(l=>l.split(/(?<!\\)\|/));
  const steps=lines.filter(l=>l.startsWith('>')).map(l=>l.slice(1));
  if(guides.has(id)||terms.length!==4||terms.some(t=>t.length!==2)||steps.length!==3||
     !fs.existsSync(out+'/figures/'+plot+'.png')||!alt) throw Error('Check guide '+id);
  guides.set(id,{after,plot,title,alt,terms,steps});
}
function glossary(g){
  return '<dl class="terms">'+g.terms.map(([symbol,meaning])=>
    '<div><dt>'+format(symbol)+'</dt><dd>'+format(meaning)+'</dd></div>').join('')+'</dl>';
}
function diagram(g){
  return '<img class="figure" src="figures/'+g.plot+'.png?v='+version+'" alt="'+escape(g.alt)+'">'+
    '<ol class="steps">'+g.steps.map(t=>'<li>'+format(t)+'</li>').join('')+'</ol>';
}
// Keep chapter and lecture filenames stable for course bookmarks.
// Named breakpoints avoid silent shifts in lesson boundaries when a slide is inserted.
let source, lesson;
for(const line of read('sessions.txt').trim().split('\n').filter(Boolean)){
  if(line.startsWith('# ')){
    source=decks.find(d=>d.id===line.slice(2));
    if(!source || source.sessions) throw Error('Unknown or repeated chapter '+line);
    source.sessions=[];
  }else if(line.startsWith(':')){
    const [title,start,transition]=line.slice(1).split('|');
    const matches=source.pages.filter(p=>p.head===start);
    if(matches.length!==1) throw Error('Expected one starting slide for '+line);
    const letter=String.fromCharCode(65+source.sessions.length);
    lesson={id:source.id+letter,title,transition,start:source.pages.indexOf(matches[0]),extras:[]};
    source.sessions.push(lesson);
  }else{
    lesson.extras.push(parsePage(line));
  }
}
for(const [idx,d] of decks.entries()){
  d.notes='../'+d.chapter+'.html';
  d.pages.forEach(p=>{
    const j=d.parts.findIndex(part=>part.section===p.section);
    const ref=pageLinks.get(p.head) || links[idx][j];
    p.notes=d.notes+(ref?'#'+ref:'');
  });
  if(d.sessions.length<2 || d.sessions[0].start!==0) throw Error('Check sessions for '+d.id);
  for(const [i,s] of d.sessions.entries()){
    const stop=d.sessions[i+1]?.start??d.pages.length;
    if(stop<=s.start || s.extras.length<3 || !s.extras.at(-1).head.startsWith('?')) throw Error(s.id);
    const core=d.pages.slice(s.start,stop);
    const [opener,...practice]=s.extras;
    const guide=guides.get(s.id);
    const after=core.findIndex(p=>p.head===guide?.after);
    if(after<0)throw Error('No figure location for '+s.id);
    const figNote=d.notes+'#fig-read-'+guide.plot;
    s.notes=core[0].notes;
    core.splice(after+1,0,{head:guide.title,kind:'worked',section:'Worked example',fields:[],notes:figNote});
    s.guide=guide;
    s.pages=[{head:'Notation and definitions',kind:'symbols',section:s.title,fields:[],notes:figNote},
      {...opener,section:'Warm-up',notes:s.notes},...core,
      ...practice.map(p=>({...p,section:'Practice',notes:s.notes}))];
    s.parts=plan(s,core);
  }
}

// The numeric title follows the course order. The file IDs stay stable for bookmarks.
const sessions=decks.flatMap(d=>d.sessions);

const url=item=>item.id+'.html?v='+version;
const logos='<span class="course-marks"><img src="georgia-state-mark.svg" alt="Georgia State University" class="gsu"><img src="sleepimon.jpg" alt="Sleepimon" class="sleepimon"></span>';
function plan(s,core){
  const cut=core.findIndex(p=>p.head===s.transition);
  if(cut<1) throw Error('Check outline '+s.id);
  const first=core[0].section===core[cut]?.section?core[0].head:core[0].section;
  const second=core[cut-1].section===core[cut].section?core[cut].head:core[cut].section;
  return [
    [3,'Notation and definitions'], [4,s.pages[1].head],
    [5,first], [5+cut,second], [5+core.length,'Practice and discussion'],
    [s.pages.length+2,'Exit question']
  ];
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
  const outline=s.parts.map(([n,section],i)=>
    '<li><a href="#'+(offset+n)+'"><b>'+(i+1)+'</b><span>'+format(section)+'</span></a></li>').join('');
  slides.push('<section class="outline agenda" data-notes="'+s.notes+'"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; '+label+'</div>'+
    '<h2>Lecture outline</h2><ol>'+outline+'</ol><p><a href="'+s.notes+'">'+d.label+' notes</a> &nbsp; · &nbsp; '+
    '<a href="examples.R" download>R examples</a> &nbsp; · &nbsp; '+
    (combined?'<a href="#1">Chapter outline</a>':'<a href="'+url(d)+'">Full chapter</a>')+'</p></section>');
  for(const [i,p] of s.pages.entries()){
    const ending=i===s.pages.length-1;
    const quiz=p.head.startsWith('?');
    if(ending&&!quiz) throw Error('Missing exit question '+s.id);
    const kind=p.kind||(ending?'closing':p.fields.some(t=>t.startsWith('!'))?'visual':p.fields.some(t=>t.startsWith('%'))?'lab':p.fields.some(t=>t.startsWith('~'))?'interactive':'lesson');
    const head=p.head.replace(/^\?/,'');
    let body=kind==='symbols'?glossary(s.guide):kind==='worked'?diagram(s.guide):quiz?answer(...p.fields):p.fields.map(t=>piece(t,{chapter:d.chapter,currentTitle:head})).join('');
    if(!p.kind){
      const steps=directions.get(head);
      if(!steps)throw Error('Missing steps for '+head);
      body+='<ol class="reasoning" aria-label="Steps">'+steps.map(t=>'<li>'+format(t)+'</li>').join('')+'</ol>';
    }
    if(ending){
      const advance=next?'<a href="'+target+'">Next &nbsp;·&nbsp; '+next.name+' &nbsp; '+next.title+' →</a>':'<a href="../project.html">Project guidelines →</a>';
      body+='<p class="continue"><a href="'+home+'">Lecture list</a>'+advance+'</p>';
    }
    slides.push('<section class="'+kind+'" data-notes="'+p.notes+'"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; '+s.name+' &nbsp; · &nbsp; '+(ending?'Exit question':p.section)+'</div><h2>'+format(head)+'</h2><div class="body">'+body+'</div></section>');
  }
  const figure=offset+slides.findIndex(slide=>slide.includes('class="worked"'))+1;
  return slides.map(slide=>slide.replace('<section ','<section data-key="'+(offset+3)+'" data-chart="'+figure+'" '));
}
function publish(item,slides,outlinePage){
  const title='STAT 8310 · '+item.name+' · '+item.title+' | Chi-Kuang Yeh';
  const home='../index.html#'+item.id;
  const total=slides.length;
  const body=slides.map((s,i)=>s.replace('<section ','<section id="'+(i+1)+'" '+(i?'hidden ':''))).join('\n');
  const demoIds=new Set(Array.from(body.matchAll(/data-demo="([a-z]+)"/g),m=>m[1]));
  const bundles=Array.from(demoIds,id=>{
    if(!fs.existsSync(out+'/plots/'+id+'.js'))throw Error('Missing ggplot2 figures for '+id);
    return '<script defer src="plots/'+id+'.js?v='+version+'"></script>';
  }).join('');
  write(item.id+'.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><meta name="author" content="Chi-Kuang Yeh"><link rel="icon" href="sleepimon.jpg"><link rel="stylesheet" href="katex.css"><link rel="stylesheet" href="slides.css?v='+version+'">'+bundles+'<script defer src="demos.js?v='+version+'"></script><script defer src="slides.js?v='+version+'"></script></head>\n<body><main aria-label="'+title+'">'+logos+body+
    '<footer><a class="back" href="'+home+'" title="Return to the lecture list" aria-label="Return to the lecture list"><span id="counter">1 / '+total+'</span></a><span class="byline">Chi-Kuang Yeh</span><nav aria-label="Presentation controls"><button class="tool" id="symbols" title="Notation (N)" aria-haspopup="dialog">Notation</button><button class="tool" id="chart" title="Worked example (G)" aria-haspopup="dialog">Figure</button><a id="notes" href="'+item.notes+'" target="_blank" rel="noopener">Notes ↗</a><a id="outline" href="#'+outlinePage+'" title="Outline (O)">Outline</a><button id="full" title="Full screen (F)" aria-label="Full screen">⛶</button><button id="prev" aria-label="Previous slide">←</button><button id="next" aria-label="Next slide">→</button></nav></footer><progress aria-label="Lecture progress" max="'+total+'" value="1"></progress><span class="sr" role="status" aria-live="polite"></span></main></body></html>\n');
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
  '<p class="lecturer"><a href="https://chikuang.github.io/">Chi-Kuang Yeh</a></p>\n'+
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
