const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const homes=[
 {name:'Крона',area:186,photo:8,desc:'Два крыла дома обнимают тихий двор. Через угловое остекление видно дерево, а из кухни можно выйти прямо на террасу. Наверху расположены три спальни.',plans:[[41,24,12,10,6],[24,18,16,13,22]]},
 {name:'Линия',area:154,photo:15,desc:'Узкий фасад обращён к улице. На первом этаже окна гостиной выходят в приватный сад. Второй этаж отдан семье и гостям.',plans:[[32,18,10,11,6],[20,15,14,10,18]]},
 {name:'Рива',area:268,photo:2,desc:'Вилла с широкими свесами кровли и летней столовой под навесом. Внизу есть гостевая спальня, наверху — три спальни и светлая галерея с видом на бассейн.',plans:[[56,32,22,14,10],[38,27,24,17,28]]}];
let current=0,chosen=0;
const meta=h=>h.area+' м²　/　2 этажа　/　'+(h===homes[2]?'4 спальни':'3 спальни');
function slide(i){
 current=(i+3)%3;const h=homes[current];
 all('.photos img').forEach((img,j)=>img.classList.toggle('live',current===j));
 all('#slides button').forEach((btn,j)=>btn.setAttribute('aria-pressed',j===current));
 $('h1').textContent=h.name;$('#meta').textContent=meta(h);
 const scene=$('.scene');scene.classList.remove('enter');void scene.offsetHeight;scene.classList.add('enter')
}
homes.forEach((h,i)=>{
 const b=document.createElement('button');b.innerHTML='<img alt="" src="'+h.photo+'.webp">';b.setAttribute('aria-label','Показать дом «'+h.name+'»');b.onclick=()=>slide(i);$('#slides').append(b);
 const c=document.createElement('button');c.innerHTML='<div>'+b.innerHTML+'</div><h3>'+h.name+'</h3><p>'+meta(h)+'</p>';c.onclick=()=>openHouse(i);$('#grid').append(c);
 $('#model').add(new Option(h.name+' · '+h.area+' м²',i))
});
slide(0);let start;
$('#home').addEventListener('touchstart',e=>start=e.touches[0],{passive:true});
$('#home').addEventListener('touchend',e=>{if(!start)return;let p=e.changedTouches[0],dx=start.clientX-p.clientX;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(start.clientY-p.clientY)*1.5)slide(current+Math.sign(dx));start=null},{passive:true});
function menu(show){$('#nav').classList.toggle('open',show);$('#menu').setAttribute('aria-expanded',show)}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));$('#nav').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);if($('#detail').open||scrollY>100||e.target.matches('input,select'))return;if(e.key==='ArrowRight')slide(current+1);if(e.key==='ArrowLeft')slide(current-1)});
all('#filter button').forEach((b,i)=>b.onclick=()=>{all('#filter button').forEach(z=>z.setAttribute('aria-pressed',b===z));all('#grid button').forEach((c,j)=>c.hidden=i===1?homes[j].area>=200:i===2?homes[j].area<200:false)});
const detail=$('#detail');
function openHouse(i){
 chosen=i;const h=homes[i];$('#title').textContent=h.name+' · '+h.area+' м²';$('#story').textContent=h.desc;$('#cover').style.backgroundImage='url('+h.photo+'.webp)';
 $('#floors').replaceChildren();h.plans.forEach((_,n)=>{let b=document.createElement('button');b.textContent=n+1+' этаж';b.onclick=()=>plan(n);$('#floors').append(b)});plan(0);detail.showModal();detail.scrollTop=0
}
function plan(n){
 const h=homes[chosen],areas=h.plans[n],names=n?['Спальня','Спальня 2','Спальня 3','Ванная','Холл']:['Гостиная','Кухня',chosen===2?'Спальня':'Кабинет','Холл','Санузел'];
 all('#floors button').forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
 let total=areas.reduce((s,v)=>s+v),left=Math.round(560*(areas[0]+areas[1])/total),split=Math.round(365*areas[0]/(areas[0]+areas[1])),right=560-left,rt=areas.slice(2).reduce((s,v)=>s+v),top=Math.round(365*areas[2]/rt),bot=Math.round(365*areas[4]/rt);
 const rects=[[10,10,left,split],[10,10+split,left,365-split],[10+left,10,right,top],[10+left,10+top,right,365-top-bot],[10+left,375-bot,right,bot]];
 $('#plan').innerHTML='<svg viewBox="0 0 580 385" role="group" aria-label="Комнаты этажа">'+rects.map(([x,y,w,t],j)=>`<g transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${names[j]}, ${areas[j]} м²"><rect width="${w}" height="${t}" fill="#f3f2e9" stroke="#28332a" stroke-width="4"/><path d="M${w*.24} ${j<2?0:t}h${w*.44}" stroke="#f5f5f0" stroke-width="5"/><path d="M${w*.24} ${j<2?0:t}h${w*.44}" stroke="#556453"/><text text-anchor="middle" x="${w/2}" y="${t/2-3}" font-size="21">${names[j]}</text><text text-anchor="middle" x="${w/2}" y="${t/2+22}" font-size="18">${areas[j]} м²</text></g>`).join('')+'</svg>';
 const info=$('#legend');info.textContent='На этаже '+total+' м². Выберите комнату на схеме.';
 all('#plan g').forEach((g,j)=>{g.onclick=()=>{all('#plan g rect').forEach((z,i)=>z.setAttribute('fill',i===j?'#d7decd':'#f3f2e9'));info.textContent=names[j]+' · '+areas[j]+' м² — '+Math.round(areas[j]/total*100)+'% площади этажа.'};g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.onclick()}}})
}
$('#show').onclick=()=>openHouse(current);$('#close').onclick=()=>detail.close();detail.onclick=e=>{if(e.target===detail&&e.clientX<detail.getBoundingClientRect().left)detail.close()};
const model=$('#model'),area=$('#area'),level=$('#level'),rub=n=>Number(n).toLocaleString('ru-RU')+' ₽';
function recalc(){
 $('#meters').textContent=area.value+' м²';$('#formula').textContent=area.value+' м² × '+rub(level.value)+'/м²';$('#sum').textContent=rub(area.value*level.value);
 $('#desc').textContent=['Фундамент, несущие конструкции, утеплённая кровля, фасад и окна.','Тёплый контур, инженерные коммуникации внутри дома и подготовка стен и пола.','Включает инженерные системы, чистовую отделку и сантехнику. Без мебели.'][level.selectedIndex]
}
model.onchange=()=>{area.value=homes[model.selectedIndex].area;recalc()};area.oninput=level.onchange=recalc;model.onchange();
$('#price').onclick=()=>{model.selectedIndex=chosen;model.onchange();detail.close();$('#cost').scrollIntoView()};
$('#save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeffFORMA · '+homes[model.selectedIndex].name+'\n'+level.selectedOptions[0].text+'\n'+$('#desc').textContent+'\n'+$('#formula').textContent+' = '+$('#sum').textContent+'\n'+$('aside small').textContent],{type:'text/plain;charset=utf-8'}));a.download='FORMA-'+area.value+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
