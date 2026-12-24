const $=s=>document.querySelector(s), app=$('#app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const brl=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const iso=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const br=d=>d?d.split('-').reverse().join('/'):'';
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',3500)};
const COR={'Confirmado':'#22c55e','Concluído':'#8b7cf6','Cancelado':'#e5323e','Em andamento':'#38bdf8'}, cor=s=>COR[s]||'#f59e0b';
const TIPOS='Casamento,Aniversário,Formatura,Festa particular,Evento empresarial,Balada,Evento público,Outros';
const STATUS='Solicitação recebida,Aguardando orçamento,Aguardando confirmação,Confirmado,Em andamento,Concluído,Cancelado';
// campo: [coluna, rótulo, tipo, opções, obrigatório]
const M={
 events:{t:'Eventos',f:[['title','Nome do evento','text','',1],['client_id','Contratante','ref','clients',1],['phone','Telefone','tel'],['date','Data','date','',1],['start_time','Início','time','',1],['end_time','Término','time','',1],['address','Endereço'],['type','Tipo','select',TIPOS],['value','Valor (R$)','number'],['payment_method','Forma de pagamento','select','Pix,Dinheiro,Cartão,Transferência'],['status','Status','select',STATUS],['equipment_needed','Equipamentos necessários','area'],['notes','Observações','area']]},
 clients:{t:'Clientes',f:[['name','Nome','text','',1],['phone','Telefone','tel','',1],['email','E-mail','email'],['address','Endereço'],['notes','Observações','area']]},
 quotes:{t:'Orçamentos',f:[['client_id','Cliente','ref','clients',1],['event_id','Evento','ref','events'],['value','Valor (R$)','number','',1],['extras','Serviços extras','area'],['terms','Condições de pagamento','area'],['valid_until','Válido até','date'],['status','Status','select','Enviado,Aprovado,Recusado']]},
 contracts:{t:'Contratos',f:[['client_id','Cliente','ref','clients',1],['event_id','Evento','ref','events',1],['value','Valor (R$)','number','',1],['terms','Condições acordadas','area','',1],['status','Status','select','Aguardando confirmação,Confirmado,Cancelado']]},
 payments:{t:'Financeiro',f:[['description','Descrição','text','',1],['kind','Tipo','select','Receita,Despesa'],['category','Categoria','select','Sinal de reserva,Parcela,Pagamento integral,Despesa'],['amount','Valor (R$)','number','',1],['date','Vencimento ou data','date','',1],['status','Situação','select','Pendente,Pago'],['installments','Parcelas (só ao criar)','number'],['client_id','Cliente','ref','clients'],['event_id','Evento','ref','events']]},
 songs:{t:'Repertório',f:[['name','Música','text','',1],['artist','Artista'],['genre','Gênero'],['category','Categoria'],['list_type','Lista','select','Playlist,Pedida pelo cliente,Não tocar'],['event_id','Evento','ref','events'],['notes','Observações','area']]},
 equipment:{t:'Equipamentos',f:[['name','Nome','text','',1],['category','Categoria','select','Caixas de som,Controladora,Mesa de som,Microfone,Iluminação,Cabos,Acessórios'],['quantity','Quantidade','number','',1],['available','Disponível','select','Sim,Não'],['notes','Observações','area']]},
 requests:{t:'Pedidos do link',f:[['name','Nome','text','',1],['phone','Telefone','tel','',1],['type','Tipo de evento','select',TIPOS],['date','Data desejada','date','',1],['place','Local','text','',1],['time','Horário','time'],['style','Estilo musical'],['notes','Informações adicionais','area']]}};
const PROFILE=[['name','Nome artístico','text','',1],['bio','Apresentação','area'],['services','Serviços','area'],['event_types','Eventos atendidos','area'],['whatsapp','WhatsApp com DDD','tel'],['photo_url','Link da foto','url'],['media','Links de fotos e vídeos (um por linha)','area']];
let db,user,D={},P={},q='';

const nameOf=(t,id)=>{const r=(D[t]||[]).find(x=>x.id===id);return r?r.name||r.title:''};
function inputs(fields,v={}){return fields.map(([k,l,ty='text',o,req])=>{const a=`name="${k}" ${req?'required':''}`,x=v[k]??'';let c;
 if(ty==='area')c=`<textarea ${a}>${esc(x)}</textarea>`;
 else if(ty==='select')c=`<select ${a}>${o.split(',').map(s=>`<option ${s===x?'selected':''}>${s}</option>`).join('')}</select>`;
 else if(ty==='ref')c=`<select ${a}><option value="">Selecione</option>${(D[o]||[]).map(r=>`<option value="${r.id}" ${r.id===x?'selected':''}>${esc(r.name||r.title)}</option>`).join('')}</select>`;
 else c=`<input ${a} type="${ty}" ${ty==='number'?'step="0.01" min="0"':''} value="${esc(ty==='time'?String(x).slice(0,5):x)}">`;
 return `<label>${l}${c}</label>`}).join('')}
const values=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()||null]));
const span=e=>{const a=new Date(`${e.date}T${e.start_time}`),b=new Date(`${e.date}T${e.end_time}`);if(b<=a)b.setDate(b.getDate()+1);return[a,b]};
const clash=(e,id)=>e.status!=='Cancelado'&&D.events.find(o=>{if(o.id===id||o.status==='Cancelado')return 0;const[a,b]=span(e),[c,d]=span(o);return a<d&&c<b});

function edit(t,id,preset={}){const row=(D[t]||[]).find(r=>r.id===id),d=$('#dlg');
 d.innerHTML=`<form><h2>${row?'Editar':'Novo'}: ${M[t].t}</h2>${inputs(M[t].f,row||preset)}<div class="row"><button class="p">Salvar</button><button type="button" onclick="dlg.close()">Fechar</button></div></form>`;d.showModal();
 d.firstChild.onsubmit=async ev=>{ev.preventDefault();const v=values(ev.target);
  if(t==='events'){const c=clash(v,id);if(c)return toast(`Conflito de horário com "${c.title}" em ${br(c.date)}`)}
  let rows=[v];
  if(t==='payments'){const n=id?1:Math.min(60,Math.max(1,parseInt(v.installments)||1));delete v.installments;
   const cents=Math.round(v.amount*100),base=Math.floor(cents/n);
   rows=Array.from({length:n},(_,i)=>{const x=new Date(v.date+'T12:00'),day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+i);x.setDate(Math.min(day,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return n>1?{...v,date:iso(x),amount:(i<n-1?base:cents-base*(n-1))/100,description:`${v.description} ${i+1}/${n}`}:v})}
  const{error}=id?await db.from(t).update(v).eq('id',id):await db.from(t).insert(rows);
  if(error)return toast('Não foi possível salvar: '+error.message);d.close();toast('Salvo');load()}}
async function del(t,id){if(!confirm('Excluir este registro?'))return;const{error}=await db.from(t).delete().eq('id',id);error?toast('Erro: '+error.message):load()}
function doc(t,id){const r=D[t].find(x=>x.id===id),c=D.clients.find(x=>x.id===r.client_id)||{},e=D.events.find(x=>x.id===r.event_id)||{};
 return[`${t==='quotes'?'ORÇAMENTO':'CONTRATO DE PRESTAÇÃO DE SERVIÇOS'}`,`DJ: ${P.name||''}`,`Cliente: ${c.name||''} ${c.phone||''}`,e.title&&`Evento: ${e.title}, ${br(e.date)}, ${e.start_time.slice(0,5)} às ${e.end_time.slice(0,5)}, ${e.address||''}`,`Valor: ${brl(r.value)}`,r.extras&&`Extras: ${r.extras}`,r.terms&&`Condições: ${r.terms}`,r.valid_until&&`Válido até ${br(r.valid_until)}`,t==='contracts'&&'\nAssinatura do DJ: ____________\n\nAssinatura do cliente: ____________'].filter(Boolean).join('\n')}
function pdf(t,id){const d=$('#dlg');d.innerHTML=`<div id="doc" style="white-space:pre-wrap">${esc(doc(t,id))}</div><div class="row"><button class="p" id="pr">Salvar em PDF</button><button onclick="dlg.close()">Fechar</button></div>`;d.showModal();
 $('#pr').onclick=()=>{const w=open('');if(!w)return toast('Permita pop-ups para gerar o PDF');w.document.write(`<title>${t==='quotes'?'Orçamento':'Contrato'}</title><pre style="white-space:pre-wrap;font:15px/1.6 serif;padding:30px">${$('#doc').innerHTML}</pre>`);w.document.close();w.print()}}
const wa=(p,m)=>{let n=String(p||'').replace(/\D/g,'');if(n.length<=11)n='55'+n;return`https://wa.me/${n}?text=${encodeURIComponent(m)}`};
function history(id){const d=$('#dlg'),h=(t,f)=>`<h2>${M[t].t}</h2>${D[t].filter(x=>x.client_id===id).map(x=>`<div class="it">${esc(f(x))}</div>`).join('')||'<small>Nada registrado</small>'}`;
 d.innerHTML=h('events',e=>`${br(e.date)} ${e.title} (${e.status})`)+h('quotes',r=>`${brl(r.value)} ${r.status}`)+h('payments',p=>`${br(p.date)} ${brl(p.amount)} ${p.status}`)+'<button onclick="dlg.close()">Fechar</button>';d.showModal()}
async function accept(id){const r=D.requests.find(x=>x.id===id);let c=D.clients.find(x=>x.phone===r.phone);
 if(!c){const res=await db.from('clients').insert({name:r.name,phone:r.phone}).select().single();if(res.error)return toast(res.error.message);c=res.data;await load()}
 edit('events',null,{title:`${r.type} de ${r.name}`,client_id:c.id,phone:r.phone,date:r.date,start_time:r.time,address:r.place,type:r.type,status:'Aguardando orçamento',notes:[r.style,r.notes].filter(Boolean).join('. ')})}

const item=(t,r)=>{const title=r.title||r.name||r.description||nameOf('clients',r.client_id);
 const info=[r.date&&br(r.date),r.start_time&&r.start_time.slice(0,5),t==='events'&&nameOf('clients',r.client_id),r.address||r.place,r.phone,r.artist,r.quantity&&'Qtd. '+r.quantity,t==='songs'&&nameOf('events',r.event_id),(r.value||r.amount)&&brl(r.value||r.amount),r.kind].filter(Boolean).join(', ');
 const s=r.status||r.list_type||(r.available&&'Disponível: '+r.available);
 return`<div class="it" style="--c:${cor(r.status)}"><div class="sp"><b>${esc(title)}</b><br><small>${esc(info)}</small></div>${s?`<span class="tag">${esc(s)}</span>`:''}
 ${t==='clients'?`<button onclick="history('${r.id}')">Histórico</button>`:''}${t==='quotes'||t==='contracts'?`<button onclick="pdf('${t}','${r.id}')">PDF</button><a class="btn" target="_blank" href="${esc(wa(D.clients.find(c=>c.id===r.client_id)?.phone,doc(t,r.id)))}">WhatsApp</a>`:''}${t==='requests'?`<button class="p" onclick="accept('${r.id}')">Criar evento</button>`:''}
 <button onclick="edit('${t}','${r.id}')">Editar</button><button onclick="del('${t}','${r.id}')">Excluir</button></div>`};
const list=(t,rows,empty='Nada por aqui ainda.')=>rows.map(r=>item(t,r)).join('')||`<p class="mu">${empty}</p>`;
const card=(h,c,cls='')=>`<section class="card ${cls}"><h2>${h}</h2>${c}</section>`;
const sum=(a,k='amount')=>a.reduce((s,x)=>s+Number(x[k]||0),0);
const kpis=a=>`<div class="kpi">${a.map(([l,v])=>`<div class="card"><small>${l}</small><b>${v}</b></div>`).join('')}</div>`;
const bars=a=>{const m=Math.max(1,...a.map(x=>x[1]));return`<div class="bars">${a.map(([l,v])=>`<div>${v?Math.round(v):''}<i style="height:${v/m*90}px"></i>${l}</div>`).join('')}</div>`};
const area=a=>{const m=Math.max(1,...a.map(x=>x[1])),pt=a.map((x,i)=>`${10+i*56},${100-x[1]/m*85}`);return`<svg class="area" viewBox="0 0 300 118"><defs><linearGradient id="ln"><stop stop-color="#ff9a5a"/><stop offset=".5" stop-color="#ff4d8d"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><path d="M10,100 L${pt.join(' L')} L290,100Z" fill="url(#ln)" opacity=".18"/><polyline points="${pt.join(' ')}" fill="none" stroke="url(#ln)" stroke-width="2.5"/>${a.map((x,i)=>`<circle cx="${10+i*56}" cy="${100-x[1]/m*85}" r="3" fill="#fff"><title>${brl(x[1])}</title></circle><text x="${10+i*56}" y="115">${x[0]}</text>`).join('')}</svg>`};
const dayCell=d=>`<div class="day ${iso(d)===iso()?'hoje':''}">${d.getDate()}${D.events.filter(e=>e.date===iso(d)).map(e=>`<span style="--c:${cor(e.status)}">${esc(e.start_time.slice(0,5)+' '+e.title)}</span>`).join('')}</div>`;
const week=()=>{const s=new Date();s.setDate(s.getDate()-(s.getDay()+6)%7);return Array.from({length:7},(_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d})};
let month=new Date();month.setDate(1);
function move(n){month.setMonth(month.getMonth()+n);render()}
const calendar=()=>{const y=month.getFullYear(),m=month.getMonth();return card(month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),`<div class="row"><button onclick="move(-1)">Anterior</button><button onclick="move(1)">Próximo</button></div><div class="cal">${'DSTQQSS'.split('').map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat(month.getDay())}${Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>dayCell(new Date(y,m,i+1))).join('')}</div>`)};
const soon=()=>D.events.filter(e=>e.date>=iso()&&!['Cancelado','Concluído'].includes(e.status)).sort((a,b)=>(a.date+a.start_time).localeCompare(b.date+b.start_time));
function alerts(){const lim=iso(new Date(Date.now()+3*864e5));return[
 ...D.requests.map(r=>`Novo pedido de orçamento: ${r.name}`),...soon().filter(e=>e.date<=lim).map(e=>`Evento próximo: ${e.title} em ${br(e.date)}`),
 ...D.payments.filter(p=>p.status==='Pendente'&&p.date<=lim).map(p=>`Pagamento pendente: ${p.description}, ${brl(p.amount)}`),
 ...D.contracts.filter(c=>c.status==='Aguardando confirmação').map(c=>`Contrato aguardando: ${nameOf('clients',c.client_id)}`),
 ...D.events.filter(e=>e.updated_at&&e.updated_at!==e.created_at&&Date.now()-new Date(e.updated_at)<864e5).map(e=>`Agenda alterada: ${e.title}`),
 ...D.events.filter(e=>Date.now()-new Date(e.created_at)<864e5).map(e=>`Novo evento: ${e.title}`)]}
function bell(){const d=$('#dlg');d.innerHTML=`<h2>Notificações</h2>${alerts().map(a=>`<div class="it">${esc(a)}</div>`).join('')||'<p>Tudo em dia.</p>'}<button onclick="dlg.close()">Fechar</button>`;d.showModal()}
function dashboard(){const E=D.events,w=week().map(d=>iso(d)),mes=iso().slice(0,7),rec=D.payments.filter(p=>p.kind==='Receita');
 const g=[['Confirmados',['Confirmado','Em andamento'],'#22c55e'],['Concluídos',['Concluído'],'#8b7cf6'],['Cancelados',['Cancelado'],'#e5323e']];
 g.push(['Pendentes',STATUS.split(',').slice(0,3),'#f59e0b']);let a=0;
 const stops=g.map(([,s,c])=>{const n=E.filter(e=>s.includes(e.status)).length,x=a;a+=n/(E.length||1)*100;return`${c} ${x}% ${a}%`}).join(',');
 const months=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return[d.toLocaleDateString('pt-BR',{month:'short'}),sum(rec.filter(p=>p.status==='Pago'&&p.date.startsWith(iso(d).slice(0,7))))]});
 const recent=['events','clients','quotes','payments'].flatMap(t=>D[t].map(r=>({t,r}))).sort((a,b)=>(b.r.updated_at||'').localeCompare(a.r.updated_at||'')).slice(0,6);
 const av=e=>`<span class="av">${esc((nameOf('clients',e.client_id)||e.title||'?')[0].toUpperCase())}</span>`;
 const ev=e=>`<div class="ev" style="--c:${cor(e.status)}">${av(e)}<div><b>${esc(e.title)}</b><br><small>${esc([br(e.date).slice(0,5),nameOf('clients',e.client_id),e.address].filter(Boolean).join(', '))}</small><br><span class="tag">${esc(e.status)}</span></div><button onclick="edit('events','${e.id}')">Abrir</button></div>`;
 const hoje=E.filter(e=>e.date===iso()).sort((a,b)=>a.start_time.localeCompare(b.start_time)),nx=soon();
 const st=[['Eventos hoje',hoje.length],['Aguardando',E.filter(e=>e.status==='Aguardando confirmação').length],['Confirmados',E.filter(e=>e.status==='Confirmado').length],['Nesta semana',E.filter(e=>w.includes(e.date)&&e.status!=='Cancelado').length],['Total de eventos',E.length],['Faturamento do mês',brl(sum(rec.filter(p=>p.date.startsWith(mes))))],['Recebido',brl(sum(rec.filter(p=>p.status==='Pago')))],['A receber',brl(sum(rec.filter(p=>p.status==='Pendente')))]];
 const ring=([l,v],i)=>`<div class="card ring"><div style="--p:${Math.round(v/(E.length||1)*100)}%;--a:${['#22d3ee','#ff4d8d','#a3f76b','#a78bfa'][i]}"><b>${v}</b></div><small>${l}</small></div>`;
 return`<div class="rings">${st.slice(0,4).map(ring).join('')}</div><div class="kpi">${st.slice(4).map(([l,v])=>`<div class="card"><small>${l}</small><b>${v}</b></div>`).join('')}</div>
 <div class="grid"><div class="col">${card('Agenda de hoje',hoje.map(e=>`<div class="tl"><span>${e.start_time.slice(0,5)}</span>${ev(e)}</div>`).join('')||'<p class="mu">Nenhum compromisso hoje.</p>')}${card('Semana',`<div class="cal">${week().map(dayCell).join('')}</div>`)}</div>
 <div class="col">${card('Próximos eventos',(nx.slice(0,7).map(e=>`<div class="tl" style="grid-template-columns:1fr">${ev(e)}</div>`).join('')||'<p class="mu">Nenhum evento futuro.</p>')+`<p style="text-align:center;margin-top:12px"><a class="btn" href="#events">Ver todos os ${E.length} eventos</a></p>`)}</div>
 <div class="col">${card('Status dos eventos',`<div class="donut" style="background:conic-gradient(${E.length?stops:'#222227 0 100%'})">${E.length}</div><div class="leg">${g.map(([l,s,c])=>{const n=E.filter(e=>s.includes(e.status)).length;return`<div style="--c:${c}"><span>${l}</span><b>${n}</b></div><u style="--c:${c};width:${n/(E.length||1)*100}%"></u>`}).join('')}</div>`)}
 ${card('Ações rápidas',`<div class="qa">${[['events','Novo evento'],['clients','Novo cliente'],['quotes','Orçamento'],['payments','Pagamento']].map(([t,l])=>`<button onclick="edit('${t}')">${icon(t)}${l}</button>`).join('')}</div>`)}
 ${card('Recebido em 6 meses',area(months))}
 ${card('Atividades recentes',recent.map(({t,r})=>`<div class="it"><span class="sp">${esc(r.title||r.name||r.description||nameOf('clients',r.client_id))}</span><small>${M[t].t}</small></div>`).join('')||'<p class="mu">Sem atividades.</p>')}</div></div>`}
let from=iso().slice(0,4)+'-01-01',to=iso().slice(0,4)+'-12-31';
function reports(){const P2=D.payments.filter(p=>p.date>=from&&p.date<=to),E=D.events.filter(e=>e.date>=from&&e.date<=to),r=sum(P2.filter(p=>p.kind==='Receita'&&p.status==='Pago')),x=sum(P2.filter(p=>p.kind==='Despesa'&&p.status==='Pago'));
 return card('Período',`<div class="row"><label>De<input type="date" value="${from}" onchange="from=this.value;render()"></label><label>Até<input type="date" value="${to}" onchange="to=this.value;render()"></label><button onclick="csv()">Baixar CSV</button></div>`)+kpis([['Eventos',E.length],['Receitas pagas',brl(r)],['Despesas pagas',brl(x)],['Saldo',brl(r-x)]])+card('Eventos por tipo',bars(TIPOS.split(',').map(t=>[t.split(' ')[0].slice(0,6),E.filter(e=>e.type===t).length])))}
function csv(){const rows=[['Data','Descrição','Tipo','Valor','Situação'],...D.payments.filter(p=>p.date>=from&&p.date<=to).map(p=>[br(p.date),p.description,p.kind,String(p.amount).replace('.',','),p.status])];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(c=>`"${String(c).replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`).join(';')).join('\n')]));a.download='relatorio.csv';a.click()}
const I={dashboard:'M3 11l9-8 9 8M5 10v10h14V10',events:'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0M20 16a3 3 0 11-6 0 3 3 0 016 0',agenda:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',clients:'M9 11a4 4 0 100-8 4 4 0 000 8M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M22 21c0-3-2-5-4-6',quotes:'M6 3h9l4 4v14H6zM9 12h7M9 16h7',contracts:'M6 3h12v18H6zM9 14l2 2 4-4',payments:'M12 3v18M17 7c0-2-2-3-5-3s-5 1-5 3.500 2 3 5 4 5 2 5 4.500-2 4-5 4-5-1-5-3',songs:'M4 14v-2a8 8 0 0116 0v2M4 14h4v6H4zM16 14h4v6h-4z',equipment:'M6 3h12v18H6zM12 17a3 3 0 100-6 3 3 0 000 6M12 7h0',reports:'M4 20V10M10 20V4M16 20v-7M22 20H2',requests:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',settings:'M4 7h16M4 17h16M9 4v6M15 14v6'};
const icon=k=>`<svg viewBox="0 0 24 24"><path d="${I[k]||I.settings}"/></svg>`;
const NAV={dashboard:'Dashboard',events:'Eventos',agenda:'Agenda',clients:'Clientes',quotes:'Orçamentos',contracts:'Contratos',payments:'Financeiro',songs:'Repertório musical',equipment:'Equipamentos',reports:'Relatórios',requests:'Link de divulgação',settings:'Configurações'};
function render(){const k=NAV[location.hash.slice(1)]?location.hash.slice(1):'dashboard';let h;
 if(k==='dashboard')h=dashboard();else if(k==='agenda')h=calendar();else if(k==='reports')h=reports();
 else if(k==='settings')h=card('Seu perfil público',`<form id="prof">${inputs(PROFILE,P)}<button class="p">Salvar perfil</button></form>`)+'<button id="out">Sair da conta</button>';
 else{const link=`${location.origin}${location.pathname}?dj=${user.id}`;
  h=(k==='requests'?card('Seu link',`<p style="word-break:break-all">${link}</p><div class="row"><button onclick="navigator.clipboard.writeText('${link}').then(()=>toast('Link copiado'))">Copiar</button><a class="btn" target="_blank" href="${link}">Abrir página</a></div>`):'')+
  (k==='events'?calendar():'')+card(M[k].t,`<div class="row"><input id="q" placeholder="Pesquisar ou filtrar por status" value="${esc(q)}">${k==='requests'?'':`<button class="p" onclick="edit('${k}')">Adicionar</button>`}</div><div id="ls"></div>`)}
 app.innerHTML=`<nav><b><span class="logo">ılıl </span>${esc(P.name||'Painel DJ')}</b>${Object.entries(NAV).map(([i,l])=>`<a href="#${i}" class="${i===k?'on':''}">${icon(i)}${l}${i==='requests'&&D.requests.length?`<em>${D.requests.length}</em>`:''}</a>`).join('')}</nav><main><div class="top"><button class="menu" onclick="document.querySelector('nav').classList.toggle('open')">Menu</button>${P.photo_url?`<img src="${esc(P.photo_url)}" alt="" width="44" height="44" style="border-radius:50%;object-fit:cover">`:''}<div class="sp"><h1>${k==='dashboard'?`${['Bom dia','Boa tarde','Boa noite'][new Date().getHours()<12&&new Date().getHours()>4?0:new Date().getHours()<18&&new Date().getHours()>4?1:2]}, ${esc(P.name||'DJ')}`:NAV[k]}<i>.</i></h1><small>${new Date().toLocaleDateString('pt-BR',{dateStyle:'full'})}</small>${k==='dashboard'?`<br><small>${D.events.filter(e=>e.date===iso()).length} evento(s) hoje e <b style="color:var(--ac)">${D.events.filter(e=>e.status==='Aguardando confirmação').length+D.requests.length} pendência(s)</b></small>`:''}</div><button onclick="bell()">Avisos (${alerts().length})</button><button class="p" onclick="edit('events')">Novo evento</button></div>${h}</main>`;
 if($('#q')){const show=()=>{q=$('#q').value;$('#ls').innerHTML=list(k,D[k].filter(r=>JSON.stringify([r,nameOf('clients',r.client_id)]).toLowerCase().includes(q.toLowerCase())))};$('#q').oninput=show;show()}
 if($('#prof')){$('#prof').onsubmit=async e=>{e.preventDefault();const{error}=await db.from('profiles').upsert({id:user.id,...values(e.target)});error?toast(error.message):(toast('Perfil salvo'),load())};$('#out').onclick=()=>db.auth.signOut().then(()=>location.reload())}}
async function load(){const r=await Promise.all(Object.keys(M).map(t=>db.from(t).select('*').order('created_at',{ascending:false})));
 const p=await db.from('profiles').select('*').eq('id',user.id).maybeSingle();const bad=[...r,p].find(x=>x.error);if(bad)toast('Erro ao carregar: '+bad.error.message);
 Object.keys(M).forEach((t,i)=>D[t]=r[i].data||[]);P=p.data||{};render()}
const AUTH_ERR={invalid_credentials:'E-mail ou senha incorretos. Se ainda não tem conta, toque em Criar conta.',email_not_confirmed:'Seu e-mail ainda não foi confirmado. Abra o link que enviamos (veja também o spam).',user_already_exists:'Este e-mail já tem conta. Toque em Entrar.',weak_password:'Senha fraca. Use pelo menos 6 caracteres, com letras e números.',over_email_send_rate_limit:'Limite de e-mails atingido. Aguarde cerca de 1 hora.',over_request_rate_limit:'Muitas tentativas. Aguarde alguns minutos.',signup_disabled:'O cadastro está desativado no Supabase.',email_address_invalid:'E-mail inválido.',otp_expired:'O link de confirmação expirou ou já foi usado. Tente entrar ou crie a conta de novo.'};
const authMsg=e=>AUTH_ERR[e.code]||(/invalid login/i.test(e.message)?AUTH_ERR.invalid_credentials:/fetch|network/i.test(e.message)?'Sem conexão com o Supabase. Verifique a internet e o config.js.':'Erro: '+e.message);
function login(first=''){app.innerHTML=`<div class="box"><h1>Painel DJ</h1><form id="lg" novalidate>${inputs([['email','E-mail','email','',1],['password','Senha (mínimo 6)','password','',1]])}<button class="p">Entrar</button><button type="button" id="up">Criar conta</button><p id="msg" role="status" aria-live="polite"></p><button type="button" id="again" hidden>Reenviar e-mail de confirmação</button></form></div>`;
 const f=$('#lg'),say=(t,ok)=>{$('#msg').textContent=t;$('#msg').style.color=ok?'#22c55e':'#ff6b73'},redirect=location.origin+location.pathname;
 const busy=v=>f.querySelectorAll('button').forEach(x=>x.disabled=v);say(first);
 const run=async action=>{const email=f.email.value.trim(),password=f.password.value;
  if(!/^\S+@\S+\.\S+$/.test(email))return say('Digite um e-mail válido.');
  if(action!=='again'&&password.length<6)return say('A senha precisa ter pelo menos 6 caracteres.');
  busy(true);say('Aguarde…',true);
  try{const{data,error}=action==='up'?await db.auth.signUp({email,password,options:{emailRedirectTo:redirect}}):action==='again'?await db.auth.resend({type:'signup',email,options:{emailRedirectTo:redirect}}):await db.auth.signInWithPassword({email,password});
   if(error){$('#again').hidden=error.code!=='email_not_confirmed';return say(authMsg(error))}
   if(action==='again')return say('Se houver cadastro pendente, o e-mail foi reenviado.',true);
   if(data.session){user=data.session.user;say('Tudo certo. Entrando…',true);return await load()}
   if(data.user?.identities?.length===0)return say(AUTH_ERR.user_already_exists);
   $('#again').hidden=false;say('Conta criada! Abra o link enviado ao seu e-mail e depois toque em Entrar.',true)
  }catch(e){say(authMsg(e))}finally{busy(false)}};
 f.onsubmit=e=>{e.preventDefault();run('in')};$('#up').onclick=()=>run('up');$('#again').onclick=()=>run('again')}
async function publicPage(id){const{data:p}=await db.from('profiles').select('*').eq('id',id).maybeSingle();if(!p)return app.innerHTML='<div class="box">Página não encontrada.</div>';
 const links=String(p.media||'').split('\n').map(s=>s.trim()).filter(s=>/^https?:\/\//.test(s));
 app.innerHTML=`<div class="box">${p.photo_url?`<img src="${esc(p.photo_url)}" alt="">`:''}<h1>${esc(p.name)}</h1><p>${esc(p.bio)}</p>${p.services?card('Serviços',esc(p.services)):''}${p.event_types?card('Eventos atendidos',esc(p.event_types)):''}${links.length?card('Fotos e vídeos',links.map((l,i)=>`<p><a class="btn" target="_blank" rel="noopener" href="${esc(l)}">Ver mídia ${i+1}</a></p>`).join('')):''}${p.whatsapp?`<a class="btn card" target="_blank" href="${esc(wa(p.whatsapp,'Olá! Quero um orçamento.'))}">Chamar no WhatsApp</a>`:''}${card('Solicitar orçamento',`<form id="rq">${inputs(M.requests.f)}<button class="p">Solicitar orçamento</button></form>`)}</div>`;
 $('#rq').onsubmit=async e=>{e.preventDefault();const{error}=await db.from('requests').insert({...values(e.target),user_id:id});error?toast('Não foi possível enviar. Tente de novo.'):(e.target.reset(),toast('Pedido enviado'))}}
(async()=>{if(!SUPABASE_URL.startsWith('http'))return app.innerHTML='<div class="box"><h1>Falta conectar o Supabase</h1><p>Edite o arquivo config.js com a URL e a chave anon. Veja o LEIA-ME.</p></div>';
 const back=new URLSearchParams(location.hash.slice(1)).get('error_code');db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);const dj=new URLSearchParams(location.search).get('dj');if(dj)return publicPage(dj);
 onhashchange=()=>{q='';user&&render()};const{data}=await db.auth.getSession();if(data.session){user=data.session.user;load()}else login(back?AUTH_ERR[back]||'Não foi possível confirmar o e-mail.':'')})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js');
