(() => {
  const cfg = window.PARFUM_CONFIG || {};
  const configured = cfg.SUPABASE_URL?.startsWith("https://") && !cfg.SUPABASE_URL.includes("PEGA_AQUI") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("PEGA_AQUI");
  const db = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const grid = document.getElementById("productGrid"), cartItems = document.getElementById("cartItems");
  let products = [], cart = JSON.parse(localStorage.getItem("ps-cart") || "[]");
  const money = n => new Intl.NumberFormat("es-EC",{style:"currency",currency:"USD"}).format(Number(n||0));
  const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const wa = (text) => `https://wa.me/${(cfg.WHATSAPP_NUMBER||"").replace(/\D/g,"")}?text=${encodeURIComponent(text)}`;
  function persist(){localStorage.setItem("ps-cart",JSON.stringify(cart));renderCart();}
  function renderProducts(){
    const q=document.getElementById("searchInput").value.toLowerCase(), brand=document.getElementById("brandFilter").value;
    const filtered=products.filter(p=>(`${p.name} ${p.brand||""}`.toLowerCase().includes(q))&&(!brand||p.brand===brand));
    grid.innerHTML=filtered.length?filtered.map(p=>`<article class="product-card"><div class="product-image">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">`:`<span class="product-placeholder">Parfum Society</span>`}</div><div class="product-info"><span class="product-brand">${esc(p.brand||"Fragancia")}</span><h3>${esc(p.name)}</h3><p class="product-desc">${esc(p.description||"Descubre esta fragancia.")}</p><div class="product-bottom"><strong class="product-price">${money(p.price)}</strong><button class="add-button" data-add="${esc(p.id)}" ${Number(p.stock)<=0?"disabled":""}>${Number(p.stock)<=0?"Agotado":"Añadir +"}</button></div></div></article>`).join(""):`<div class="empty-state">No encontramos perfumes con esa búsqueda.</div>`;
    grid.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>addToCart(b.dataset.add)));
  }
  function renderCart(){
    const count=cart.reduce((a,x)=>a+x.qty,0), total=cart.reduce((a,x)=>a+x.price*x.qty,0);
    document.getElementById("cartCount").textContent=count;document.getElementById("cartTotal").textContent=money(total);
    cartItems.innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><div><strong>${esc(x.name)}</strong><small>${esc(x.brand)} · ${money(x.price)}</small></div><div class="qty-controls"><button data-dec="${esc(x.id)}" aria-label="Reducir">−</button><span>${x.qty}</span><button data-inc="${esc(x.id)}" aria-label="Aumentar">+</button></div><button class="remove-item" data-remove="${esc(x.id)}">Quitar</button></div>`).join(""):`<p class="muted">Tu carrito está vacío. Explora la tienda para agregar perfumes.</p>`;
    cartItems.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>changeQty(b.dataset.dec,-1));cartItems.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>changeQty(b.dataset.inc,1));cartItems.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);persist();});
  }
  function addToCart(id){const p=products.find(x=>String(x.id)===String(id));if(!p)return;const old=cart.find(x=>String(x.id)===String(id));if(old)old.qty++;else cart.push({id:String(p.id),name:p.name,brand:p.brand||"",price:Number(p.price),qty:1});persist();document.getElementById("carrito").scrollIntoView({behavior:"smooth"});}
  function changeQty(id,delta){const item=cart.find(x=>String(x.id)===String(id));if(!item)return;item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x!==item);persist();}
  async function loadProducts(){
    if(!db){products=[];grid.innerHTML='<div class="empty-state">La tienda está lista para conectarse. Configura Supabase y agrega tus perfumes desde el panel privado.</div>';return;}
    const {data,error}=await db.from("products").select("id,name,brand,description,price,stock,image_url").eq("active",true).order("created_at",{ascending:false});
    if(error){grid.innerHTML='<div class="empty-state">No se pudo cargar la colección. Revisa la configuración de Supabase.</div>';return;}
    products=data||[];const brands=[...new Set(products.map(p=>p.brand).filter(Boolean))];document.getElementById("brandFilter").innerHTML='<option value="">Todas las marcas</option>'+brands.map(b=>`<option value="${esc(b)}">${esc(b)}</option>`).join("");renderProducts();
  }
  document.getElementById("searchInput").addEventListener("input",renderProducts);document.getElementById("brandFilter").addEventListener("change",renderProducts);
  document.getElementById("checkoutForm").addEventListener("submit",async e=>{
    e.preventDefault();const msg=document.getElementById("checkoutMessage");msg.textContent="";
    if(!cart.length){msg.textContent="Agrega al menos un perfume al carrito.";return;}
    const f=new FormData(e.currentTarget), customer={customer_name:f.get("customer_name").trim(),phone:f.get("phone").trim(),city:f.get("city").trim(),address:f.get("address").trim(),notes:f.get("notes").trim()};
    const total=cart.reduce((a,x)=>a+x.price*x.qty,0), orderCode="PS-"+Date.now().toString().slice(-8);
    if(db){
      const orderId=crypto.randomUUID();
      const {error}=await db.from("orders").insert({id:orderId,...customer,order_code:orderCode,total,status:"Pendiente"});
      if(error){msg.textContent="No se pudo registrar el pedido. Escríbenos por WhatsApp para ayudarte.";return;}
      const items=cart.map(x=>({order_id:orderId,product_id:Number.isFinite(Number(x.id))?Number(x.id):null,product_name:x.name,unit_price:x.price,quantity:x.qty}));
      const {error:itemError}=await db.from("order_items").insert(items);
      if(itemError){msg.textContent="El pedido se creó, pero hubo un problema guardando el detalle. Contáctanos e indica "+orderCode+".";return;}
    }
    const lines=cart.map(x=>`• ${x.name} x${x.qty} — ${money(x.price*x.qty)}`).join("\n");
    const message=`Hola, quiero confirmar este pedido de Parfum Society.\nPedido: ${orderCode}\n\n${lines}\n\nTotal estimado: ${money(total)}\n\nNombre: ${customer.customer_name}\nTeléfono: ${customer.phone}\nCiudad: ${customer.city}\nDirección: ${customer.address}\nNotas: ${customer.notes||"Ninguna"}\n\nPor favor, confirmen disponibilidad, entrega y método de pago.`;
    if(!cfg.WHATSAPP_NUMBER||cfg.WHATSAPP_NUMBER.includes("X")){msg.textContent="Configura el número de WhatsApp en assets/config.js antes de recibir pedidos.";return;}
    window.open(wa(message),"_blank","noopener");cart=[];persist();e.currentTarget.reset();msg.textContent=db?"Pedido registrado. Termina la coordinación por WhatsApp.":"Mensaje preparado. Configura Supabase para guardar pedidos en el panel.";
  });
  document.getElementById("contactWhatsapp").href=cfg.WHATSAPP_NUMBER&&!cfg.WHATSAPP_NUMBER.includes("X")?wa("Hola, quisiera información sobre sus perfumes."):"#";
  document.getElementById("instagramLink").href=cfg.INSTAGRAM_URL||"#";document.getElementById("year").textContent=new Date().getFullYear();
  document.getElementById("menuToggle").onclick=()=>document.getElementById("mainNav").classList.toggle("open");
  document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("mainNav").classList.remove("open")));
  renderCart();loadProducts();
})();
