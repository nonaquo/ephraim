import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const src = name => readFileSync('src/'+name,'utf8');
const data = (name,type) => 'data:'+type+';base64,'+readFileSync('src/'+name).toString('base64');
const scripts=['planner','model','views','forms','calendar','academic','motion','hub','terms','custom','cloud','actions'].map(n=>src(n+'.js')).join('\n');
const html=src('index.html').replace('/*STYLES*/',()=>[src('style.css'),src('calendar.css'),src('motion.css'),src('extension.css')].join('\n'))
.replace('/*SCRIPTS*/',()=>scripts.replace('/*CLOUD_SCRIPT*/',()=>JSON.stringify(src('Code.gs')))).replace('/*BOOK*/',()=>src('mark.svg').trim())
.replace('/*ICONS*/',()=>src('icons.json')).replace('/*LICENSE*/',()=>src('lucide-LICENSE.txt')+'\n'+src('Inter-LICENSE.txt'))
.replaceAll('@FONT@',data('Inter.ttf','font/ttf')).replaceAll('@HERO@',data('campus.webp','image/webp')).replaceAll('@STUDENT@',data('student.webp','image/webp'))
.replaceAll('@LOGO@','data:image/svg+xml,'+encodeURIComponent(src('mark.svg')).replaceAll("'","%27"));
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',html);
console.log('Folio ready:',Math.round(Buffer.byteLength(html)/1024),'KiB');
