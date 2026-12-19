const $=s=>document.querySelector(s), hero=$('.hero'), photos=document.querySelectorAll('.photos img');
const titles=['Глубина<br>цвета','Защита<br>лака','Чистота<br>линий'];
let frame=0, touch;
function change(delta){
 frame=(frame+delta+3)%3;
 photos.forEach((img,i)=>img.classList.toggle('active',frame===i));
 $('h1').innerHTML=titles[frame]+'<span>.</span>';
 $('.count b').textContent='0'+(frame+1);
 $('i').style.setProperty('--pos',(frame+1)*100/3+'%');
}
document.querySelectorAll('.controls button').forEach((btn,i)=>btn.onclick=()=>change(i?1:-1));
hero.ontouchstart=e=>touch=e.touches[0];
hero.ontouchend=e=>{
 if(!touch)return;
 const t=e.changedTouches[0], dx=t.clientX-touch.clientX;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(t.clientY-touch.clientY))change(dx<0?1:-1);
 touch=null;
};
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)hero.onpointermove=e=>{
 const rect=hero.getBoundingClientRect();
 hero.style.setProperty('--x',e.clientX+'px');hero.style.setProperty('--y',e.clientY-rect.top+'px');
};
const split=$('.split'), slider=$('.split input'), modes=document.querySelectorAll('[data-cut]');
function compare(value){
 const cut=Number(value);
 slider.value=cut;
 split.style.setProperty('--cut',cut+'%');
 slider.setAttribute('aria-valuetext',cut+'% до, '+(100-cut)+'% после');
 const margin=100*105/split.clientWidth;
 split.querySelector('strong').hidden=cut<margin;
 split.querySelector('strong+strong').hidden=100-cut<margin;
 $('.line').hidden=cut===0||cut===100;
 modes.forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.cut)===cut));
}
// Keep the native range for keyboard and assistive technology.
// Map drags anywhere on the photo directly to the divider.
let dragId=null;
function dragTo(e){
 const rect=split.getBoundingClientRect();
 compare(Math.max(0,Math.min(100,Math.round((e.clientX-rect.left)*100/rect.width))));
}
split.addEventListener('pointerdown',e=>{
 if(!e.isPrimary || e.button!==0 || dragId!==null)return;
 dragId=e.pointerId;
 split.setPointerCapture(dragId);
 if(e.pointerType==='mouse'){
  e.preventDefault();
  slider.focus({preventScroll:true});
 }
 dragTo(e);
});
split.addEventListener('pointermove',e=>{
 if(e.pointerId===dragId)dragTo(e);
});
function endDrag(e){
 if(e.pointerId!==dragId)return;
 if(e.type==='pointerup')dragTo(e);
 dragId=null;
}
for(const type of ['pointerup','pointercancel','lostpointercapture']){
 split.addEventListener(type,endDrag);
}
slider.oninput=()=>compare(slider.value);
modes.forEach(btn=>btn.onclick=()=>compare(btn.dataset.cut));
$('#zoom').onclick=e=>{
 const active=split.classList.toggle('zoomed');
 e.currentTarget.setAttribute('aria-pressed',active);
 e.currentTarget.textContent=active?'− Уменьшить':'＋ Увеличить';
};
compare(slider.value);
window.addEventListener('resize',()=>compare(slider.value));
const services=[
 ['Керамика',18000,12,9,'После очистки и обезжиривания наносим защитное покрытие. Вода собирается в капли, кузов проще мыть.'],
 ['Полировка',14000,8,10,'Осматриваем покрытие под направленным светом. Подбираем пасту на тестовом участке, чтобы убрать мелкие царапины и вернуть лаку блеск.'],
 ['Защитная плёнка',65000,16,13,'Оклеиваем передний бампер, капот и зеркала прозрачным полиуретаном. Эти зоны первыми встречают гравий на трассе.'],
 ['Детейлинг-мойка',3500,2,8,'Размягчаем дорожный налёт, вручную очищаем диски и кузов. Воду из стыков убираем сжатым воздухом.']
];
const money=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
services.forEach(([name,price,hours,pic,desc],i)=>{
 const d=document.createElement('details');d.name='care';d.open=!i;
 d.innerHTML='<summary>'+name+'</summary><p>'+desc+'</p><a href="#estimate">Добавить в расчёт →</a>';
 d.ontoggle=()=>{if(d.open)$('#detail').src=pic+'.webp'};
 d.querySelector('a').onclick=()=>{boxes[i].checked=true;calculate()};
 $('#list').append(d);
 const label=document.createElement('label');label.className='option';
 label.innerHTML='<input type="checkbox" '+(!i?'checked':'')+'>'+name+'<b></b>';
 $('#options').append(label);
});
const boxes=[...document.querySelectorAll('.option input')],dialog=$('dialog');
function calculate(){
 let total=0,time=0,names=[];
 boxes.forEach((box,i)=>{
 const [name,price,hours]=services[i],sum=price*Number($('#type').value);
 box.nextElementSibling.textContent=money(sum);
 if(box.checked){total+=sum;time+=hours;names.push(name)}
 });
 $('output').textContent=money(total);$('#time').textContent=time?'Время работ ≈ '+time+' ч':'Выберите хотя бы одну услугу';
 $('#book').disabled=!time;
 $('#summary').textContent=[$('#type').selectedOptions[0].textContent,...names,money(total)].join(' · ');
}
$('#estimate').onchange=calculate;calculate();
$('#book').onclick=()=>{
 const now=new Date();now.setDate(now.getDate()+1);
 $('#day').min=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('#day').value=$('#day').min;$('#result').textContent='';$('form').hidden=false;dialog.showModal();
};
$('.close').onclick=()=>dialog.close();
$('form').onsubmit=e=>{
 e.preventDefault();$('form').hidden=true;
 $('#result').textContent='Вы выбрали '+$('#day').value.split('-').reverse().join('.')+' в '+$('#slot').value+'. Данные никуда не отправлены.';
};
