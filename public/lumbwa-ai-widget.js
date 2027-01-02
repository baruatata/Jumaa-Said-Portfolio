(function(){
  if(window.__lumbwaAiWidgetLoaded)return;
  window.__lumbwaAiWidgetLoaded=true;
  var history=[];
  var busy=false;
  var launcher=document.createElement('button');
  launcher.id='ld-ai-launcher';launcher.type='button';launcher.setAttribute('aria-label','Fungua Lumbwa Digital Assistant');launcher.setAttribute('aria-expanded','false');
  launcher.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 21l1.9-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 10h7M8.5 13.5h4"/></svg><span>Uliza AI</span>';
  var panel=document.createElement('section');panel.id='ld-ai-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Lumbwa Digital Assistant');panel.setAttribute('aria-modal','false');
  var head=document.createElement('div');head.id='ld-ai-head';
  var brand=document.createElement('div');var name=document.createElement('strong');name.textContent='LumbwaDigital Assistant';var sub=document.createElement('small');sub.textContent='Msaidizi wa huduma · Anapatikana 24/7';brand.append(name,sub);
  var close=document.createElement('button');close.id='ld-ai-close';close.type='button';close.setAttribute('aria-label','Funga msaidizi');close.textContent='×';head.append(brand,close);
  var messages=document.createElement('div');messages.id='ld-ai-messages';messages.setAttribute('aria-live','polite');
  var status=document.createElement('div');status.id='ld-ai-status';status.setAttribute('role','status');
  var form=document.createElement('form');form.id='ld-ai-form';
  var input=document.createElement('textarea');input.id='ld-ai-input';input.rows=2;input.maxLength=1200;input.placeholder='Andika swali lako hapa…';input.setAttribute('aria-label','Andika swali lako');
  var send=document.createElement('button');send.id='ld-ai-send';send.type='submit';send.textContent='Tuma';
  form.append(input,send);
  var note=document.createElement('div');note.id='ld-ai-note';note.textContent='Usitume nywila, OTP au taarifa za malipo hapa.';
  panel.append(head,messages,status,form,note);document.body.append(launcher,panel);
  function addMessage(role,text){var bubble=document.createElement('div');bubble.className='ld-msg '+(role==='user'?'ld-user':'ld-ai');bubble.textContent=text;messages.appendChild(bubble);messages.scrollTop=messages.scrollHeight;return bubble;}
  addMessage('assistant','Habari! Karibu Lumbwa Digital. Mimi ni msaidizi wa huduma za Lumbwa Digital. Unahitaji tovuti, app, mfumo wa biashara, AI automation au ubunifu wa matangazo?');
  function open(){panel.classList.add('ld-open');launcher.setAttribute('aria-expanded','true');input.focus();}
  function shut(){panel.classList.remove('ld-open');launcher.setAttribute('aria-expanded','false');launcher.focus();}
  launcher.addEventListener('click',function(){panel.classList.contains('ld-open')?shut():open();});
  close.addEventListener('click',shut);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&panel.classList.contains('ld-open'))shut();});
  function readableError(value,fallback){
    if(typeof value==='string'&&value.trim())return value;
    if(value&&typeof value==='object'){
      if(typeof value.message==='string'&&value.message.trim())return value.message;
      if(typeof value.error==='string'&&value.error.trim())return value.error;
      if(typeof value.detail==='string'&&value.detail.trim())return value.detail;
    }
    return fallback;
  }
  async function submit(text){
    text=(text||input.value).trim();if(!text||busy)return;
    busy=true;send.disabled=true;send.textContent='…';status.textContent='';
    addMessage('user',text);input.value='';
    var typing=addMessage('assistant','Lumbwa AI inafikiri…');
    try{
      var response=await fetch('/api/lumbwa/public-chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({message:text,history:history.slice(-8)})});
      var raw=await response.text();var data;try{data=JSON.parse(raw);}catch(_){data={ok:false,error:'Msaidizi amepata hitilafu ya muda. Tafadhali jaribu tena.'};}
      typing.remove();
      if(!response.ok||!data.ok||typeof data.message!=='string')throw new Error(readableError(data&&data.error,'Imeshindikana kupata jibu. Tafadhali jaribu tena.'));
      history.push({role:'user',content:text},{role:'assistant',content:data.message});history=history.slice(-8);
      addMessage('assistant',data.message);
    }catch(error){typing.remove();status.textContent=readableError(error&&error.message,'Msaidizi hapatikani kwa sasa.');input.value=text;}
    finally{busy=false;send.disabled=false;send.textContent='Tuma';input.focus();}
  }
  form.addEventListener('submit',function(e){e.preventDefault();submit();});
  input.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();submit();}});
})();