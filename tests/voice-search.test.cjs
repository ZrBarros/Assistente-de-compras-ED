const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
// Run with: node tests/voice-search.test.cjs
// Uses the actual application logic with simulated browser events; no real microphone or network.
const html=fs.readFileSync(require('path').join(__dirname,'..','Assistente_Erva_Doce.html'),'utf8');
const js=html.split('<script>')[1].split('</script>')[0].split('// Animação 2.5D')[0];
function el(){return {value:'',innerHTML:'',dataset:{},hidden:false,attributes:{},style:{setProperty(){},removeProperty(){}},classList:{set:new Set(),contains(x){return this.set.has(x)},toggle(x,on){if(on)this.set.add(x);else this.set.delete(x)},remove(x){this.set.delete(x)}},setAttribute(k,v){this.attributes[k]=v},addEventListener(){},focus(){},blur(){},querySelector(){return null},getBoundingClientRect(){return {width:0,height:0}},isConnected:true};}
const screen=el(),shell=el(),field=el(),button=el(),status=el(),results=el(),clear=el(),dialog=el();
dialog.close=()=>{dialog.open=false};dialog.showModal=()=>{dialog.open=true};
const nodes={'#productSearch':field,'#voiceButton':button,'#voiceStatus':status,'#searchResults':results,'.search-clear':clear,'h1':el()};screen.querySelector=s=>nodes[s]||null;
const events={},winEvents={},timers=new Map(),storage=new Map();
const screenEvents={};screen.addEventListener=(type,fn)=>{screenEvents[type]=fn;};let timerId=0,instances=[];
class Recognition{constructor(){instances.push(this)}start(){this.started=true}abort(){this.aborted=true;this.onend?.()}stop(){this.stopped=true;this.onend?.()}}
const idleDialog=el();
idleDialog.showModal=()=>{idleDialog.open=true};
idleDialog.close=()=>{idleDialog.open=false};
const document={hidden:false,body:el(),getElementById:id=>({screen,shell,productDialog:dialog,idleWarning:idleDialog}[id]||el()),addEventListener:(type,fn)=>(events[type]??=[]).push(fn)};
const window={SpeechRecognition:Recognition,location:{search:'',protocol:'http:'},visualViewport:null,innerHeight:900,isSecureContext:false,matchMedia:()=>({matches:false}),addEventListener:(k,f)=>(winEvents[k]??=[]).push(f)};
const ctx=vm.createContext({AbortController,console,window,document,location:window.location,URLSearchParams,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},setTimeout:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearTimeout:id=>timers.delete(id),requestAnimationFrame:()=>0},{microtaskMode:'afterEvaluate'});
vm.runInContext(js+'\nlet mode="";function setAssistantMode(m){mode=m}function syncAssistant(){mode="searching"}',ctx);
const run=x=>vm.runInContext(x,ctx);const latest=()=>instances.at(-1);const say=(r,text,isFinal=true)=>r.onresult({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal})]});
// Catálogo controlado para as consultas de voz e refinamentos da suíte.
run(`window.catalogoLoja={
  buscar:async params=> {
    if(params.limite===100){
      const itens=[
        {id:'101-101',nome:'Aveia em flocos sem glúten',secao:'15',tags:['gluten']},
        {id:'105-105',nome:'Granola sem glúten',secao:'15',tags:['gluten']},
        {id:'106-106',nome:'Pasta de amendoim',secao:'15'},
        {id:'107-107',nome:'Tempero a granel',secao:'18'},
        {id:'102-102',nome:'Farinha de coco a granel',secao:'18'},
        {id:'103-103',nome:'Creatina em cápsulas',secao:'21',tags:['capsule']},
        {id:'104-104',nome:'Creatina em pó',secao:'21',tags:['powder']}
      ].filter(p=>!params.secao||params.secao===p.secao);
      return {itens,total:itens.length};
    }
    const itens=searchCatalog(state.query).map(p=>({...p,nome:p.name,marca:p.brand,categoria:p.desc}));
    return {itens,total:itens.length};
  },
  detalhe:async id=>visibleProducts().find(p=>p.id===id),
  promocoes:async()=>({precos_do_dia:true,data:storeDay.format(new Date()),total:1,
    itens:[{id:'123-123',nome:'Chimichurri',unidade:'KG',preco:'4.00',oferta:{preco:'3.49'}}]})
}`);
const flush=()=>run('void 0');
const hidden=value=>{document.hidden=value;(events.visibilitychange||[]).forEach(f=>f())};
const fire=ms=>{const pair=[...timers].find(([,t])=>t.ms===ms);assert.ok(pair,`timer ${ms}`);timers.delete(pair[0]);pair[1].fn()};
const query=()=>run('state.query');
run('advance({});advance({query:""},6);startVoice()');let r=latest();assert.equal(r.lang,'pt-BR');assert.equal(r.interimResults,true);assert.equal(button.attributes['aria-pressed'],'true');hidden(true);hidden(false);assert.equal(r.aborted,undefined);r.onstart();r.onaudiostart();r.onspeechstart();say(r,'Eu quero pasta de amendoim.');assert.equal(query(),'pasta de amendoim');flush();assert.match(results.innerHTML,/Mandubim/);assert.equal(button.attributes['aria-pressed'],'false');assert.equal(r.stopped,undefined);r.onend();assert.equal(run('voiceRun'),null);console.log('PASS: permission visibility + final transcript → real catalog result');
run('startVoice()');r=latest();r.onstart();r.onaudiostart();say(r,'Chia',false);assert.match(status.innerHTML,/Chia/);r.onend();assert.equal(query(),'Chia');assert.match(results.innerHTML,/Semente de chia preta/);console.log('PASS: partial-only transcript recovered on end');
run('startVoice()');r=latest();r.onstart();r.onaudiostart();r.onspeechstart();r.onresult({resultIndex:1,results:[Object.assign([{transcript:'farinha de'}],{isFinal:true}),Object.assign([{transcript:'aveia'}],{isFinal:true})]});assert.equal(query(),'farinha de aveia');assert.match(results.innerHTML,/Vitalin/);r.onend();console.log('PASS: multiple final segments joined');
run('startVoice()');r=latest();r.onstart();r.onaudiostart();fire(15000);assert.ok(r.aborted);assert.match(status.innerHTML,/não detectou fala/);assert.match(status.innerHTML,/Usar ditado do teclado/);assert.equal(run('voiceRun'),null);console.log('PASS: silent service timeout + keyboard dictation fallback');
run('startVoice()');r=latest();fire(25000);assert.ok(r.aborted);assert.match(status.innerHTML,/não iniciou/);console.log('PASS: permission/service never starts');
run('startVoice()');r=latest();r.onstart();r.onaudiostart();r.onspeechstart();say(r,'creatina',false);fire(15000);assert.equal(query(),'creatina');assert.match(results.innerHTML,/Creapure/);assert.ok(r.aborted);console.log('PASS: partial transcript recovered after missing end event');
run('startVoice()');r=latest();r.onstart();run('stopVoice(true)');say(r,'banana');assert.equal(query(),'creatina');assert.equal(run('voiceRun'),null);console.log('PASS: cancel ignores late recognition results');
run('startVoice()');r=latest();r.onstart();r.onerror({error:'network'});assert.match(status.innerHTML,/sem internet/);console.log('PASS: network error message');
run('startVoice()');r=latest();r.onstart();r.onaudiostart();hidden(true);fire(1800);assert.ok(r.aborted);assert.equal(run('voiceRun'),null);hidden(false);console.log('PASS: active microphone is stopped when app stays hidden');
run('startVoice()');r=latest();r.onstart();run('reset()');say(r,'banana');assert.equal(run('state.step'),0);assert.equal(query(),'');console.log('PASS: return home aborts recording and ignores late results');
const data=JSON.parse(storage.get('erva-doce-metrics-v1'));assert.ok(!JSON.stringify(data).includes('pasta de amendoim'));assert.ok(!JSON.stringify(data).includes('farinha de aveia'));assert.ok(Object.values(data)[0].searches>=4);console.log('PASS: metrics record counts, not transcript text');

// End-to-end simulated recognition through all existing guided states.
function speak(text){run('startVoice()');const r=latest();r.onstart();r.onaudiostart();say(r,text);r.onend();flush();return r;}
const stateValue=key=>run('state.'+key);
run('advance({})');assert.match(screen.innerHTML,/guided-voice/);
speak('Me ajude a escolher');assert.equal(stateValue('step'),2);
speak('Alimentação saudável');assert.equal(stateValue('step'),3);assert.equal(stateValue('category'),'food');
speak('Para o café da manhã');assert.equal(stateValue('need'),'breakfast');assert.equal(stateValue('step'),4);
speak('Sem glúten');speak('Aveia');assert.equal(stateValue('step'),5);assert.equal(stateValue('pref'),'gluten');assert.equal(run('recommend(state).every(p=>p.tags.includes("gluten"))'),true);
console.log('PASS: entire guided path with contextual spoken choices');
speak('Voltar');assert.equal(stateValue('step'),4);speak('Voltar');speak('Aveia');assert.equal(stateValue('step'),5);assert.equal(stateValue('pref'),'any');
speak('Nova escolha');assert.equal(stateValue('step'),1);speak('Suplementos');assert.equal(stateValue('step'),3);assert.equal(stateValue('category'),'supp');
speak('Creatina em cápsulas');assert.equal(stateValue('step'),5);assert.equal(stateValue('need'),'creatine');assert.equal(stateValue('pref'),'capsule');assert.equal(run('recommend(state).map(p=>p.id).join()'),'103-103');
speak('Recomeçar');assert.equal(stateValue('step'),0);console.log('PASS: contextual combined choices, back, new search and reset');
run('advance({})');speak('Onde encontro chia?');assert.equal(stateValue('step'),6);assert.equal(query(),'chia');assert.ok(dialog.open);assert.match(dialog.innerHTML,/Onde encontrar na loja/);run('closeProduct(false)');
speak('Vocês têm creatina?');assert.equal(query(),'creatina');assert.equal(run('visibleProducts().length'),4);
speak('Primeiro produto');assert.ok(dialog.open);run('closeProduct(false)');console.log('PASS: locate product, natural search and ordinal selection');
speak('Quero algo para o café da manhã sem glúten');assert.ok(run('visibleProducts().length')>0);assert.equal(run('visibleProducts().every(p=>p.need.includes("breakfast")&&p.tags.includes("gluten"))'),true);
speak('Produtos a granel sem glúten');assert.equal(run('visibleProducts().map(p=>p.id).join()'),'bulk-flour');
speak('Proteína vegetal');assert.equal(run('visibleProducts().every(p=>p.tags.includes("plant")&&p.category==="supp")'),true);assert.equal(run('visibleProducts().length'),2);
console.log('PASS: composed explicit catalog filters');
const before=query();speak('O que posso tomar para emagrecer?');assert.equal(query(),before);assert.match(status.innerHTML,/orientações de saúde/);
run('newChoice()');speak('Me ajude a escolher');speak('Suplementos');speak('Creatina');assert.equal(stateValue('step'),5);speak('Sem glúten');assert.equal(stateValue('step'),5);assert.match(status.innerHTML,/não está disponível/);
speak('Não quero cápsulas');assert.equal(stateValue('step'),5);console.log('PASS: uncertain/medical requests and unavailable preferences do not silently change choices');

run('newChoice()');speak('1');assert.equal(stateValue('step'),2);speak('2');assert.equal(stateValue('category'),'bulk');assert.equal(stateValue('step'),3);speak('Cozinhar');assert.equal(stateValue('step'),4);speak('Farinha');assert.equal(stateValue('step'),5);speak('Primeira opção');assert.ok(dialog.open);assert.match(dialog.innerHTML,/detailVoiceButton/);speak('Voltar aos resultados');assert.equal(dialog.open,false);assert.equal(stateValue('step'),5);console.log('PASS: spoken numeric choices and modal return without losing guided state');
run('newChoice()');speak('Onde encontro chia?');assert.ok(dialog.open);speak('Nova escolha');assert.equal(dialog.open,false);assert.equal(stateValue('step'),1);speak('Tem creatina?');assert.equal(stateValue('step'),6);speak('Limpar busca');assert.equal(query(),'');console.log('PASS: modal new choice and clearing search by voice');
assert.equal(run('productsCatalog.length'),26);assert.equal(run('searchCatalog("produtos sem glúten").every(p=>p.tags.includes("gluten"))'),true);assert.equal(run('searchCatalog("não quero sem glúten").length'),0);console.log('PASS: catalog count and explicit metadata filters preserved');

speak('Creatina');speak('Só em cápsulas');assert.equal(run('visibleProducts().map(p=>p.id).join()'),'crea-caps');speak('Em pó');assert.equal(run('visibleProducts().length'),3);assert.equal(run('visibleProducts().every(p=>p.tags.includes("powder"))'),true);
run('newChoice()');speak('Suplementos');speak('Creatina');speak('Em pó');assert.equal(stateValue('step'),5);speak('Em cápsulas');assert.equal(stateValue('pref'),'capsule');assert.equal(run('visibleProducts().map(p=>p.id).join()'),'103-103');console.log('PASS: contextual result refinement in direct and guided search');

run('newChoice(); advance({query:""},6); startVoice()');
r=latest();
r.onstart();
assert.match(status.innerHTML,/Preparando o microfone/);
r.onaudiostart();
assert.match(status.innerHTML,/Estou te ouvindo/);
say(r,'Tem creatina?');
assert.match(status.innerHTML,/Ouvi: “Tem creatina”/);
assert.equal(button.disabled,true);
const countBeforeEnd=instances.length;
run('startVoice()');
assert.equal(instances.length,countBeforeEnd);
assert.equal(r.aborted,undefined);
r.onend();
assert.equal(button.disabled,false);
run('startVoice()');
assert.equal(instances.length,countBeforeEnd+1);
r=latest();
r.onstart();
r.onaudiostart();
say(r,'produto inexistente');
assert.match(status.innerHTML,/Ouvi: “produto inexistente”/);
flush();assert.match(status.innerHTML,/Não encontrei no catálogo/);
assert.match(status.innerHTML,/Usar ditado do teclado/);
r.onend();
assert.equal(button.disabled,false);
console.log('PASS: repeated searches wait for microphone release and show final transcript even on no match');


function typeAndSubmit(text){
  field.value=text;
  screenEvents.input({target:{id:'productSearch',value:text}});
  screenEvents.submit({target:{id:'searchForm'},preventDefault(){}});flush();
}

run('newChoice(); advance({query:""},6)');
typeAndSubmit('Vocês vendem aveia?');
assert.equal(query(),'aveia');
assert.ok(run('visibleProducts().length')>=2);
typeAndSubmit('Qual a diferença entre os dois?');
assert.equal(query(),'aveia');
assert.match(results.innerHTML,/Comparação de produtos/);
assert.match(results.innerHTML,/Flocos/);

typeAndSubmit('Só sem glúten');
assert.equal(query(),'aveia sem glúten');
assert.ok(run('visibleProducts().every(p=>p.tags.includes("gluten"))'));
assert.match(results.innerHTML,/Remover filtro sem glúten/);

typeAndSubmit('Onde fica a primeira opção?');
assert.ok(dialog.open);
run('closeProduct(false)');
typeAndSubmit('Preciso de ajuda');
assert.match(results.innerHTML,/Mostre este resumo à equipe/);
assert.match(results.innerHTML,/aveia sem glúten/);

typeAndSubmit('Quero algo');
assert.match(results.innerHTML,/Para qual momento/);
typeAndSubmit('Tem chia?');
assert.equal(query(),'chia');
assert.doesNotMatch(results.innerHTML,/Mostre este resumo|Para qual momento/);
run('reset()');
assert.equal(run('state.textPanel'),undefined);
assert.equal(run('state.searchDraftBase'),undefined);
console.log('PASS: text conversation through the search form, including comparison, refinement, location, clarification, handoff and reset');


run('newChoice(); advance({query:""},6)');
typeAndSubmit('alimentos sem gluten');
assert.equal(run('visibleProducts().length'),5);
assert.equal(run('visibleProducts().every(p=>p.tags.includes("gluten"))'),true);
typeAndSubmit('Onde fica a primeira opção?');
assert.ok(dialog.open);
assert.match(dialog.innerHTML,/Jasmine/);
run('closeProduct(false)');
console.log('PASS: generic food search with a filter and location of the first displayed item');

run('newChoice(); advance({query:""},6)');
field.value='so sem gluten';
screenEvents.input({target:{id:'productSearch',value:field.value}});
fire(300);flush();assert.match(results.innerHTML,/5 produtos/);
screenEvents.submit({target:{id:'searchForm'},preventDefault(){}});flush();
assert.equal(field.value,'so sem gluten');
assert.equal(run('visibleProducts().length'),5);

typeAndSubmit('alimentos sem gluten');
assert.equal(field.value,'alimentos sem gluten');
assert.equal(query(),'alimentos sem gluten');
assert.equal(run('visibleProducts().length'),5);

typeAndSubmit('aveia');
typeAndSubmit('só sem glúten');
assert.equal(query(),'aveia sem glúten');
assert.equal(field.value,'só sem glúten');
assert.ok(run('visibleProducts().length > 0 && visibleProducts().every(p=>p.tags.includes("gluten"))'));
typeAndSubmit('alimentos sem gluten');
assert.equal(field.value,'alimentos sem gluten');
assert.equal(run('visibleProducts().length'),5);
console.log('PASS: standalone filter, successive searches preserve typed text, and contextual refinement still works');

run('newChoice(); advance({query:""},6)');
typeAndSubmit('chia');
speak('Queria alguns alimentos sem glúten');
assert.equal(run('visibleProducts().length'),5);
assert.match(status.innerHTML,/Ouvi: “Queria alguns alimentos sem glúten”/);
assert.match(status.innerHTML,/Encontrei 5 produtos/);
speak('Qual a diferença entre os dois?');
assert.match(results.innerHTML,/Comparação de produtos/);
speak('Onde fica a primeira opção?');
assert.ok(dialog.open);
assert.match(dialog.innerHTML,/Jasmine/);
run('closeProduct(false)');
typeAndSubmit('Eu queria algumas opções sem glúten');
assert.equal(run('visibleProducts().length'),5);
assert.equal(field.value,'Eu queria algumas opções sem glúten');
assert.equal(run('searchCatalog("queria alguns alimentos sem glúten sem lactose").length'),0);
console.log('PASS: natural request is grounded in catalog filters, starts a new search, and supports spoken follow-ups');

window.navigator={userAgent:'Mozilla/5.0 (Macintosh) Version/27.2 Safari/605.1.15',maxTouchPoints:5};
window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
let prompt,cancelled=0;
window.speechSynthesis={speak(value){prompt=value;},cancel(){cancelled++;}};
run('newChoice(); advance({query:""},6)');
for(const text of ['Tem creatina?', 'Só em cápsulas', 'Tem aveia?']){
  run('startVoice()');
  r=latest();
  assert.equal(prompt.text,'Pode falar.');
  assert.equal(r.started,undefined);
  prompt.onend();
  assert.equal(r.started,true);
  r.onaudiostart();
  say(r,text);
  assert.equal(button.disabled,true);
  assert.equal(r.stopped,undefined);
  assert.equal(r.aborted,undefined);
  r.onend();
  assert.equal(button.disabled,false);
}
assert.equal(query(),'aveia');
run('startVoice()');
r=latest();
const latePromptEnd=prompt.onend;
run('reset()');
latePromptEnd();
assert.equal(r.started,undefined);
assert.equal(cancelled,1);
assert.equal(run('voiceRun'),null);
console.log('PASS: iPad waits for its audio cue, accepts three consecutive requests and cancels a pending cue on reset');

// Exercita o módulo real do mascote sem reproduzir áudio nem capturar o microfone.
const mascotJs=fs.readFileSync(require('path').join(__dirname,'..','plim-plim','personagem.js'),'utf8');
const audioButton=el(),mascotArt=el(),mascotHeader=el();
const voiceLines=[];
let toggleSound;
audioButton.addEventListener=(type,fn)=>{if(type==='click')toggleSound=fn};
document.createElement=tag=>tag==='button'?audioButton:{...el(),getContext:()=>({})};
document.querySelector=selector=>selector==='header'?mascotHeader:null;
shell.querySelector=selector=>selector==='.art'?mascotArt:null;
for(const parent of [shell,mascotArt,mascotHeader])parent.append=child=>{child.parentElement=parent};
ctx.Image=class {};
window.speechSynthesis.speak=value=>{voiceLines.push(value.text);prompt=value};
run(mascotJs+'\nconst motionTitle={},motionDescription={};plim=criarPlimPlim();syncAssistant=()=>plim.sync();');
run('advance({query:"aveia"},6)');
const markup=run('searchResultsMarkup()');
const cards=[...markup.matchAll(/data-action="product"/g)];
const compare=markup.indexOf('data-action="compare-search"');
assert.ok(compare>=0 && compare<cards[0].index && cards.length>=3);
run('plim.selected=()=>{}; openProduct(visibleProducts()[0].id,null)');
fire(22000);
assert.ok(idleDialog.open && dialog.open);
run('armIdle()');
assert.ok(!idleDialog.open && dialog.open);
fire(22000);
fire(30000);
assert.ok(!idleDialog.open && !dialog.open);
assert.equal(stateValue('step'),0);
console.log('PASS: comparison above uninterrupted product list, idle warning, resume details and timeout');

// MP3 no atendimento. Falas sem arquivo ficam na tela.
let player;
window.Audio=class {
  constructor(){player=this;}
  play(){this.playing=true;this.onplaying?.();return Promise.resolve();}
  pause(){this.playing=false;this.onpause?.();}
};
run('plim=criarPlimPlim()');
toggleSound({stopPropagation(){}});
assert.match(player.src,/boas-vindas\.mp3$/);
run('plim.greet()');
assert.match(player.src,/vamos-la\.mp3$/);
run('advance({})');
assert.match(player.src,/menu\.mp3$/);
run('advance({},2)');
assert.equal(player.playing,false);
assert.equal(voiceLines.length,0);
run('advance({query:""},6)');
assert.match(player.src,/busca\.mp3$/);
run('submitTextSearch("aveia")');
assert.match(player.src,/resultados\.mp3$/);
run('startVoice()');
assert.equal(player.playing,false);
assert.equal(voiceLines.at(-1),'Pode falar.');
r=latest();prompt.onend();r.onaudiostart();say(r,'Tem creatina?');
assert.equal(player.playing,false);
r.onend();flush();
assert.equal(player.playing,true);
assert.match(player.src,/resultados\.mp3$/);
player.onerror();
assert.deepEqual(voiceLines,['Pode falar.']);
assert.equal(player.playing,false);
run('reset()');
assert.equal(audioButton.attributes['aria-pressed'],'false');
console.log('PASS: recorded audio, microphone coordination and no synthesized narration');

// A vitrine usa o mesmo cadastro da gestão e não altera as recomendações.
run("plim.selected=()=>{};reset();advance({});menuOptions.push(['offers','Promoções na loja','Ofertas']);applyVoiceIntent(voiceIntent('ofertas'))");
assert.equal(run('state.step'),7);
assert.equal(run('visibleProducts().length'),1);
assert.match(results.innerHTML,/3,49/);
run("applyVoiceIntent(voiceIntent('primeiro'))");
assert.match(dialog.innerHTML,/Chimichurri/);
assert.doesNotMatch(dialog.innerHTML,/Exemplo do site/);
run("closeProduct(false);back()");
assert.equal(run('state.step'),1);
run("window.catalogoLoja.promocoes=async()=>({precos_do_dia:true,data:storeDay.format(new Date()),itens:[],total:0});selectVoiceChoice('offers')");
assert.match(results.innerHTML,/Nenhuma promoção/);
console.log('PASS: API promotions, detail, back and empty list');

// Medir a chegada só após transferir o botão de áudio para o cabeçalho.
run('reset()');
assert.equal(audioButton.parentElement,shell);
const entryMeasurements=[];
mascotArt.getBoundingClientRect=()=>{
  entryMeasurements.push(audioButton.parentElement);
  return {left:0,top:0,width:240,height:250};
};
mascotArt.getAnimations=()=>[];
mascotArt.animate=()=>{};
run('((classicHome)=>{const renderMenu='+run('render.toString()')+';state.step=1;renderMenu() })(true)');
assert.equal(entryMeasurements.length,2);
assert.equal(entryMeasurements[0],shell);
assert.equal(entryMeasurements[1],mascotHeader);
console.log('PASS: mascot entry measures final layout after audio moves to header');

run(`newChoice();advance({query:''},6);
window.catalogoLoja.buscar=async()=>{throw Object.assign(new Error(),{status:503})};
updateSearch('chia')`);
assert.match(results.innerHTML,/Tentar novamente/);
assert.match(results.innerHTML,/Falar com a equipe/);
assert.doesNotMatch(results.innerHTML,/Nenhum produto encontrado/);
run(`window.catalogoLoja.buscar=async()=>({precos_do_dia:false,total:1,itens:[
  {nome:'<teste>',id:'123-456',preco:'39.00',unidade:'KG',oferta:{preco:'24.99'}}
]});updateSearch('chia')`);
assert.match(results.innerHTML,/&lt;teste&gt;/);
assert.doesNotMatch(results.innerHTML,/39,00|24,99/);
run(`let resolveOld;
window.catalogoLoja.buscar=()=>new Promise(resolve=>{resolveOld=resolve});
updateSearch('chia')`);
run('reset();resolveOld({total:1,itens:[{id:"123-456",nome:"Chia"}]})');
assert.equal(run('catalogRows.length'),0);
assert.equal(query(),'');
console.log('PASS: 503, stale prices, escaped names, delayed response after reset');

run(`sections=[{id:'18',nome:'A GRANEL',total:603},{id:'21',nome:'SUPLEMENTOS',total:2752},
 {id:'30',nome:'SHAMPOO',total:14},{id:'999',nome:'<NOVA>',total:1}];
let lastParams;
window.catalogoLoja.buscar=async params=>{
  lastParams=params;
  return {total:1,itens:[{id:'801-801',nome:'Produto da loja',secao:params.secao}]}
};
advance({});selectVoiceChoice('guide')`);
assert.equal(run('guideFamilies().flatMap(([key])=>familySections(key)).length'),4);
assert.match(screen.innerHTML,/Outras seções/);
assert.match(run("catalogControls()"),/&lt;nova&gt;/);
run('selectVoiceChoice("care");applyVoiceIntent(voiceIntent("Shampoo"))');
assert.equal(run('lastParams.secao'),'30');
assert.equal(run('lastParams.limite'),100);
assert.equal(run('visibleProducts()[0].id'),'801-801');
run('back();back();selectVoiceChoice("bulk");selectNeed("breakfast")');
assert.equal(run('lastParams.secao'),'18');
assert.equal(run('lastParams.q'),'');
run('back()');
assert.equal(stateValue('step'),3);
run('newChoice();selectVoiceChoice("search")');
assert.equal(run('state.section'),undefined);
assert.doesNotMatch(run('searchResultsMarkup()'),/compare-search|handoff-search/);
run('selectVoiceChoice("guide")');
assert.equal(stateValue('step'),2);
run('reset()');
console.log('PASS: guided sections, fallback group, voice, real catalog parameters and return');

run(`window.catalogoLoja.buscar=async ({pagina})=>{
  const itens=Array.from({length:pagina===1?100:4},(_,i)=>({
    id:(100*pagina+i)+'-1',nome:'Whey '+(i%2?'Chocolate':'Morango'),
    secao:'21',saldo:pagina===2?'positivo':'nao_positivo'
  }));
  return {total:104,itens};
};
newChoice();selectVoiceChoice('guide');selectVoiceChoice('supp');selectNeed('protein');chooseGuide('Whey')`);
assert.equal(run('state.rows.length'),104);
assert.equal(run('state.question.key'),'flavor');
run('chooseGuide("pick-0")');
assert.equal(run('state.rows.length'),52);
assert.equal(run('visibleProducts().length'),3);
const firstGuideId=run('visibleProducts()[0].id');
assert.equal(run('visibleProducts()[0].saldo'),'positivo');
assert.ok(run('visibleProducts().every(p=>p.erp&&p.name.includes("Chocolate"))'));
run('changeGuidePage(1)');
assert.equal(run('visibleProducts().length'),15);
assert.equal(run('visibleProducts()[0].id'),firstGuideId);
assert.match(screen.innerHTML,/Mostrando 15 de 52 opções/);
assert.match(screen.innerHTML,/Mostrar mais 12/);
run('back()');
assert.equal(run('state.question.key'),'flavor');
run('reset()');
console.log('PASS: guided answers filter all API pages, rank by balance, start with 3 and append 12 more');

run(`window.catalogoLoja.buscar=async ({secao})=>{
  const itens=secao==='15'?['Pasta de amendoim','Aveia integral','Macarrao integral','Farinha de arroz','Granola','Shampoo de aveia'].map((nome,i)=>({nome,secao,id:i+'-1'})):[];
  return {total:itens.length,itens};
}`);
for(const [need,label] of [['snack','Algo doce'],['breakfast','Pães e acompanhamentos'],['recipe','Bolos e sobremesas']]){
  run('newChoice();selectVoiceChoice("guide");selectVoiceChoice("food");selectNeed("'+need+'")');
  assert.equal(run('state.question.key'),'occasion');
  assert.ok(run('state.rows.every(p=>p.id!=="5-1")'));
  const option=run('state.question.options.findIndex(o=>o.label==="'+label+'")');
  assert.ok(option>=0);
  run('chooseGuide("pick-'+option+'")');
  assert.ok(run('state.rows.some(p=>p.id==="0-1")'));
  assert.ok(run('state.rows.every(p=>p.id!=="2-1")'));
  run('back();chooseGuide("any")');
  assert.ok(run('state.rows.length>=3'));
}
run('reset()');
console.log('PASS: shared food across occasions, unrelated items excluded, skip and back');

assert.equal(run('searchBudget("aveia até R$ 20,50").value'),20.5);
assert.equal(run('searchBudget("so os de ate vinte").value'),20);
assert.equal(run('voiceIntent("só os de até vinte",{step:6,query:"aveia sem glúten"}).query'),'aveia sem glúten até vinte');
assert.equal(run('voiceIntent("qual desses é mais barato",{step:6,query:"aveia"}).kind'),'cheapest');
assert.equal(run('voiceIntent("tem em pacote menor",{step:6,query:"aveia"}).kind'),'smaller');
console.log('PASS: budget extraction and cheapest/smaller intent parsing');

// Guardrail against scanning all pages on broad structured queries + decimal package sizes
run(`let scanCalls=0;
window.catalogoLoja.buscar=async ({pagina})=>{
  scanCalls++;
  return {total:1200,precos_do_dia:true,data:storeDay.format(new Date()),itens:Array.from({length:96},(_,i)=>({
    id:(pagina*100+i)+'-1',nome:'Produto '+i,unidade:'UN',preco:'15.00',tags:['gluten']
  }))};
};
newChoice();advance({query:''},6);updateSearch('sem glúten')`);
assert.equal(run('scanCalls'),5);
assert.equal(run('structuredPartial'),true);
assert.match(results.innerHTML,/primeiros 480 itens/);
console.log('PASS: structured API scan is capped at 5 pages with honest partial notice');

run(`const today=storeDay.format(new Date());
catalogRows=[
  {id:'1-1',name:'Aveia 1,5 kg',desc:'Aveia',unidade:'UN',preco:'28.00',priceDay:today,erp:true},
  {id:'2-1',name:'Aveia 0,5 kg',desc:'Aveia',unidade:'UN',preco:'12.50',priceDay:today,erp:true},
  {id:'3-1',name:'Aveia 800 g',desc:'Aveia',unidade:'UN',preco:'18.00',priceDay:today,erp:true}
];
structuredResults=null;
state={...state,step:6,query:'aveia'};
applyVoiceIntent(voiceIntent('qual desses é mais barato'))`);
assert.match(results.innerHTML,/Menor preço entre as opções compatíveis: Aveia 0,5 kg/);
run(`applyVoiceIntent(voiceIntent('tem em pacote menor'))`);
assert.match(results.innerHTML,/Menor embalagem entre as opções compatíveis: Aveia 0,5 kg/);
run(`catalogRows=[
  {id:'1-1',name:'Óleo 500 ml',desc:'Óleo',unidade:'UN',preco:'25.00',priceDay:today,erp:true},
  {id:'2-1',name:'Aveia 500 g',desc:'Aveia',unidade:'UN',preco:'12.00',priceDay:today,erp:true}
];
applyVoiceIntent(voiceIntent('tem em pacote menor'))`);
assert.match(results.innerHTML,/Preciso de pelo menos duas opções comparáveis/);
run('reset()');
console.log('PASS: cheapest and smaller handle decimals and refuse incompatible units');
