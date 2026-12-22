import {RATIOS,MIN,MAX} from './lab-canvas.js';
import {MAX_DEFINITION_LENGTH,parseDefinition,validateDefinition} from './vector-generator.js';

export const VECTOR_PROJECT_FORMAT = 'n0ise-lab-vector-project';
export const MAX_VECTOR_PROJECT_LENGTH = MAX_DEFINITION_LENGTH+512;

export function validateFrame(frame) {
  if (!frame || typeof frame !== 'object' || Array.isArray(frame) ||
    Object.keys(frame).some(key => !['ratio','w','h','flip'].includes(key))) throw Error('Invalid vector canvas.');
  const {ratio,w,h,flip} = frame;
  if (!RATIOS.some(([key]) => key === ratio) || ![w,h].every(n => Number.isInteger(n) && n >= MIN && n <= MAX) ||
    typeof flip !== 'boolean') throw Error('Invalid vector canvas shape or size.');
  return {ratio,w,h,flip};
}

export function writeVectorProject(definition,frame) {
  return JSON.stringify({format:VECTOR_PROJECT_FORMAT,version:1,definition:validateDefinition(definition),frame:validateFrame(frame)},null,2);
}

export function readVectorProject(source) {
  if (typeof source !== 'string' || source.length > MAX_VECTOR_PROJECT_LENGTH) throw Error('Vector project exceeds 17 KB.');
  const project = JSON.parse(source);
  // Earlier Lab files and copied definitions are still valid; they did not carry a canvas.
  if (project?.format !== VECTOR_PROJECT_FORMAT) return {definition:parseDefinition(source),frame:null};
  if (project.version !== 1 || Object.keys(project).some(key => !['format','version','definition','frame'].includes(key))) {
    throw Error('Unsupported vector project format or version.');
  }
  return {definition:validateDefinition(project.definition),frame:validateFrame(project.frame)};
}
