document.addEventListener("DOMContentLoaded", () => {
    const KEYS = { cart: "spiceVillaCart", reservations: "spiceVillaReservations", orders: "spiceVillaOrders" };
    let cart = read(KEYS.cart, []);
    const cartCount = document.getElementById("cart-count");
    const cartButton = document.querySelector(".cart-button");
    const reservationForm = document.getElementById("reservation-form");

    function read(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
        catch { return fallback; }
    }
    function save(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); }
        catch (error) { console.warn("Could not save dashboard data in this browser.", error); }
    }
    const getReservations = () => read(KEYS.reservations, []);
    const getOrders = () => read(KEYS.orders, []);
    const esc = value => String(value ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");

    function updateCartCount() {
        if (cartCount) cartCount.textContent = cart.reduce((n, item) => n + (Number(item.quantity) || 1), 0);
        save(KEYS.cart, cart);
    }
    function showToast(message) {
        let toast = document.querySelector(".spice-toast");
        if (!toast) {
            toast = document.createElement("div"); toast.className = "spice-toast";
            Object.assign(toast.style, {position:"fixed",right:"22px",bottom:"22px",zIndex:"9999",padding:"13px 18px",borderRadius:"999px",background:"#211b18",color:"#fff",fontFamily:"DM Sans,sans-serif",fontSize:"14px",fontWeight:"700",boxShadow:"0 10px 30px rgba(0,0,0,.18)",opacity:"0",transform:"translateY(10px)",transition:"all .25s ease"});
            document.body.appendChild(toast);
        }
        toast.textContent = "✓ " + message;
        requestAnimationFrame(() => { toast.style.opacity="1"; toast.style.transform="translateY(0)"; });
        clearTimeout(window.spiceToastTimer);
        window.spiceToastTimer = setTimeout(() => { toast.style.opacity="0"; toast.style.transform="translateY(10px)"; }, 2200);
    }

    function addToCart(name, price) {
        const existing = cart.find(item => item.name === name);
        if (existing) existing.quantity = (Number(existing.quantity) || 1) + 1;
        else cart.push({name, price:Number(price), quantity:1});
        updateCartCount(); showToast(`${name} added to cart`);
    }
    window.addToCart = addToCart;

    function showCart() {
        let modal = document.querySelector(".cart-modal");
        if (!modal) {
            modal = document.createElement("div"); modal.className = "cart-modal";
            Object.assign(modal.style,{position:"fixed",inset:"0",zIndex:"9998",display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",background:"rgba(0,0,0,.55)"});
            document.body.appendChild(modal);
        }
        const total = cart.reduce((sum,item)=>sum+Number(item.price)*(Number(item.quantity)||1),0);
        const items = cart.length ? cart.map((item,i)=>`<div style="display:flex;justify-content:space-between;gap:15px;padding:12px 0;border-bottom:1px solid #eadfd4"><div><strong style="color:#211b18">${esc(item.name)}</strong><div style="font-size:13px;color:#8b817a">₹${Number(item.price)} × ${Number(item.quantity)||1}</div></div><button onclick="removeFromCart(${i})" style="border:0;background:none;color:#b43b22;font-weight:700;cursor:pointer">Remove</button></div>`).join("") : `<p style="text-align:center;color:#8b817a;padding:25px 0">Your cart is empty.</p>`;
        modal.innerHTML = `<div style="width:min(500px,100%);max-height:90vh;overflow:auto;background:#fffaf3;border-radius:22px;padding:25px;box-shadow:0 20px 60px rgba(0,0,0,.25)"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><h2 style="margin:0;color:#211b18;font-family:'Playfair Display',serif">Your Cart</h2><button onclick="closeCart()" type="button" style="border:0;background:#211b18;color:white;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:20px">×</button></div>${items}<div style="display:flex;justify-content:space-between;margin-top:20px;padding-top:15px;border-top:2px solid #eadfd4;font-weight:800;color:#211b18"><span>Total</span><span>₹${total}</span></div><form id="checkout-customer-form" style="margin-top:20px;display:grid;gap:12px"><h3 style="margin:0;color:#211b18">Customer Details</h3><label style="display:grid;gap:6px;color:#211b18;font-weight:700">Full Name<input name="customerName" type="text" placeholder="Enter your full name" required autocomplete="name" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #d9c9b9;border-radius:10px;font:inherit;font-weight:400"></label><label style="display:grid;gap:6px;color:#211b18;font-weight:700">Phone Number<input name="phone" type="tel" placeholder="Enter phone number" required pattern="[0-9+() -]{10,15}" autocomplete="tel" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #d9c9b9;border-radius:10px;font:inherit;font-weight:400"></label><label style="display:grid;gap:6px;color:#211b18;font-weight:700">Delivery Address<textarea name="address" placeholder="House / street, area, city, PIN code" required rows="3" autocomplete="street-address" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #d9c9b9;border-radius:10px;font:inherit;font-weight:400;resize:vertical"></textarea></label><button type="submit" style="width:100%;margin-top:5px;padding:13px;border:0;border-radius:999px;background:#b43b22;color:white;font-weight:800;cursor:pointer">Place Order</button></form></div>`;
        const checkoutForm = modal.querySelector('#checkout-customer-form');
        checkoutForm.addEventListener('submit', event => { event.preventDefault(); checkoutCart(); });
        modal.onclick = event => { if (event.target === modal) closeCart(); };
    }
    function removeFromCart(index) { cart.splice(index,1); updateCartCount(); showCart(); }
    window.removeFromCart = removeFromCart;
    function closeCart() { document.querySelector(".cart-modal")?.remove(); }
    window.closeCart = closeCart;

    function checkoutCart() {
        if (!cart.length) { showToast("Your cart is empty"); return; }
        const form = document.getElementById("checkout-customer-form");
        if (!form) { showToast("Please enter your customer details."); return; }
        if (!form.reportValidity()) return;
        const data = new FormData(form);
        const customerName = String(data.get("customerName") || "").trim();
        const phone = String(data.get("phone") || "").trim();
        const address = String(data.get("address") || "").trim();
        if (!customerName || !phone || !address) { showToast("Please fill in name, phone and address."); return; }
        const orders = getOrders();
        orders.unshift({id:"SV-"+Date.now().toString().slice(-8),customerName,phone,address,items:cart.map(item=>({...item})),total:cart.reduce((s,i)=>s+Number(i.price)*(Number(i.quantity)||1),0),createdAt:new Date().toLocaleString(),status:"New"});
        save(KEYS.orders,orders); cart=[]; updateCartCount(); closeCart();
        showToast("Order placed! Customer details saved in Admin Dashboard."); openAdminDashboard();
    }
    window.checkoutCart = checkoutCart;

    function openAdminDashboard() {
        const dashboard = document.getElementById("admin-dashboard");
        if (!dashboard) return;
        dashboard.hidden = false; renderAdminDashboard();
        dashboard.scrollIntoView({behavior:"smooth",block:"start"});
    }
    window.openAdminDashboard = openAdminDashboard;
    function closeAdminDashboard() { const el=document.getElementById("admin-dashboard"); if(el) el.hidden=true; }
    window.closeAdminDashboard = closeAdminDashboard;

    function renderAdminDashboard() {
        const reservations=getReservations(), orders=getOrders();
        document.getElementById("admin-reservation-count").textContent=reservations.length;
        document.getElementById("admin-order-count").textContent=orders.length;
        document.getElementById("admin-item-count").textContent=orders.reduce((n,o)=>n+(o.items||[]).reduce((m,i)=>m+(Number(i.quantity)||1),0),0);
        document.getElementById("admin-reservations-body").innerHTML=reservations.length ? reservations.map((r,i)=>`<tr><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${esc(r.date)}</td><td>${esc(r.guests)}</td><td>${esc(r.createdAt)}</td><td><span class="admin-status">${esc(r.status||"New")}</span></td><td><button class="admin-action" onclick="updateReservationStatus(${i})">Mark Confirmed</button><button class="admin-action delete" onclick="deleteReservation(${i})">Delete</button></td></tr>`).join("") : '<tr><td colspan="7" class="admin-empty">No reservations yet.</td></tr>';
        document.getElementById("admin-orders-body").innerHTML=orders.length ? orders.map((o,i)=>`<tr><td>${esc(o.id)}</td><td>${esc(o.customerName||"—")}</td><td>${esc(o.phone||"—")}</td><td>${esc(o.address||"—")}</td><td>${(o.items||[]).map(item=>`${esc(item.name)} × ${Number(item.quantity)||1}`).join("<br>")}</td><td>₹${Number(o.total)||0}</td><td>${esc(o.createdAt)}</td><td><span class="admin-status">${esc(o.status||"New")}</span></td><td><button class="admin-action" onclick="updateOrderStatus(${i})">Mark Complete</button><button class="admin-action delete" onclick="deleteOrder(${i})">Delete</button></td></tr>`).join("") : '<tr><td colspan="9" class="admin-empty">No orders yet.</td></tr>';
    }
    window.renderAdminDashboard=renderAdminDashboard;
    window.updateReservationStatus=i=>{const a=getReservations();if(a[i])a[i].status="Confirmed";save(KEYS.reservations,a);renderAdminDashboard();};
    window.deleteReservation=i=>{const a=getReservations();a.splice(i,1);save(KEYS.reservations,a);renderAdminDashboard();};
    window.clearAdminReservations=()=>{if(confirm("Delete all saved reservations?")){save(KEYS.reservations,[]);renderAdminDashboard();}};
    window.updateOrderStatus=i=>{const a=getOrders();if(a[i])a[i].status="Completed";save(KEYS.orders,a);renderAdminDashboard();};
    window.deleteOrder=i=>{const a=getOrders();a.splice(i,1);save(KEYS.orders,a);renderAdminDashboard();};
    window.clearAdminOrders=()=>{if(confirm("Delete all saved orders?")){save(KEYS.orders,[]);renderAdminDashboard();}};

    if (cartButton) cartButton.addEventListener("click",showCart);
    if (reservationForm) {
        const dateInput=reservationForm.querySelector('input[name="reservationDate"]');
        if(dateInput){const d=new Date();dateInput.min=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);}
        reservationForm.addEventListener("submit",event=>{
            event.preventDefault();
            const data=new FormData(reservationForm);
            const record={id:"RES-"+Date.now().toString().slice(-8),name:String(data.get("customerName")||"").trim(),phone:String(data.get("phone")||"").trim(),date:String(data.get("reservationDate")||""),guests:String(data.get("guests")||""),createdAt:new Date().toLocaleString(),status:"New"};
            const reservations=getReservations();reservations.unshift(record);save(KEYS.reservations,reservations);
            reservationForm.reset();showToast(`Table reserved for ${record.name}. Admin dashboard updated.`);
            renderAdminDashboard();openAdminDashboard();
        });
    }

    document.querySelectorAll(".category").forEach(button=>button.addEventListener("click",()=>{
        const selected=button.dataset.category;
        document.querySelectorAll(".category").forEach(btn=>btn.classList.remove("active"));button.classList.add("active");
        document.querySelectorAll(".food-card").forEach(card=>{
            const visible=selected==="all"||card.dataset.category===selected;card.style.display=visible?"":"none";
            if(visible&&card.animate)card.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"translateY(0)"}],{duration:250,easing:"ease-out"});
        });
    }));
    document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener("click",event=>{
        const target=document.querySelector(link.getAttribute("href"));if(!target)return;event.preventDefault();target.scrollIntoView({behavior:"smooth",block:"start"});
    }));
    document.querySelectorAll("img").forEach(img=>img.addEventListener("error",()=>{img.style.background="#f1e8de";img.style.objectFit="cover";img.alt="Spice Villa food image";}));
    updateCartCount();renderAdminDashboard();
});
