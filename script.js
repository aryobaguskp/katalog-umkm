const CONFIG = {
  NAMA_DESA: "Desa Asempapak",
  // Latar halaman Beranda. Isi dengan alamat gambar, misalnya "foto/beranda.jpg".
  // Kosongkan untuk memakai warna dasar (ubah di style.css, variabel --latar-beranda).
  BACKGROUND_BERANDA: "foto/desa2.jpg",
  // Tempel tautan CSV dari Google Sheets (File > Bagikan > Publikasikan ke web).
  // Biarkan kosong untuk melihat data contoh.
  // Cara termudah: isi SHEET_ID dengan kode panjang dari alamat Google Sheets
  // (bagian antara /d/ dan /edit). Sheet harus dibagikan "Siapa saja yang memiliki link: Pelihat".
  SHEET_ID: "1I8-JLTJdbvUnjPa2eqNQ6AwBe-gG69AdOEwDHYsMBs4",
  TAB_UMKM: "umkm",
  TAB_PRODUK: "produk",
  // Cara lain (opsional): tautan CSV dari Publikasikan ke web.
  SHEET_UMKM: "",
  SHEET_PRODUK: ""
};

const CONTOH = {
  umkm: [
    {id:"1",nama:"Warung Bu Sari",kategori:"Jajanan pasar",alamat:"RT 02 RW 01",deskripsi:"Jajanan pasar segar setiap pagi.",wa:"081200000001",maps_url:"",foto_url:""},
    {id:"2",nama:"Keripik Pak Joko",kategori:"Camilan",alamat:"RT 05 RW 02",deskripsi:"Keripik singkong dan pisang.",wa:"081200000002",maps_url:"",foto_url:""},
    {id:"3",nama:"Batik Ibu Rina",kategori:"Kerajinan",alamat:"RT 01 RW 03",deskripsi:"Batik tulis dan cap buatan warga.",wa:"081200000003",maps_url:"",foto_url:""}
  ],
  produk: [
    {umkm_id:"1",nama:"Klepon",deskripsi:"Isi gula merah",harga:"2500",tersedia:"ya"},
    {umkm_id:"1",nama:"Lemper",deskripsi:"",harga:"4000",tersedia:"ya"},
    {umkm_id:"1",nama:"Dadar gulung",deskripsi:"",harga:"2500",tersedia:"tidak"},
    {umkm_id:"2",nama:"Keripik singkong",deskripsi:"Kemasan 250 gram",harga:"15000",tersedia:"ya"},
    {umkm_id:"2",nama:"Keripik pisang",deskripsi:"Kemasan 250 gram",harga:"18000",tersedia:"ya"},
    {umkm_id:"3",nama:"Kain batik cap",deskripsi:"2 meter",harga:"120000",tersedia:"ya"}
  ]
};

let DATA = {umkm:[],produk:[]}, kategoriAktif = "Semua", umkmTerpilih = null;
const $ = id => document.getElementById(id);

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function parseCSV(t){
  const rows=[];let r=[],c="",q=false;
  for(let i=0;i<t.length;i++){
    const ch=t[i];
    if(q){ if(ch=='"'){ if(t[i+1]=='"'){c+='"';i++} else q=false } else c+=ch }
    else if(ch=='"') q=true;
    else if(ch==","){r.push(c);c=""}
    else if(ch=="\n"){r.push(c);rows.push(r);r=[];c=""}
    else if(ch!="\r") c+=ch;
  }
  if(c!==""||r.length){r.push(c);rows.push(r)}
  const h=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
  return rows.filter(x=>x.some(v=>v.trim()!=="")).map(x=>Object.fromEntries(h.map((k,i)=>[k,(x[i]||"").trim()])));
}
function gviz(tab){
  return "https://docs.google.com/spreadsheets/d/"+encodeURIComponent(CONFIG.SHEET_ID)+"/gviz/tq?headers=1&tqx=out:csv&sheet="+encodeURIComponent(tab);
}
async function ambil(url){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
    const res=await fetch(url,{cache:"no-store",signal:controller.signal});
    if(!res.ok) throw new Error("HTTP "+res.status);
    return parseCSV(await res.text());
  }catch(e){
    if(e&&e.name==="AbortError") throw new Error("Waktu habis saat memuat data.");
    throw e;
  }finally{
    clearTimeout(timeout);
  }
}
function nomorWA(n){
  n=String(n||"").replace(/\D/g,"");
  if(n.startsWith("0")) n="62"+n.slice(1);
  else if(n.startsWith("8")) n="62"+n;
  return n;
}
function linkWA(n,teks){const x=nomorWA(n);return x?"https://wa.me/"+x+"?text="+encodeURIComponent(teks):""}
function linkAman(u){return /^https?:\/\//i.test(u||"")?u:""}
function fotoAman(u){return u&&!/^(javascript|data|vbscript):/i.test(u)?u:""}
function rupiah(h){
  const n=Number(String(h).replace(/\D/g,""));
  return n>0?new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n):esc(h);
}
function linkMaps(u){
  return linkAman(u.maps_url)||"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(u.nama+" "+(u.alamat||"")+" "+CONFIG.NAMA_DESA);
}

function kartuProduk(p,u){
  const ada=!/^(tidak|habis|no|false|0)$/i.test(p.tersedia||"ya");
  const foto=fotoAman(p.foto_url);
  const waProduk=ada?linkWA(u.wa,"Halo "+u.nama+", saya ingin memesan "+p.nama+"."):"";
  return '<article class="card kartu-menu"><div class="foto menu-foto">'+(foto?'<img src="'+esc(foto)+'" alt="Foto '+esc(p.nama)+'" loading="lazy">':'<i class="fa-solid fa-utensils" aria-hidden="true"></i>')+'</div>'+
    '<div class="isi"><span class="kat">Menu</span><h3>'+esc(p.nama)+'</h3>'+
    (p.deskripsi?'<p class="desk">'+esc(p.deskripsi)+'</p>':'')+
    '<div class="menu-meta"><span class="hg">'+rupiah(p.harga)+'</span>'+(ada?"":'<span class="habis">Habis</span>')+'</div></div>'+
    (waProduk?'<div class="aksi"><a class="btn b-wa" href="'+esc(waProduk)+'" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Pesan menu ini</a></div>':'')+
    '</article>';
}

function kartu(u){
  const prods=DATA.produk.filter(p=>p.umkm_id===u.id);
  const foto=fotoAman(u.foto_url);
  const menu=prods.map(p=>kartuProduk(p,u)).join("");
  const waUmum=linkWA(u.wa,"Halo "+u.nama+", saya melihat katalog UMKM "+CONFIG.NAMA_DESA+" dan ingin bertanya.");
  return '<article class="card">'+
    '<div class="foto">'+(foto?'<img src="'+esc(foto)+'" alt="Foto '+esc(u.nama)+'" loading="lazy">':esc((u.nama||"?")[0]))+'</div>'+
    '<div class="isi"><span class="kat">'+esc(u.kategori)+'</span><h2>'+esc(u.nama)+'</h2>'+
    (u.alamat?'<p class="alamat"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> '+esc(u.alamat)+'</p>':'')+
    (u.deskripsi?'<p class="desk">'+esc(u.deskripsi)+'</p>':'')+'</div>'+
    '<div class="aksi">'+(waUmum?'<a class="btn b-wa" href="'+esc(waUmum)+'" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp</a>':'')+
    '<a class="btn b-map" href="'+esc(linkMaps(u))+'" target="_blank" rel="noopener"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> Lokasi</a></div></article>'+
    '<section class="menu-section" aria-label="Menu makanan dan minuman"><h2>Menu makanan &amp; minuman</h2>'+
    (menu?'<div class="menu-carousel">'+menu+'</div>':'<p class="desk">Produk belum diisi.</p>')+'</section>';
}

function kartuRingkas(u){
  const foto=fotoAman(u.foto_url);
  return '<article class="card kartu-ringkas">'+
    '<div class="foto">'+(foto?'<img src="'+esc(foto)+'" alt="Foto '+esc(u.nama)+'" loading="lazy">':esc((u.nama||"?")[0]))+'</div>'+
    '<div class="isi"><span class="kat">'+esc(u.kategori)+'</span><h2>'+esc(u.nama)+'</h2>'+
    (u.deskripsi?'<p class="desk">'+esc(u.deskripsi)+'</p>':'')+'</div>'+
    '<div class="aksi"><button class="btn b-map pilih-umkm" type="button" data-id="'+esc(u.id)+'">Lihat informasi lengkap</button></div></article>';
}

function tampil(){
  const q=$("cari").value.trim().toLowerCase();
  const hasil=DATA.umkm.filter(u=>{
    if(kategoriAktif!=="Semua"&&u.kategori!==kategoriAktif) return false;
    if(!q) return true;
    const isi=[u.nama,u.kategori,u.deskripsi].concat(DATA.produk.filter(p=>p.umkm_id===u.id).map(p=>p.nama)).join(" ").toLowerCase();
    return isi.includes(q);
  });
  $("daftar").innerHTML=hasil.map(kartuRingkas).join("");
  $("info").textContent=hasil.length?"":"Tidak ada usaha yang cocok. Coba kata kunci lain.";
}
function bukaDetail(id){
  umkmTerpilih=DATA.umkm.find(u=>u.id===id)||null;
  if(!umkmTerpilih) return;
  $("alat-pencarian").hidden=true;
  $("daftar").hidden=true;
  $("info").hidden=true;
  $("detail-umkm").innerHTML='<button class="kembali" type="button">← Kembali ke daftar UMKM</button>'+kartu(umkmTerpilih);
  $("detail-umkm").hidden=false;
  window.scrollTo(0,0);
}
function kembaliDaftar(){
  umkmTerpilih=null;
  $("detail-umkm").hidden=true;
  $("detail-umkm").innerHTML="";
  $("alat-pencarian").hidden=false;
  $("daftar").hidden=false;
  $("info").hidden=false;
  tampil();
}
function buatChip(){
  const kat=["Semua"].concat([...new Set(DATA.umkm.map(u=>u.kategori).filter(Boolean))]);
  $("chips").innerHTML=kat.map(k=>'<button class="chip" type="button" aria-pressed="'+(k===kategoriAktif)+'">'+esc(k)+'</button>').join("");
  $("chips").querySelectorAll("button").forEach(b=>b.onclick=()=>{kategoriAktif=b.textContent;buatChip();tampil()});
}

async function mulai(){
  $("judul").textContent="UMKM "+CONFIG.NAMA_DESA;
  document.querySelectorAll(".nama-desa").forEach(e=>e.textContent=CONFIG.NAMA_DESA);
  const bg=fotoAman(CONFIG.BACKGROUND_BERANDA);
  if(bg) $("beranda").style.backgroundImage='linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url("'+bg.replace(/"/g,"%22")+'")';
  document.title="Katalog UMKM "+CONFIG.NAMA_DESA;
  $("foot").textContent="Data diperbarui oleh pihak "+CONFIG.NAMA_DESA+".";
  try{
    const uU=CONFIG.SHEET_ID?gviz(CONFIG.TAB_UMKM):CONFIG.SHEET_UMKM;
    const uP=CONFIG.SHEET_ID?gviz(CONFIG.TAB_PRODUK):CONFIG.SHEET_PRODUK;
    if(uU&&uP){
      const [u,p]=await Promise.all([ambil(uU),ambil(uP)]);
      DATA={umkm:u,produk:p};
    } else DATA=CONTOH;
    buatChip();tampil();
  }catch(e){
    $("info").textContent="Data belum bisa dimuat. Periksa tautan Google Sheets di bagian CONFIG, lalu muat ulang halaman.";
  }
}
function pilihTab(){
  const t=(location.hash||"#beranda").slice(1);
  const aktif=["beranda","umkm","tentang"].includes(t)?t:"beranda";
  if(aktif!=="umkm"&&umkmTerpilih) kembaliDaftar();
  document.querySelectorAll(".tab").forEach(x=>x.hidden=x.id!==aktif);
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.dataset.tab===aktif) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  });
  window.scrollTo(0,0);
}
 function setMenuBuka(buka, pindahFokus){
   const mobile=window.matchMedia("(max-width: 600px)").matches;
   const terbuka=mobile&&buka;
   const menu=$("menu-utama"), tombol=$("nav-toggle");
   document.body.classList.toggle("menu-terbuka",terbuka);
   tombol.setAttribute("aria-expanded",String(terbuka));
   tombol.setAttribute("aria-label",terbuka?"Tutup menu":"Buka menu");
   $("nav-scrim").hidden=!terbuka;
   if(mobile){
     menu.setAttribute("aria-hidden",String(!terbuka));
     if(terbuka) menu.removeAttribute("inert");
     else menu.setAttribute("inert","");
   } else {
     menu.removeAttribute("aria-hidden");
     menu.removeAttribute("inert");
   }
   if(pindahFokus){
     $(terbuka?"nav-close":"nav-toggle").focus();
   }
 }
 $("daftar").addEventListener("click",e=>{
  const tombol=e.target.closest(".pilih-umkm");
  if(tombol) bukaDetail(tombol.dataset.id);
});
 $("detail-umkm").addEventListener("click",e=>{
  if(e.target.closest(".kembali")) kembaliDaftar();
});
 const menuMobile=window.matchMedia("(max-width: 600px)");
 $("nav-toggle").addEventListener("click",()=>setMenuBuka(!document.body.classList.contains("menu-terbuka"),true));
 $("nav-close").addEventListener("click",()=>setMenuBuka(false,true));
 $("nav-scrim").addEventListener("click",()=>setMenuBuka(false,true));
 $("menu-utama").addEventListener("click",e=>{
   if(menuMobile.matches&&e.target.closest("a")) setMenuBuka(false,true);
 });
 document.addEventListener("keydown",e=>{
   if(e.key==="Escape"&&document.body.classList.contains("menu-terbuka")) setMenuBuka(false,true);
 });
 window.addEventListener("resize",()=>setMenuBuka(false,false));
 setMenuBuka(false,false);
window.addEventListener("hashchange",pilihTab);
$("cari").addEventListener("input",tampil);
pilihTab();
mulai();
