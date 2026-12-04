/* Themed background doodles for the guest page */
const DOODLES=[
 /* headphones */ `<svg width="58" height="54" viewBox="0 0 58 54"><path d="M8 34 q0 -28 21 -28 q21 0 21 28" fill="none" stroke="#2B2340" stroke-width="5"/><rect x="3" y="28" width="13" height="22" rx="6" fill="#FF6B57" stroke="#2B2340" stroke-width="3"/><rect x="42" y="28" width="13" height="22" rx="6" fill="#FF6B57" stroke="#2B2340" stroke-width="3"/></svg>`,
 /* pizza */ `<svg width="54" height="54" viewBox="0 0 50 50"><path d="M25 4 L46 44 L4 44 Z" fill="#FFB547" stroke="#2B2340" stroke-width="3" stroke-linejoin="round"/><path d="M4 44 h42" stroke="#C97B2D" stroke-width="5" stroke-linecap="round"/><circle cx="22" cy="30" r="4" fill="#FF6B57"/><circle cx="30" cy="37" r="3" fill="#FF6B57"/><circle cx="18" cy="38" r="2.5" fill="#3CC6A0"/></svg>`,
 /* vinyl record */ `<svg width="54" height="54" viewBox="0 0 54 54"><g class="spin"><circle cx="27" cy="27" r="24" fill="#2B2340"/><circle cx="27" cy="27" r="17" fill="none" stroke="#4A3F63" stroke-width="1.5"/><circle cx="27" cy="27" r="12" fill="none" stroke="#4A3F63" stroke-width="1.5"/><circle cx="27" cy="27" r="8" fill="#FF6B57"/><circle cx="27" cy="27" r="2" fill="#fff"/><path d="M14 14 q4 -4 9 -5" stroke="#ffffff55" stroke-width="2" fill="none"/></g></svg>`,
 /* party popper */ `<svg width="56" height="56" viewBox="0 0 56 56"><path d="M6 50 L18 18 L38 38 Z" fill="#8A5CF6" stroke="#2B2340" stroke-width="3" stroke-linejoin="round"/><path d="M12 34 l10 10 M15 26 l14 14" stroke="#FFD84D" stroke-width="3"/><path d="M30 14 q4 -8 12 -6 M40 22 q8 -2 10 4 M26 6 v-4" stroke="#FF6B57" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="46" cy="10" r="3" fill="#3CC6A0"/><rect x="44" y="34" width="6" height="6" rx="1" fill="#FFB547" transform="rotate(20 47 37)"/></svg>`,
 /* burger */ `<svg width="60" height="44" viewBox="0 0 60 44"><path d="M6 22 q0 -18 24 -18 q24 0 24 18z" fill="#E8A253" stroke="#2B2340" stroke-width="3"/><circle cx="22" cy="12" r="1.5" fill="#fff"/><circle cx="34" cy="10" r="1.5" fill="#fff"/><rect x="4" y="22" width="52" height="7" rx="3" fill="#3CC6A0" stroke="#2B2340" stroke-width="2.5"/><rect x="6" y="29" width="48" height="6" fill="#7A4A2A" stroke="#2B2340" stroke-width="2.5"/><path d="M6 35 h48 q0 7 -8 7 h-32 q-8 0 -8 -7z" fill="#E8A253" stroke="#2B2340" stroke-width="3"/></svg>`,
 /* music notes */ `<svg width="44" height="50" viewBox="0 0 40 50"><path d="M14 40 V8 l22 -5 v32" fill="none" stroke="#8A5CF6" stroke-width="4"/><path d="M14 16 l22 -5" stroke="#8A5CF6" stroke-width="4"/><circle cx="9" cy="40" r="7" fill="#8A5CF6"/><circle cx="31" cy="35" r="7" fill="#8A5CF6"/></svg>`,
 /* mocktail */ `<svg width="46" height="62" viewBox="0 0 46 62"><path d="M4 8 h38 l-19 24 z" fill="#FF8FA3" stroke="#2B2340" stroke-width="3" stroke-linejoin="round"/><path d="M23 32 v22 M12 56 h22" stroke="#2B2340" stroke-width="3" stroke-linecap="round"/><path d="M30 8 l8 -8" stroke="#3CC6A0" stroke-width="3"/><circle cx="10" cy="8" r="6" fill="#FFD84D" stroke="#2B2340" stroke-width="2.5"/></svg>`,
 /* speaker */ `<svg width="42" height="56" viewBox="0 0 42 56"><rect x="3" y="3" width="36" height="50" rx="6" fill="#2B2340"/><circle cx="21" cy="16" r="6" fill="#5BB8FF"/><circle cx="21" cy="36" r="11" fill="#4A3F63" stroke="#5BB8FF" stroke-width="3"/><circle cx="21" cy="36" r="4" fill="#5BB8FF"/></svg>`,
 /* balloon */ `<svg width="46" height="70" viewBox="0 0 46 70"><ellipse cx="23" cy="22" rx="19" ry="21" fill="#FF6B57" stroke="#2B2340" stroke-width="3"/><path d="M15 12 q3 -5 8 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M23 43 q-6 10 2 26" fill="none" stroke="#2B2340" stroke-width="2"/></svg>`,
 /* disco ball */ `<svg width="46" height="58" viewBox="0 0 46 58"><path d="M23 0 v10" stroke="#2B2340" stroke-width="2"/><circle cx="23" cy="32" r="20" fill="#D9DDE8" stroke="#2B2340" stroke-width="3"/><path d="M3 32 h40 M6 22 h34 M6 42 h34 M23 12 v40 M14 14 q-7 18 0 36 M32 14 q7 18 0 36" stroke="#9AA3B8" stroke-width="1.5" fill="none"/><circle cx="16" cy="24" r="3" fill="#fff"/><path d="M40 8 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFD84D"/></svg>`,
];
function placeDoodles(){
  const box=document.getElementById('doodles');box.innerHTML='';
  const wide=window.innerWidth>=760;
  /* wide screens: left & right gutters only. phones: a top band above the badge + bottom corners */
  const spots=wide
    ?[[4,6],[12,30],[3,52],[10,76],[86,5],[83,28],[88,50],[84,74],[4,90],[86,90]]
    :[[3,1.5],[22,3],[42,1],[62,3],[82,1.5],[4,'b'],[80,'b']];
  spots.forEach((p,i)=>{
    const d=document.createElement('div');d.className='doodle';
    d.style.left=p[0]+'%';if(p[1]==='b')d.style.bottom='14px';else d.style.top=wide?p[1]+'%':(10+p[1]*4)+'px';
    d.style.setProperty('--r',(i%2?-12:10)+'deg');
    d.style.animationDelay=(i*0.6)+'s';d.style.animationDuration=(5+i%4)+'s';
    d.innerHTML=DOODLES[i%DOODLES.length];box.appendChild(d);
  });
}
placeDoodles();
let lastWide=window.innerWidth>=760;
window.addEventListener('resize',()=>{const w=window.innerWidth>=760;if(w!==lastWide){lastWide=w;placeDoodles();}});
