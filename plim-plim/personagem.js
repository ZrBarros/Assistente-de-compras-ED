function criarPlimPlim() {
  const canvas = document.createElement('canvas');
  canvas.width = 1360;
  canvas.height = 1410;
  canvas.id = 'plim';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Plim Plim, mascote de três folhas da Erva Doce');
  const art = shell.querySelector('.art');
  art.append(canvas);
  const ctx = canvas.getContext('2d');
  const portrait = new Image();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ready = false;
  let frame = 0;
  let lastTime = 0;
  let time = 0;
  let nextBlink = 2.4;
  let nextWave = 6;
  let gestureStart = 0;
  let mode = 'waiting';
  let level = 0;
  let speaking = false;
  const pose = {tilt:0, smile:1, left:0, right:0 };
  // Recortes no espaço original de 1122 × 1402. Ombros ficam atrás das folhas.
  let body, leftArm, rightArm, legs;
  function prepareLayers(){
    const left='M30 530 H206 L219 579 L249 688 L268 704 Q258 737 238 769 H62 Z';
    const right='M804 866 L819 855 L830 849 L845 840 L860 833 L874 831 L925 831 L928 820 H1052 V976 H804 Z';
    const feet='M390 976 L514 1043 L629 982 L805 1320 H270 Z';
    function layer(path,remove=false){
      const sheet=document.createElement('canvas');
      sheet.width=1122; sheet.height=1402;
      const c=sheet.getContext('2d');
      c.drawImage(portrait,0,0);
      c.globalCompositeOperation=remove?'destination-out':'destination-in';
      c.fill(new Path2D(path));
      return sheet;
    }
    leftArm=layer(left); rightArm=layer(right); legs=layer(feet);
    body=layer(left+right+feet,true);
    // Extensão do ombro atrás da folha para evitar fresta ao girar o braço.
    const rc=rightArm.getContext('2d');
    const sg=rc.createLinearGradient(832,836,876,874);
    sg.addColorStop(0,'#0f4904');
    sg.addColorStop(.55,'#1c590c');
    sg.addColorStop(1,'#266715');
    rc.globalCompositeOperation='destination-over';
    rc.strokeStyle=sg;
    rc.lineWidth=68;
    rc.lineCap='round';
    rc.beginPath();
    rc.moveTo(800,828);
    rc.lineTo(870,862);
    rc.stroke();
    rc.globalCompositeOperation='source-over';
    // Reconstrói o fundo uma vez, a partir da folha dos dois lados do sorriso.
    const c=body.getContext('2d');
    const patch=c.getImageData(464,650,200,112);
    const pixels=patch.data;
    for(let j=0;j<112;j++){
      const y=650+j;
      for(let i=0;i<200;i++){
        const x=464+i, u=(x-563)/74;
        const top=675-19*u*u;
        const bottom=658+86*Math.sqrt(Math.max(0,1-u*u));
        const weight=ease((y-top+5)/6)*ease((bottom+10-y)/10)*ease((78-Math.abs(x-563))/6);
        if(!weight)continue;
        const k=(j*200+i)*4;
        for(let channel=0;channel<3;channel++){
          const row=j*800+channel;
          const side=pixels[row+24]*(1-i/200)+pixels[row+772]*i/200;
          const base=pixels[(100*200+i)*4+channel];
          const leaf=side+(base-side)*ease((y-660)/90);
          pixels[k+channel]+=weight*(leaf-pixels[k+channel]);
        }
      }
    }
    c.putImageData(patch,464,650);
  }
  function fill(path,color){
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }
  function gradient(y,end,...colors){
    const g=ctx.createLinearGradient(0,y,0,end);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function lid(x,y,w,h,angle,b){
    if(b<=0)return;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);ctx.scale(w,h);
    const edge=-1.1+1.76*b;
    ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.clip();
    const curve='M-1 '+edge+' Q0 '+(edge-.27)+' 1 '+edge;
    fill(curve+' V-1 H-1Z',gradient(-1,.7,'#117338','#32b855','#158c42'));
    fill('M-1 1 V'+(1-.34*b)+' Q0 '+(1-.62*b)+' 1 '+(1-.34*b)+' V1Z','#33af51');
    ctx.strokeStyle='#103624';ctx.lineWidth=.075;ctx.stroke(new Path2D(curve));
    ctx.restore();
  }
  function face(blink){
    // Abertura contínua. Dentes e língua ficam dentro do contorno do sorriso.
    const m=pose.smile;
    // A curva superior permanece fixa. O lábio inferior desce continuamente.
    const depth=689+77*m;
    ctx.save();
    ctx.clip(new Path2D('M489 657 C520 684 609 684 639 657 C609 '+depth+' 520 '+depth+' 489 657Z'));
    ctx.fillStyle=gradient(657,741,'#180b06','#401014');
    ctx.fillRect(487,655,155,90);
    // A mesma textura em toda a abertura, inclusive no sorriso máximo.
    ctx.globalAlpha=ease((m-.04)/.42);
    ctx.drawImage(portrait,489,657,150,42,489,657-18*(1-m),150,42);
    ctx.globalAlpha=ease((m-.23)/.48);
    ctx.drawImage(portrait,490,699,148,43,490,699-25*(1-m),148,43);
    ctx.restore();
    lid(473,559,55,65,.11,blink);
    lid(666,574,55,65,-.08,blink);
  }
  function paint(blink,waveAngle,rightWave){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(119,35);
    // A sombra fica junto à sola e acompanha o desenho no redimensionamento.
    ctx.save();
    ctx.translate(537,1287);
    ctx.scale(1,.105);
    const contact=ctx.createRadialGradient(0,0,25,0,0,286);
    contact.addColorStop(0,'#03190ed9');
    contact.addColorStop(.68,'#03190e80');
    contact.addColorStop(1,'#03190e00');
    ctx.fillStyle=contact;
    ctx.fillRect(-286,-286,572,572);
    ctx.restore();
    ctx.drawImage(legs,0,0);
    ctx.translate(530,996);
    ctx.rotate(pose.tilt);
    ctx.translate(-530,-996);
    ctx.save();
    ctx.translate(265,735);
    ctx.rotate(pose.left+waveAngle);
    ctx.drawImage(leftArm,-265,-735);
    ctx.restore();
    ctx.save();
    ctx.translate(832,835);
    ctx.rotate(pose.right+rightWave);
    ctx.drawImage(rightArm,-832,-835);
    ctx.restore();
    ctx.drawImage(body,0,0);
    face(blink);
    ctx.restore();
  }

  function draw(now) {
    frame = 0;
    if (document.hidden || !ready) return;
    if (!reduced.matches && lastTime && now-lastTime < 15) return redraw();
    const delta = lastTime ? Math.min((now-lastTime)/1000,.06) : 0;
    lastTime = now;
    time += delta;
    const age = time-gestureStart;
    const idle = mode === 'waiting';
    const greeting = mode === 'greeting';
    const thinking = mode === 'thinking';
    const listening = mode === 'voice-listening';
    const found = mode === 'recommending';
    const chosen = mode === 'chosen';
    const waveTime = time-nextWave;
    const waving = (idle && (age<1.65 || (waveTime>0 && waveTime<1.8))) || (greeting && age<1.85);
    if (waveTime>1.85) nextWave = time+7+Math.random()*6;
    const t = time-nextBlink;
    const blink = ease(t/.095)*(1-ease((t-.13)/.155));
    if (t>.32) nextBlink = time+2.7+Math.random()*3;
    // Pausas nas duas expressões, independentes do ritmo dos acenos.
    const cycle = age % 10;
    const closing = ease((cycle - 3.6) / 1.4);
    const opening = ease((cycle - 8.3) / 1.7);
    const automaticSmile = idle ? 1 - closing + opening : 1;
    const talking = .49-.31*Math.cos(time*22)+.13*Math.sin(time*15);
    const follow = reduced.matches ? 1 : 1-Math.exp(-delta*7);
    function approach(key,value,amount=follow) {
      pose[key] += (value-pose[key])*amount;
    }
    approach('tilt',listening ? -.013-level*.005 : thinking ? .01 : found || chosen ? .016 : mode === 'show' || mode === 'offers' ? .012 : 0);
    approach('left',waving ? -.04 : listening ? -.12 : -.18, reduced.matches ? 1 : 1-Math.exp(-delta*4));
    const rightTarget = greeting ? -.42 : mode === 'show' ? -.54 : mode === 'offers' ? -.56 : found ? -.60 : chosen ? -.52 : mode === 'guidance' ? -.34 : listening ? -.12-level*.04 : thinking ? .04 : 0;
    approach('right',rightTarget-level*.03, reduced.matches ? 1 : 1-Math.exp(-delta*5.2));
    const mouth = speaking ? Math.max(.08,talking) : listening || thinking || mode==='guidance' ? 0 : automaticSmile;
    const smileRate = speaking ? 16 : 4.5;
    approach('smile',mouth,reduced.matches ? 1 : 1-Math.exp(-delta*smileRate));
    level *= Math.exp(-delta*5);
    const greetingTime = idle && age>2 ? waveTime : age;
    const swing = waving ? .075*pulse(greetingTime,0,1.65)*Math.sin(greetingTime*8) : 0;
    const breath = Math.sin(time*2.1)*.022;
    const rightCycle = (time * 0.55) % 4.5;
    const showHint = (mode === 'show' || mode === 'offers') ? -.06*pulse(rightCycle,0,1.3)*Math.sin(rightCycle*5.8) : 0;
    const rightPulse = greeting ? -.07*pulse(age,0,1.6)*Math.sin(age*6.2) :
      found || chosen ? -.075*pulse(age,0,1.3)*Math.sin(age*7.2) :
      mode === 'show' || mode === 'offers' ? -.065*pulse(age,0,1.25)*Math.sin(age*5.8) + showHint :
      mode === 'guidance' ? -.04*pulse(age,0,1.5)*Math.sin(age*4.4) :
      thinking ? Math.sin(time*3.2)*.018 :
      waving ? -.055*pulse(greetingTime,0,1.65)*Math.sin(greetingTime*5.5) : 0;
    const rightSwing = breath + rightPulse + (speaking ? Math.sin(time*6.4)*.045 : 0);
    if (reduced.matches) paint(0,0,0);
    else {
      paint(blink,swing,rightSwing);
      frame = requestAnimationFrame(draw);
    }
  }
  function redraw() {
    if (ready && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function poseFor(next) {
    if (mode === next) return;
    mode = next;
    gestureStart = time;
    level = 0;
    redraw();
  }
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (document.hidden) stopSpeech();
    else redraw();
  });
  reduced.addEventListener?.('change',redraw);
  const load = (image,source) => new Promise((resolve,reject) => {
    image.onload = resolve;
    image.onerror = reject;
    image.src = source;
  });
  load(portrait,'./plim-plim/personagem-3d.png').then(()=>{
    prepareLayers();
    ready = true;
    draw(performance.now());
    art.classList.add('plim-ready');
  }).catch(()=>art.classList.add('plim-fallback'));

  const audio = document.createElement('button');
  const header = document.querySelector('header');
  // Reutiliza o player iniciado pelo toque em "Ouvir Plim Plim".
  const player = typeof window.Audio === 'function' ? new window.Audio() : null;
  let finishPlayback = null;
  let enabled = false;
  let afterMic = null;
  let currentClip = '';
  audio.type = 'button';
  audio.className = 'plim-audio';
  audio.hidden = !player;
  function updateButton(label) {
    audio.setAttribute('aria-pressed', String(enabled));
    audio.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+
      (enabled ? '<path d="M16 9q3 3 0 6M19 5q7 7 0 14"/>' : '<path d="m16 10 5 5m0-5-5 5"/>')+'</svg><span>'+
      (label || (enabled ? 'Silenciar' : 'Ouvir Plim Plim'))+'</span>';
  }
  function stopSpeech() {
    afterMic = null;
    speaking = false;
    if (finishPlayback) {
      const finish = finishPlayback;
      finish(false);
      player.pause();
    }
  }
  function say(clip) {
    stopSpeech();
    if (!clip || !player || !enabled || document.hidden) return;
    if (voiceRun) {
      afterMic = clip;
      return;
    }
    updateButton();

    return new Promise(resolve => {
      const finish = failed => {
        if (finishPlayback !== finish) return;
        finishPlayback = null;
        player.onplaying = player.onpause = player.onwaiting = player.onended = player.onerror = null;
        speaking = false;
        if (failed) {
          player.pause();
          updateButton('Áudio indisponível');
        }
        resolve();
      };
      finishPlayback = finish;
      player.onplaying = () => { speaking = true; };
      player.onpause = player.onwaiting = () => { speaking = false; };
      player.onended = () => finish(false);
      player.onerror = () => finish(true);
      player.src = './plim-plim/audios/'+clip+'.mp3';
      player.play().catch(() => finish(true));
    });
  }
  audio.addEventListener('click', event => {
    // O controle troca seu conteúdo ao ser tocado. Não repassar o toque à home.
    event.stopPropagation();
    enabled = !enabled;
    updateButton();
    if (!enabled) stopSpeech();
    else if (!voiceRun) say(currentClip);
  });
  function tell(gesture,heading,description,read,clip) {
    poseFor(gesture);
    motionTitle.textContent = heading;
    motionDescription.textContent = description;
    currentClip = clip;
    if (read) say(clip);
  }
  function sync(read=true) {
    if (!state.step) {
      stopSpeech();
      enabled = false;
      updateButton();
      shell.append(audio);
      tell('waiting','Oi, eu sou o Plim Plim!','',false,'boas-vindas');
      return;
    }
    if (productDialog.open) {
      productDialog.querySelector('.detail-head').insertBefore(audio,productDialog.querySelector('.detail-close'));
      tell('chosen','Ótima escolha!','Confira os detalhes do produto.',read,'detalhe-produto');
      return;
    }
    if (audio.parentElement !== header) header.append(audio);
    if (state.step===6 && (listRequest || catalogError)) {
      tell('thinking',catalogError?'Posso ajudar?':'Estou consultando a loja…',catalogError?'Peça ajuda à nossa equipe.':'',false);
    } else if (state.step === 1) {
      tell('greeting','Vamos juntos?', 'Posso dar sugestões ou buscar pelo nome.',read,'menu');
     } else if (state.step === 7) {
      const count = catalogTotal;
      const description = listRequest ? 'Estou consultando as ofertas.' : count ?
        'Confira as ofertas desta unidade.' : 'Nossa equipe pode ajudar.';
      tell('offers','Promoções na loja',description,read);
    } else if (state.step === 6 && state.textPanel) {
      const prompt = screen.querySelector('#searchResults h2, #searchResults .search-empty strong')?.textContent || 'Confira as opções.';
      tell('show','Vamos conferir juntos?',prompt,read);
    } else if (state.step === 6 && !state.section && normalizeSearch(state.query).length < 2) {
      tell('show','O que vamos buscar?', 'Pode ser um produto, ingrediente ou marca.',read,'busca');
    } else if (state.step === 5 || state.step === 6) {
      const count = state.step===5 ? visibleProducts().length : catalogTotal;
      if (state.need === 'help' && state.step === 5) {
        tell('guidance','Vamos falar com a equipe?', 'Uma de nossas vendedoras pode te orientar.',read,'orientacao-suplementos');
      } else if (count) {
        const result = count === 1 ? 'Encontrei uma opção!' : 'Encontrei '+count+' opções!';
        tell('recommending',result,'Toque em um produto para ver os detalhes.',read,count === 1 ? 'resultado-unico' : 'resultados');
      } else {
        tell('guidance','Vamos tentar de outro jeito?', 'Você também pode pedir ajuda à equipe.',read,'sem-resultados');
      }
    } else {
      tell('show','Vamos escolher juntos!', 'Toque em uma opção ou use o microfone.',read);
    }
  }
  function listen() {
    stopSpeech();
    poseFor('voice-listening');
  }
  function released() {
    if (afterMic) say(afterMic);
  }
  function selected() {
    sync();
    const badge = document.createElement('canvas');
    badge.width = 130;
    badge.height = 136;
    badge.className = 'plim-choice';
    badge.setAttribute('aria-hidden','true');
    productDialog.querySelector('.detail-head').prepend(badge);
    // Exibe a expressão sorridente no cartão, acima do fundo desfocado.
    if (ready) {
      badge.getContext('2d').drawImage(portrait,11,3,108,135);
    }
  }
  sync(false);
  return {sync,selected,listen,released,stopSpeech,
    react(){level = 1;},
    greet(){poseFor('greeting');return say('vamos-la');}
  };
}
