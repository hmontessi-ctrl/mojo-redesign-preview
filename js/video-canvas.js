// Start drawing immediately: cached videos may have fired loadeddata before JS loads.
export function bindVideoCanvas(video,canvas,{
  reduced=matchMedia('(prefers-reduced-motion: reduce)'),
  page=document,requestFrame=requestAnimationFrame,cancelFrame=cancelAnimationFrame,
  Observer=ResizeObserver,pixelRatio=globalThis.devicePixelRatio||1,
}={}){
  const context=canvas.getContext('2d');if(!context)return;
  let frame=0,lastTime=-1;
  const paint=(force=false)=>{
    if(video.readyState<2||!video.videoWidth||!video.videoHeight)return;
    if(!force&&lastTime===video.currentTime)return;
    const scale=Math.max(canvas.width/video.videoWidth,canvas.height/video.videoHeight);
    const width=video.videoWidth*scale,height=video.videoHeight*scale;
    context.drawImage(video,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
    lastTime=video.currentTime;
  };
  const stop=()=>{if(frame)cancelFrame(frame);frame=0;};
  const tick=()=>{frame=0;paint();if(!reduced.matches&&!page.hidden)frame=requestFrame(tick);};
  const start=()=>{paint(true);if(!frame&&!reduced.matches&&!page.hidden)frame=requestFrame(tick);};
  const resize=()=>{const box=canvas.getBoundingClientRect(),scale=Math.min(pixelRatio,2);canvas.width=Math.max(1,Math.round(box.width*scale));canvas.height=Math.max(1,Math.round(box.height*scale));paint(true);};
  new Observer(resize).observe(canvas);resize();
  video.muted=true;video.loop=true;video.playsInline=true;
  const play=()=>{if(reduced.matches||page.hidden){stop();video.pause();paint(true);}else{start();video.play().catch(()=>{});}};
  video.addEventListener('loadeddata',start);
  video.addEventListener('playing',start);
  page.addEventListener('visibilitychange',play);
  reduced.addEventListener?.('change',play);
  if(reduced.matches)video.autoplay=false;
  play();
  return {start,stop,paint};
}
