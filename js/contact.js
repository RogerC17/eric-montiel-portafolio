/* 0.16.2 · formulario de contacto: abre el WhatsApp oficial (+57 319 4879935) con una hoja de consulta estructurada */
(function(){
  var form=document.getElementById("consulta"); if(!form) return;
  var WA="https://wa.me/573194879935";
  var SEP="━━━━━━━━━━━━";
  /* limpia el texto del usuario: quita marcas de formato de WhatsApp (* _ ~ y acento grave) para no romper
     las negritas, recorta espacios y colapsa espacios repetidos */
  function cleanInline(s){ return String(s||"").split("*").join("").split("_").join("").split("~").join("").split(String.fromCharCode(96)).join("").replace(/\s+/g," ").trim(); }
  /* idea: conserva los saltos de línea, pero quita líneas en blanco internas y espacios sobrantes */
  function cleanIdea(s){
    return String(s||"").replace(/\r\n?/g,"\n").split("\n")
      .map(function(l){ return cleanInline(l); })
      .filter(function(l){ return l.length>0; })
      .join("\n");
  }
  function raw(n){ var el=form.elements[n]; return el ? el.value : ""; }
  function setErr(name, on){
    var el=form.elements[name], err=document.getElementById("e-"+name);
    if(!el||!err) return;
    err.hidden=!on; el.setAttribute("aria-invalid", on?"true":"false");
    el.closest(".form__field").classList.toggle("is-invalid", on);
  }
  ["nombre","idea"].forEach(function(n){
    form.elements[n].addEventListener("input", function(){
      var ok = n==="idea" ? cleanIdea(raw(n)) : cleanInline(raw(n));
      if(ok) setErr(n,false);
    });
  });
  function buildMessage(nombre, idea, zona, tam){
    if(tam && /\d/.test(tam) && !/cm/i.test(tam)) tam += " cm";
    var ideaLines=idea.split("\n");
    var rows=["*Nombre:* "+nombre];
    if(ideaLines.length===1) rows.push("*Idea:* "+idea);
    else rows.push("*Idea:*", idea);
    if(zona) rows.push("*Zona del cuerpo:* "+zona);
    if(tam) rows.push("*Tamaño aproximado:* "+tam);
    return ["Hola Eric 👋, te escribo desde tu página web.","",
      "*SOLICITUD DE TATUAJE*", SEP]
      .concat(rows, [SEP, "", "¿Me cuentas disponibilidad y cómo seguimos? ¡Gracias!"]).join("\n");
  }
  form.addEventListener("submit", function(e){
    e.preventDefault();
    var nombre=cleanInline(raw("nombre")), idea=cleanIdea(raw("idea")),
        zona=cleanInline(raw("zona")), tam=cleanInline(raw("tamano"));
    var bad=[];
    if(!nombre) bad.push("nombre"); setErr("nombre", !nombre);
    if(!idea) bad.push("idea"); setErr("idea", !idea);
    var msg=form.querySelector(".form__msg");
    if(bad.length){ msg.hidden=true; form.elements[bad[0]].focus(); return; }
    var url=WA+"?text="+encodeURIComponent(buildMessage(nombre, idea, zona, tam));
    var w=window.open(url,"_blank");
    if(w){ try{ w.opener=null; }catch(x){} }
    else { location.href=url; }
    msg.textContent="Abrí WhatsApp con tu mensaje. Si no se abrió, escríbeme al +57 319 4879935.";
    msg.hidden=false;
  });
})();
