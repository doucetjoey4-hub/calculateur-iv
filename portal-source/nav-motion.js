(() => {
 const nav=document.querySelector('#sidebar nav');if(!nav)return;
 const indicator=document.createElement('span');
 indicator.className='nav-sliding-outline';indicator.setAttribute('aria-hidden','true');indicator.hidden=true;
 nav.append(indicator);nav.classList.add('has-sliding-outline');
 let frame,placed=false;
 const hide=()=>{indicator.hidden=true;placed=false;indicator.classList.remove('is-ready');};
 const visible=link=>link&&!link.hidden&&link.getClientRects().length&&link.getBoundingClientRect().width>0&&link.getBoundingClientRect().height>0;
 const update=()=>{
  frame=null;
  let active=nav.querySelector('a.active');
  if(!visible(active)){
   active=nav.querySelector('a[href="#commande"]');
   if(visible(active))for(const link of nav.querySelectorAll('a')){
    link.classList.toggle('active',link===active);
    if(link===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
   }
  }
  const box=nav.getBoundingClientRect();
  if(!visible(active)||!box.width||!box.height||getComputedStyle(nav).visibility==='hidden'){hide();return;}
  const rect=active.getBoundingClientRect();
  indicator.style.width=rect.width+'px';indicator.style.height=rect.height+'px';
  indicator.style.borderRadius=getComputedStyle(active).borderRadius;
  indicator.style.transform=`translate3d(${rect.left-box.left-nav.clientLeft}px,${rect.top-box.top-nav.clientTop}px,0)`;
  indicator.hidden=false;
  if(!placed){placed=true;requestAnimationFrame(()=>{if(!indicator.hidden)indicator.classList.add('is-ready');});}
 };
 const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
 const resize=new ResizeObserver(queue);resize.observe(nav);nav.querySelectorAll('a').forEach(link=>resize.observe(link));
 new MutationObserver(changes=>{if(changes.some(change=>change.target!==indicator))queue();}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class','hidden']});
 new MutationObserver(queue).observe(document.querySelector('#app-shell'),{attributes:true,attributeFilter:['hidden','class']});
 nav.addEventListener('transitionend',queue);
 window.addEventListener('resize',queue);window.addEventListener('labo-profile-changed',queue);
 document.fonts?.ready.then(queue);queue();
})();
