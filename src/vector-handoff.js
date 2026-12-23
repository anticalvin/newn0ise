import {put,take} from './handoff.js';
import {validateFrame} from './lab-vector-project.js';
import {dimsFor} from './lab-canvas.js';
import {parseDefinition,validateDefinition,MAX_DEFINITION_LENGTH,vectorId} from './vector-generator.js';

export function openVectorTab(page, definition, edit = false, frame = null) {
  const definitionJSON = JSON.stringify(validateDefinition(definition));
  // Keep the original definition-only blob readable to an already-open, older tab.
  // The validated frame is ticket-scoped; never guess it from last-used Lab preferences.
  const meta = {from:edit ? 'studio-vector' : 'lab-vector'};
  if (frame != null) meta.frame = validateFrame(frame);
  const ticket = vectorId();
  const tab = window.open('about:blank','_blank');
  if (!tab) throw Error('Allow pop-ups to open the vector project.');
  if (!edit) tab.opener = null;
  const url = new URL(page,location.href);
  url.searchParams.set(edit ? 'vectorEdit' : 'vectorImport',ticket);
  const ready = put(new Blob([definitionJSON],{type:'application/json'}),
    meta,'vector:'+ticket).then(() => {
    tab.location.replace(url.href);
  }).catch(error => {
    tab.close();
    throw error;
  });
  return {tab,ticket,ready};
}

export async function takeVectorProject(ticket, from) {
  if (!/^[a-z0-9-]{1,80}$/i.test(ticket)) throw Error('Invalid vector handoff.');
  const record = await take('vector:'+ticket);
  if (record?.meta?.from !== from || record.blob?.type !== 'application/json' ||
    record.blob.size > MAX_DEFINITION_LENGTH) throw Error('The vector handoff is unavailable.');
  const frame = record.meta.frame == null ? null : validateFrame(record.meta.frame);
  return {definition:parseDefinition(await record.blob.text()),dimensions:frame ? dimsFor(frame) : null};
}

export async function takeVector(ticket, from) {
  return (await takeVectorProject(ticket,from)).definition;
}

export function returnVector(ticket, definition) {
  const studio = window.opener;
  if (!studio || studio.closed) throw Error('Studio is unavailable. Save the vector project to keep your edits.');
  return new Promise((resolve,reject) => {
    const receive = event => {
      if (event.origin !== location.origin || event.source !== studio ||
        event.data?.type !== 'n0ise-vector-ack' || event.data.ticket !== ticket) return;
      clearTimeout(timeout);
      removeEventListener('message',receive);
      if (event.data.error) reject(Error(event.data.error));
      else resolve();
    };
    const timeout = setTimeout(() => {
      removeEventListener('message',receive);
      reject(Error('Studio did not respond. Save the vector project to keep your edits.'));
    },4000);
    addEventListener('message',receive);
    studio.postMessage({type:'n0ise-vector-return',ticket,definition},location.origin);
  });
}
