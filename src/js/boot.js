async function boot(){await prepareSheet();if(s.obs)document.documentElement.className='obs'
for(let p of s.list)images.set(p.url,await decode(p.url))
if(s.mint){portrait=preparePortrait();await loadArtHD();if(isVTuber())await prepareCast(s.avatar)}ui();tab(false);requestAnimationFrame(frame)}
