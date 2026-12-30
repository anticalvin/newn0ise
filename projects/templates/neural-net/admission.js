// Invitation is entered by a person, transiently in this input and request.
// It is never a URL parameter, saved in device storage, or echoed by the UI.
export function mountAdmission(line, host, changed) {
  const form=document.createElement('form'), label=document.createElement('label'), input=document.createElement('input'), go=document.createElement('button'), hint=document.createElement('p');
  form.className='nn-contact-list';label.textContent='Private alpha invitation';input.type='password';input.autocomplete='off';input.required=true;input.minLength=32;input.maxLength=96;input.placeholder='Invite code';input.style.width='100%';input.style.boxSizing='border-box';input.setAttribute('aria-label','Private alpha invitation code');go.type='submit';go.textContent='Join shared line';hint.setAttribute('role','status');label.append(input);form.append(label,go,hint);host.append(form);
  const draw=()=>{form.hidden=line.admission!=='invite';hint.textContent=line.admissionNote||'Continue exploring alone, or enter a code given privately by the owner.';go.disabled=!!line.admissionBusy;};
  form.addEventListener('submit',async e=>{e.preventDefault();if(line.admissionBusy)return;const code=input.value.trim();input.value='';const pending=line.activate(code);draw();await pending;draw();changed();});
  draw();
  const unsub=line.contacts.subscribe(draw);
  return ()=>{unsub();input.value='';form.remove();};
}
