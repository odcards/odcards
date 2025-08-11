let page=1, limit=24;
async function load(){
  const grid = document.getElementById('grid');
  const err = document.getElementById('error');
  err.textContent='';
  grid.innerHTML = '<div class="note">Loading…</div>';
  const offset = (page-1)*limit;
  try{
    const r = await fetch(`/.netlify/functions/ebay-search?limit=${limit}&offset=${offset}&type=all`);
    const data = await r.json();
    if (!r.ok){ throw new Error(JSON.stringify(data)); }
    grid.innerHTML='';
    (data.itemSummaries || []).forEach(it => {
      const img = (it.image && it.image.imageUrl) || (it.thumbnailImages && it.thumbnailImages[0]?.imageUrl) || '';
      const price = it.price ? `${it.price.value} ${it.price.currency}` : '';
      const card = document.createElement('a');
      card.className = 'card'; card.href = it.itemWebUrl; card.target='_blank'; card.rel='noopener';
      card.innerHTML = `<img src="${img}" alt=""><div class="meta"><div>${it.title||''}</div><div class="price">${price||''}</div></div>`;
      grid.appendChild(card);
    });
    document.getElementById('page').textContent = 'Page ' + page;
  }catch(e){
    err.textContent = 'Error loading eBay items:\n' + e.message;
    grid.innerHTML = '';
  }
}
document.getElementById('prev').onclick = ()=>{ if(page>1){ page--; load(); } };
document.getElementById('next').onclick = ()=>{ page++; load(); };
load();
