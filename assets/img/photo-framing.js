/* Full-bleed proportional crops. Only the focal point changes; never letterbox. */
(()=>{
 const selector='.hero-side .ph>img,.qcard>img,.mq-pop>img,.ev .thumb>img,.init .pic>img,.stage .bulb>img,.case-tag .bg>img,.post .thumb>img,.impact-bg>img,.person .bg>img,.pillar .pic>img,.plan-media>img,.press-card.a .bg>img,.news-media>img,.ip-about-photo>img,.ip-topic-art>img,.ip-location-photo>img';
 // Head/face regions estimated from the supplied screenshots of these two photos.
 const regions={'34471645':{x:[.08,.99],y:[.43,.83]},'12750687':{x:[.17,.90],y:[.54,.76]}};
 const tracked=new WeakSet(), detected=new WeakMap(), pending=new WeakMap();
 let detector=null;
 // Optional native, on-device face detection, where the browser supports it.
 try{if('FaceDetector' in window)detector=new FaceDetector({fastMode:true,maxDetectedFaces:12});}catch(e){}
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function axis(bounds,visible){
  if(visible>=.9999)return 50;
  const pad=.02,mid=(bounds[0]+bounds[1])/2;
  const lower=Math.max(0,bounds[1]+pad-visible),upper=Math.min(1-visible,bounds[0]-pad);
  const start=lower<=upper?clamp(mid-visible/2,lower,upper):clamp(mid-visible/2,0,1-visible);
  return 100*start/(1-visible);
 }
 function fit(img){
  if(!img.naturalWidth||!img.naturalHeight||!img.clientWidth||!img.clientHeight)return;
  const src=img.currentSrc||img.src,id=src.match(/\/photos\/(\d+)\//)?.[1];
  const box=img.clientWidth/img.clientHeight,ratio=img.naturalWidth/img.naturalHeight;
  const fx=Math.min(1,box/ratio),fy=Math.min(1,ratio/box);
  const match=detected.get(img);
  const region=regions[id]||(match?.src===src?match.region:null);
  // Upper-middle is a conservative default for portraits; center for horizontal crops.
  // Keep both axes adjustable independently, with no extra zoom beyond cover.
  const x=region?axis(region.x,fx):50;
  const y=region?axis(region.y,fy):axis([.16,.48],fy);
  img.style.setProperty('--lund-photo-position',`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  if(!region&&detector&&pending.get(img)!==src&&!src.includes('photo-fallback.svg')){
   pending.set(img,src);
   detector.detect(img).then(faces=>{
    if(!faces.length||(img.currentSrc||img.src)!==src)return;
    const w=img.naturalWidth,h=img.naturalHeight,boxes=faces.map(f=>f.boundingBox);
    const region={x:[clamp(Math.min(...boxes.map(b=>b.x-.12*b.width))/w,0,1),clamp(Math.max(...boxes.map(b=>b.x+1.12*b.width))/w,0,1)],y:[clamp(Math.min(...boxes.map(b=>b.y-.35*b.height))/h,0,1),clamp(Math.max(...boxes.map(b=>b.y+1.15*b.height))/h,0,1)]};
    detected.set(img,{src,region});fit(img);
   }).catch(()=>{});
  }
 }
 const resize=new ResizeObserver(entries=>{for(const e of entries)fit(e.target)});
 function register(img){if(tracked.has(img))return;tracked.add(img);img.classList.add('lund-photo-subject');img.parentElement.classList.add('lund-photo-frame');img.addEventListener('load',()=>fit(img));resize.observe(img);fit(img);}
 function scan(){document.querySelectorAll(selector).forEach(register);}
 scan();new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&r.addedNodes.length))scan();for(const r of records)if(r.type==='attributes'&&tracked.has(r.target))fit(r.target);}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
})();
