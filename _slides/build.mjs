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
const decks=[];
let deck,section;
for(const file of ['lectures.txt','simulation.txt','models.txt']){
 for (const line of read(file).trim().split('\n').filter(Boolean)){
  if(line.startsWith('# ')){
    const [title,chapter,group,label]=line.slice(2).split('|');
    deck={title,chapter,group,label,parts:[],pages:[],id:'L'+String(decks.length+1).padStart(2,'0')};
    decks.push(deck);
  }else if(line.startsWith(':')){
    section=line.slice(1);
    deck.parts.push({section,n:deck.pages.length+3});
  }else{
    const [head,...fields]=line.split(/(?<!\\)\|/);
    if(fields.length<2||fields.length>3 || fields.some(t=>t.split('$').length%2===0))throw Error(line);
    deck.pages.push({head,fields,section});
  }
 }
}
const icons=['publication-poster','reference-letter','waterloo-research-map','grant-radar'];
const icon=i=>'<img class="friend" alt="" src="'+icons[i%4]+'-kawaii.png">';
const mark='<img src="georgia-state-mark.svg" alt="Georgia State University" class="gsu">';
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
 const qa=t.split(/(?<=\?)\^/);
 if(qa.length===2)return answer(qa[0],qa[1]);
 return '<p>'+format(t)+'</p>';
}
let directory='<div class="lecturer"><img src="lectures/publication-poster-kawaii.png" alt=""><div><strong>HTML slides created by <a href="https://chikuang.github.io/">Chi-Kuang Yeh</a></strong><small>Select a lecture to present. Use ← and → to navigate, F for full screen and O for the outline.</small></div></div>\n<nav class="lecture-list" aria-label="HTML lecture slides">\n';
const groups=['I','II','III'];let last='',part=0;
for(const [idx,d] of decks.entries()){
 const n=idx+1,len=d.pages.length+2;
 if(d.group!==last){directory+='<div class="part-label">'+groups[part++]+' &nbsp;·&nbsp; '+d.group+'</div>\n';last=d.group;}
 directory+='<a class="topic" id="'+d.id+'" href="lectures/'+d.id+'.html"><b>'+num(n)+'</b><span>'+d.title+'</span><small>'+len+' slides →</small></a>\n';
 const lecture='STAT 8310 &nbsp; · &nbsp; Spring 2027 &nbsp; · &nbsp; Lecture '+n;
 const home='../index.html#'+d.id;
 let slides=['<section class="cover"><div><div class="eyebrow">'+lecture+'</div><h1>'+d.title+'</h1><div class="credit">HTML slides created by <strong>Chi-Kuang Yeh</strong></div><p class="department">Department of Mathematics and Statistics<br>Georgia State University</p></div><div class="art">'+icon(idx)+'<span>'+d.group+'</span></div></section>'];
 slides.push('<section class="outline" hidden><div class="eyebrow">'+lecture+'</div><h2>Lecture outline</h2><ol>'+d.parts.map(({section,n:page},j)=>'<li><a href="#'+page+'"><b>'+n+'.'+(j+1)+'</b> '+section+' <small>'+num(page)+'</small></a></li>').join('')+'</ol><p>Read the <a href="../'+d.chapter+'.html">'+d.label+' notes</a> or <a href="examples.R" download>download the R examples</a>.</p></section>');
 for(const [i,p] of d.pages.entries()){
  d.currentTitle=p.head;
  const j=d.parts.findIndex(v=>v.section===p.section);
  let ending=p.head.startsWith('?');
  let kind=ending?'closing':p.fields.some(s=>s.startsWith('!'))?'visual':p.fields.some(s=>s.startsWith('%'))?'lab':p.fields.some(s=>s.startsWith('~'))?'interactive':'lesson';
  let body=ending?'<div class="finish">'+icon(idx+1)+answer(...p.fields)+'</div>':p.fields.map(t=>piece(t,d)).join('');
  if(ending)body+='<p class="continue"><a href="'+home+'">Lecture list</a>'+(n<decks.length?'<a href="'+decks[n].id+'.html">Next lecture →</a>':'<a href="../project.html">Project guidelines →</a>')+'</p>';
  const ref=links[idx][j];
  slides.push('<section hidden class="'+kind+'" data-notes="../'+d.chapter+'.html'+(ref?'#'+ref:'')+'"><div class="eyebrow">STAT 8310 &nbsp; · &nbsp; Lecture '+n+' &nbsp; · &nbsp; '+n+'.'+(j+1)+' &nbsp; '+p.section+'</div><h2>'+format(p.head.replace(/^\?/,''))+'</h2><div class="body">'+body+'</div></section>');
 }
 const title='STAT 8310 · '+d.title+' | Chi-Kuang Yeh';
 write(d.id+'.html','<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+'</title><meta name="author" content="Chi-Kuang Yeh"><link rel="icon" href="publication-poster-kawaii.png"><link rel="stylesheet" href="katex.css"><link rel="stylesheet" href="slides.css"><script defer src="demos.js"></script><script defer src="slides.js"></script></head>\n<body><main aria-label="'+title+'">'+mark+slides.map((s,i)=>s.replace('<section ','<section id="'+(i+1)+'" ')).join('\n')+
 '<footer><a class="back" href="'+home+'" title="Return to the lecture list" aria-label="Return to the lecture list"><span id="counter">1 / '+len+'</span></a><span class="byline">HTML slides created by Chi-Kuang Yeh</span><nav aria-label="Presentation controls"><a id="notes" href="../'+d.chapter+'.html" target="_blank" rel="noopener">Notes ↗</a><a href="#2" title="Outline (O)">Outline</a><button id="full" title="Full screen (F)" aria-label="Full screen">⛶</button><button id="prev" aria-label="Previous slide">←</button><button id="next" aria-label="Next slide">→</button></nav></footer><progress aria-label="Lecture progress" max="'+len+'" value="1"></progress><span class="sr" role="status" aria-live="polite"></span></main></body></html>\n');
 console.log(d.id,len,d.title);
}
fs.writeFileSync('_list.md','\x60\x60\x60{=html}\n'+directory+'</nav>\n\x60\x60\x60\n');
