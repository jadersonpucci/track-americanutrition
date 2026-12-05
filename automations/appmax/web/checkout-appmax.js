// Trechos AN-APPMAX inseridos no checkout (staticData html do workflow AW9QQoFCsunFLsQh, deploy 04/12/2026).
// 1) Antes do fetch(CONFIG.WEBHOOK, ...) no clique de pagar:
      // AN-APPMAX (04/12/2026): com card_provider = 'appmax', o cartao tambem e tokenizado na AppMax. O servidor escolhe o
      // gateway; sem token da AppMax (script fora, erro, assinatura) a venda segue no Pagar.me como sempre.
      if(metodo==='credit_card' && !assinaturaOn && window.anAppmax && window.anAppmax.on){ try{ var amxTok=await window.anAppmax.token(); if(amxTok){ payload.appmax_card_token=amxTok; payload.appmax_ip=window.anAppmax.ip||''; payload.card_holder_name=((document.getElementById('c_name')||{}).value||'').trim(); } }catch(_amx){} }

// 2) Script antes do </body>:
// AN-APPMAX (04/12/2026): carrega o Appmax JS so quando /webhook/appmax-checkout-cfg diz card_provider = 'appmax'.
// Coleta o IP do comprador (obrigatorio na AppMax) e tokeniza o cartao num form escondido com os nomes que o script exige.
(function(){
  var st={ on:false, ready:false, ip:'', pend:null };
  window.anAppmax=st;
  function carregar(cfg){
    try{
      if(!cfg || cfg.card_provider!=='appmax' || !cfg.external_id || !cfg.script) return;
      var fc=document.createElement('form'); fc.setAttribute('data-appmax-customer',''); fc.hidden=true; document.body.appendChild(fc);
      var fk=document.createElement('form'); fk.setAttribute('data-appmax-checkout',''); fk.hidden=true; fk.id='an-amx-card'; fk.method='POST'; fk.setAttribute('autocomplete','off');
      ['card-number','card-holder-name','exp-month','exp-year','cvv'].forEach(function(n){ var i=document.createElement('input'); i.type='hidden'; i.name=n; fk.appendChild(i); });
      fk.addEventListener('submit',function(e){ e.preventDefault(); });
      document.body.appendChild(fk);
      var sc=document.createElement('script'); sc.src=cfg.script; sc.async=true;
      sc.onload=function(){ try{ window.AppmaxScripts.init({ externalId:cfg.external_id,
        onIp:function(o){ st.ip=(o&&o.ip)||''; },
        onTokenize:function(o){ var p=st.pend; st.pend=null; if(p) p.res((o&&o.token)||''); },
        onError:function(){ var p=st.pend; st.pend=null; if(p) p.res(''); } }); st.ready=true; }catch(e){} };
      document.head.appendChild(sc);
      st.on=true;
    }catch(e){}
  }
  st.token=function(){ return new Promise(function(res){
    try{
      if(!st.ready){ res(''); return; }
      var f=document.getElementById('an-amx-card'); if(!f){ res(''); return; }
      var dg=function(id){ return String((document.getElementById(id)||{}).value||'').replace(/\D/g,''); };
      var exp=dg('c_validade');
      var v={ 'card-number':dg('c_number'), 'card-holder-name':String((document.getElementById('c_name')||{}).value||'').trim(), 'exp-month':exp.slice(0,2), 'exp-year':exp.length>4?exp.slice(2):'20'+exp.slice(2,4), 'cvv':dg('c_cvv') };
      var limpar=function(){ Object.keys(v).forEach(function(k){ if(f.elements[k]) f.elements[k].value=''; }); };
      Object.keys(v).forEach(function(k){ if(f.elements[k]) f.elements[k].value=v[k]; });
      var t=setTimeout(function(){ if(st.pend){ st.pend=null; limpar(); res(''); } },15000);
      st.pend={ res:function(x){ clearTimeout(t); limpar(); res(x); } };
      if(f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
    }catch(e){ st.pend=null; res(''); }
  }); };
  try{ fetch('https://n8n.americanutrition.com/webhook/appmax-checkout-cfg').then(function(r){ return r.json(); }).then(carregar).catch(function(){}); }catch(e){}
})();

