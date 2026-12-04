// Guest page: rotates the three animated scenes (Live DJ, food, people).
(function(){
const slides=[...document.querySelectorAll('.slide')], caps=[...document.querySelectorAll('#caption span')], dots=[...document.querySelectorAll('#dots button')];
let cur=0, rot;
function show(i){
  if(i===cur)return;
  slides[cur].classList.add('out');
  slides.forEach((s,k)=>s.classList.toggle('on',k===i));
  caps.forEach((c,k)=>c.classList.toggle('on',k===i));
  dots.forEach((d,k)=>d.classList.toggle('on',k===i));
  const prev=cur;setTimeout(()=>slides[prev].classList.remove('out'),750);
  cur=i;
}
function startRot(){clearInterval(rot);rot=setInterval(()=>show((cur+1)%slides.length),4500)}
dots.forEach((d,k)=>d.onclick=()=>{show(k);startRot()});
startRot();

})();
