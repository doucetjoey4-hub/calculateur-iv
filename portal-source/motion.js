// Mouvement commun aux scripts : mêmes durées et courbes que le CSS (variables de design.css).
// LaboMotion.fast / base / slow (ms), LaboMotion.ease / exit (courbes).
(() => {
  const root = document.documentElement;
  // Lues une seule fois : ces valeurs ne changent pas d'une palette à l'autre. Relire le CSS
  // pendant qu'une page se construit forçait un recalcul complet des styles (~25 ms par lecture).
  const cache = new Map();
  const read = name => {
    if (!cache.has(name)) cache.set(name, getComputedStyle(root).getPropertyValue(name).trim());
    return cache.get(name);
  };
  const time = (name, fallback) => {
    const m = /^(\d*\.?\d+)(ms|s)$/.exec(read(name));
    return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : fallback;
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const exits=new WeakMap(),closingBoxes=new WeakMap();
  function restoreBox(node){
    const saved=closingBoxes.get(node);if(!saved)return;
    for(const [name,value,priority]of saved)if(value)node.style.setProperty(name,value,priority);else node.style.removeProperty(name);
    closingBoxes.delete(node);
  }
  window.LaboMotion = {
    get fast() { return time('--motion-fast', 150); },
    get base() { return time('--motion-base', 220); },
    get slow() { return time('--motion-slow', 300); },
    get ease() { return read('--ease-standard') || 'cubic-bezier(.2,.7,.2,1)'; },
    get exit() { return read('--ease-exit') || 'cubic-bezier(.4,0,1,1)'; },
    get slide() { return time('--motion-slide', 420); },
    get slideEase() { return read('--ease-slide') || 'cubic-bezier(.4,0,.2,1)'; },
    get reduced() { return reduced.matches; },
    cancelExit(node){exits.delete(node);restoreBox(node);},
    // Les transitions de fermeture sont créées à l'image suivante. Ne pas vider ou retirer une fenêtre
    // au seul événement close : sa taille et son fond doivent rester intacts jusqu'à la fin du fondu.
    afterExit(node,clean){
      if(node.open)return;
      const pending=exits.get(node);
      if(pending){pending.callbacks.add(clean);return;}
      const token={callbacks:new Set([clean])};exits.set(node,token);
      requestAnimationFrame(()=>{
        if(exits.get(node)!==token||node.open)return;
        const motions=node.getAnimations().filter(motion=>motion.effect?.target===node&&motion.playState!=='finished'&&motion.effect?.getTiming?.().iterations!==Infinity);
        Promise.allSettled(motions.map(motion=>motion.finished)).then(()=>{
          if(exits.get(node)===token&&!node.open){exits.delete(node);for(const callback of token.callbacks)callback();}
        });
      });
    },
  };
  document.addEventListener('beforetoggle',event=>{
    const node=event.target;if(!(node instanceof HTMLDialogElement))return;
    if(event.newState==='open'){window.LaboMotion.cancelExit(node);return;}
    if(event.newState!=='closed'||reduced.matches||closingBoxes.has(node))return;
    const style=getComputedStyle(node),size={width:style.width,height:style.height};
    closingBoxes.set(node,['width','height'].map(name=>[name,node.style.getPropertyValue(name),node.style.getPropertyPriority(name)]));
    for(const name of ['width','height'])node.style.setProperty(name,size[name]);
  },true);
  document.addEventListener('close',event=>{
    const node=event.target;
    if(node instanceof HTMLDialogElement&&closingBoxes.has(node))window.LaboMotion.afterExit(node,()=>restoreBox(node));
  },true);
  // « Réduire les animations » : le CSS devient instantané (finitions, pages.css) ; les animations
  // lancées par les scripts aussi, ici. Elles se terminent tout de suite dans leur état final.
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (keyframes, options) {
    if (reduced.matches) {
      options = typeof options === 'number' ? 0 : { ...options, duration: 0, delay: 0, endDelay: 0, iterations: 1 };
    }
    return animate.call(this, keyframes, options);
  };
})();
