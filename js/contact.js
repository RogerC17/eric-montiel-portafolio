/* 0.15 · formulario de contacto: abre WhatsApp oficial (+57 319 4879935) con el mensaje armado */
(function(){
  var form=document.getElementById("consulta"); if(!form) return;
  var WA="https://wa.me/573194879935";
  function val(n){ var el=form.elements[n]; return el ? el.value.replace(/\s+/g," ").trim() : ""; }
  function setErr(name, on){
    var el=form.elements[name], err=document.getElementById("e-"+name);
    if(!el||!err) return;
    err.hidden=!on; el.setAttribute("aria-invalid", on?"true":"false");
    el.closest(".form__field").classList.toggle("is-invalid", on);
  }
  ["nombre","idea"].forEach(function(n){
    form.elements[n].addEventListener("input", function(){ if(val(n)) setErr(n,false); });
  });
  form.addEventListener("submit", function(e){
    e.preventDefault();
    var nombre=val("nombre"), idea=val("idea"), zona=val("zona"), tam=val("tamano");
    var bad=[];
    if(!nombre) bad.push("nombre"); setErr("nombre", !nombre);
    if(!idea) bad.push("idea"); setErr("idea", !idea);
    var msg=form.querySelector(".form__msg");
    if(bad.length){ msg.hidden=true; form.elements[bad[0]].focus(); return; }
    if(tam && !/cm/i.test(tam)) tam += " cm";
    var lines=["Hola Eric, soy "+nombre+".","Quiero consultar un proyecto:","",
      "*Idea:* "+idea,
      "*Zona del cuerpo:* "+(zona||"Por definir"),
      "*Tamaño aproximado:* "+(tam||"Por definir")];
    var url=WA+"?text="+encodeURIComponent(lines.join("\n"));
    var w=window.open(url,"_blank");
    if(w){ try{ w.opener=null; }catch(x){} }
    else { location.href=url; }
    msg.textContent="Abrí WhatsApp con tu mensaje. Si no se abrió, escríbeme al +57 319 4879935.";
    msg.hidden=false;
  });
})();
